import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import {
  buildChunkRecordsFromPages,
  computeContentHash,
} from "@/lib/documents/extract";
import { indexCourseDocument } from "@/lib/rag/indexer";
import { createClient } from "@/lib/supabase/server";
import { chunkConfigSchema } from "@/lib/validations";

type Params = { params: Promise<{ courseId: string; documentId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { courseId, documentId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => ({}));
  const chunkConfig = chunkConfigSchema.safeParse(body ?? {});
  const chunkSize = chunkConfig.success ? chunkConfig.data.chunkSize : 1200;
  const chunkOverlap = chunkConfig.success ? chunkConfig.data.chunkOverlap : 200;
  const force = Boolean(body?.force);

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("course_documents")
    .select("*")
    .eq("id", documentId)
    .eq("course_id", courseId)
    .single();

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }
  if (doc.instructor_id !== profile.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (doc.status !== "extracted" || !doc.extracted_text) {
    return NextResponse.json(
      { error: "Document text must be extracted before indexing." },
      { status: 400 }
    );
  }

  const contentHash =
    doc.content_hash || computeContentHash(doc.extracted_text);
  const chunkRecords = buildChunkRecordsFromPages(
    [{ pageNumber: null, text: doc.extracted_text }],
    { chunkSize, chunkOverlap }
  );

  const result = await indexCourseDocument({
    supabase,
    documentId,
    courseId,
    instructorId: profile.id,
    chunkRecords,
    contentHash,
    force,
  });

  const { data: updatedDoc } = await supabase
    .from("course_documents")
    .select("*")
    .eq("id", documentId)
    .single();

  if (result.status === "failed") {
    return NextResponse.json(
      { error: result.error ?? "Indexing failed", document: updatedDoc },
      { status: 500 }
    );
  }

  return NextResponse.json({
    document: updatedDoc,
    indexing: result,
  });
}
