import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import {
  extractDocumentText,
  validateUploadedDocument,
} from "@/lib/documents/extract";
import { indexCourseDocument } from "@/lib/rag/indexer";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { chunkConfigSchema } from "@/lib/validations";

type Params = { params: Promise<{ courseId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { courseId } = await params;
  const { profile, error, status } = await getApiAuthProfile();
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data, error: dbError } = await supabase
    .from("course_documents")
    .select(
      "id, course_id, instructor_id, file_name, file_path, file_size, mime_type, status, chunk_count, error_message, content_hash, indexing_status, indexed_at, indexing_error, embedding_model, created_at, updated_at"
    )
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ documents: data });
}

export async function POST(request: NextRequest, { params }: Params) {
  const { courseId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", courseId)
    .single();

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  if (course.instructor_id !== profile.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Please select a PDF, DOC, or DOCX file to upload." },
      { status: 400 }
    );
  }

  const chunkConfig = chunkConfigSchema.safeParse({
    chunkSize: formData?.get("chunkSize") ?? 1200,
    chunkOverlap: formData?.get("chunkOverlap") ?? 200,
  });
  const chunkSize = chunkConfig.success ? chunkConfig.data.chunkSize : 1200;
  const chunkOverlap = chunkConfig.success ? chunkConfig.data.chunkOverlap : 200;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const validation = validateUploadedDocument(
    file.name,
    file.type,
    file.size,
    buffer
  );
  if (!validation.valid) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${courseId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`;

  const admin = createAdminClient();
  const { error: uploadError } = await admin.storage
    .from("course-materials")
    .upload(storagePath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Storage upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const { data: docRow, error: insertError } = await supabase
    .from("course_documents")
    .insert({
      course_id: courseId,
      instructor_id: profile.id,
      file_name: file.name,
      file_path: storagePath,
      file_size: file.size,
      mime_type: file.type || "application/octet-stream",
      status: "extracting",
      indexing_status: "pending",
    })
    .select("*")
    .single();

  if (insertError || !docRow) {
    await admin.storage.from("course-materials").remove([storagePath]);
    return NextResponse.json(
      { error: insertError?.message ?? "Failed to create document record" },
      { status: 500 }
    );
  }

  try {
    const extracted = await extractDocumentText(buffer, file.name, {
      chunkSize,
      chunkOverlap,
    });

    await supabase
      .from("course_documents")
      .update({
        status: "extracted",
        extracted_text: extracted.text,
        chunk_count: extracted.chunkRecords.length,
        content_hash: extracted.contentHash,
        error_message: null,
      })
      .eq("id", docRow.id);

    // Index chunks + pgvector embeddings
    const indexResult = await indexCourseDocument({
      supabase,
      documentId: docRow.id,
      courseId,
      instructorId: profile.id,
      chunkRecords: extracted.chunkRecords,
      contentHash: extracted.contentHash,
    });

    const { data: finalDoc } = await supabase
      .from("course_documents")
      .select("*")
      .eq("id", docRow.id)
      .single();

    return NextResponse.json(
      {
        document: finalDoc,
        indexing: indexResult,
        stats: {
          characterCount: extracted.characterCount,
          wordCount: extracted.wordCount,
          chunkCount: extracted.chunkRecords.length,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to extract document text.";
    const { data: failedDoc } = await supabase
      .from("course_documents")
      .update({
        status: "failed",
        indexing_status: "failed",
        error_message: message,
      })
      .eq("id", docRow.id)
      .select("*")
      .single();

    return NextResponse.json(
      { error: message, document: failedDoc },
      { status: 422 }
    );
  }
}
