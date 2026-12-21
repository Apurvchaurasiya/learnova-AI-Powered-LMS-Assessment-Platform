import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { generateGroundedMCQs } from "@/lib/ai/gemini";
import {
  buildChunkRecordsFromPages,
  computeContentHash,
} from "@/lib/documents/extract";
import { indexCourseDocument } from "@/lib/rag/indexer";
import { retrieveRelevantChunks } from "@/lib/rag/retrieval";
import { createClient } from "@/lib/supabase/server";
import { generateQuestionsSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => null);
  const parsed = generateQuestionsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid generation request" },
      { status: 400 }
    );
  }

  const { courseId, documentId, quizId, count, difficulty, topicFocus, topK } =
    parsed.data;

  const supabase = await createClient();

  // Verify course ownership
  const { data: course } = await supabase
    .from("courses")
    .select("id, instructor_id, title")
    .eq("id", courseId)
    .single();

  if (!course || course.instructor_id !== profile.id) {
    return NextResponse.json(
      { error: "Course not found or forbidden" },
      { status: 403 }
    );
  }

  // Verify document belongs to this course and is extracted
  const { data: doc } = await supabase
    .from("course_documents")
    .select(
      "id, course_id, instructor_id, status, extracted_text, content_hash, indexing_status"
    )
    .eq("id", documentId)
    .eq("course_id", courseId)
    .single();

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  if (doc.status !== "extracted" || !doc.extracted_text) {
    return NextResponse.json(
      { error: "Document text has not been extracted yet." },
      { status: 400 }
    );
  }

  // If quizId is provided, verify quiz belongs to this course
  if (quizId) {
    const { data: quiz } = await supabase
      .from("quizzes")
      .select("id, course_id")
      .eq("id", quizId)
      .eq("course_id", courseId)
      .single();

    if (!quiz) {
      return NextResponse.json(
        { error: "Target quiz not found" },
        { status: 404 }
      );
    }
  }

  // Ensure document chunks & embeddings are indexed before retrieval
  if (doc.indexing_status !== "indexed") {
    const contentHash =
      doc.content_hash || computeContentHash(doc.extracted_text);
    const chunkRecords = buildChunkRecordsFromPages([
      { pageNumber: null, text: doc.extracted_text },
    ]);
    const indexRes = await indexCourseDocument({
      supabase,
      documentId,
      courseId,
      instructorId: profile.id,
      chunkRecords,
      contentHash,
    });

    if (indexRes.status === "failed") {
      return NextResponse.json(
        {
          error: `Document indexing failed before retrieval: ${indexRes.error ?? "Unknown error"}`,
        },
        { status: 500 }
      );
    }
  }

  try {
    const retrievalQuery = topicFocus?.trim() || course.title;
    const retrieval = await retrieveRelevantChunks({
      supabase,
      courseId,
      documentId,
      query: retrievalQuery,
      topK: topK ?? Math.min(10, Math.max(5, count + 2)),
    });

    if (!retrieval.sufficient) {
      return NextResponse.json(
        {
          error:
            retrieval.reason ??
            "Insufficient relevant evidence found in the document to generate grounded questions.",
          retrievedPassages: retrieval.passages,
        },
        { status: 422 }
      );
    }

    const result = await generateGroundedMCQs({
      passages: retrieval.passages,
      count,
      difficulty,
      topicFocus,
    });

    if (result.accepted.length === 0) {
      return NextResponse.json(
        {
          error:
            "No questions passed grounding and evidence verification. Try a different topic focus or upload more detailed material.",
          rejectedCount: result.rejectedCount,
          metrics: result.metrics,
          retrievedPassages: retrieval.passages,
        },
        { status: 422 }
      );
    }

    const rowsToInsert = result.accepted.map((q) => ({
      course_id: courseId,
      quiz_id: quizId ?? null,
      document_id: documentId,
      question_text: q.question,
      options: q.options,
      correct_option_index: q.correctAnswerIndex,
      explanation: q.explanation,
      difficulty: q.difficulty,
      source_evidence: q.sourceEvidence,
      source_chunk_id: q.sourceChunkId,
      page_number: q.pageNumber,
      status: "draft" as const,
      ai_generated: true,
    }));

    const { data: inserted, error: insertError } = await supabase
      .from("questions")
      .insert(rowsToInsert)
      .select("*");

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    // Record AI generation evaluation run
    await supabase.from("ai_generation_runs").insert({
      course_id: courseId,
      document_id: documentId,
      quiz_id: quizId ?? null,
      instructor_id: profile.id,
      query_text: retrievalQuery,
      model: result.model,
      retrieved_chunk_count: result.metrics.retrievedChunkCount,
      generated_count: result.accepted.length + result.rejectedCount,
      accepted_count: result.accepted.length,
      rejected_count: result.rejectedCount,
      precision_at_k: result.metrics.precisionAtK,
      evidence_coverage: result.metrics.evidenceCoverage,
      duplicate_rate: result.metrics.duplicateRate,
      question_validity: result.metrics.questionValidity,
      latency_ms: result.metrics.latencyMs,
    });

    return NextResponse.json(
      {
        questions: inserted,
        rejectedCount: result.rejectedCount,
        model: result.model,
        metrics: result.metrics,
        retrievedPassages: retrieval.passages,
        usedSemanticRetrieval: retrieval.usedSemantic,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "AI question generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
