import type { SupabaseClient } from "@supabase/supabase-js";
import type { ChunkRecord } from "@/lib/documents/extract";
import {
  formatVectorLiteral,
  generateEmbeddings,
} from "@/lib/rag/embeddings";

export interface IndexDocumentInput {
  supabase: SupabaseClient;
  documentId: string;
  courseId: string;
  instructorId: string;
  chunkRecords: ChunkRecord[];
  contentHash: string;
  force?: boolean;
}

export interface IndexDocumentResult {
  status: "indexed" | "skipped" | "failed";
  chunkCount: number;
  embeddingModel?: string;
  error?: string;
}

/**
 * Indexes extracted document chunks + pgvector embeddings into `document_chunks`.
 * Skips regeneration if `content_hash` matches and document is already indexed.
 */
export async function indexCourseDocument(
  input: IndexDocumentInput
): Promise<IndexDocumentResult> {
  const {
    supabase,
    documentId,
    courseId,
    instructorId,
    chunkRecords,
    contentHash,
    force = false,
  } = input;

  if (chunkRecords.length === 0) {
    return {
      status: "failed",
      chunkCount: 0,
      error: "No text chunks available to index.",
    };
  }

  // Verify course ownership & check existing indexing state
  const { data: existingDoc, error: docError } = await supabase
    .from("course_documents")
    .select("id, course_id, instructor_id, content_hash, indexing_status")
    .eq("id", documentId)
    .eq("course_id", courseId)
    .single();

  if (docError || !existingDoc) {
    return {
      status: "failed",
      chunkCount: 0,
      error: "Document not found in this course.",
    };
  }

  if (existingDoc.instructor_id !== instructorId) {
    return {
      status: "failed",
      chunkCount: 0,
      error: "Forbidden: instructor does not own this document.",
    };
  }

  if (
    !force &&
    existingDoc.indexing_status === "indexed" &&
    existingDoc.content_hash === contentHash
  ) {
    const { count } = await supabase
      .from("document_chunks")
      .select("id", { count: "exact", head: true })
      .eq("document_id", documentId);

    if (count && count > 0) {
      return { status: "skipped", chunkCount: count };
    }
  }

  // Mark as indexing
  await supabase
    .from("course_documents")
    .update({
      indexing_status: "indexing",
      indexing_error: null,
      content_hash: contentHash,
    })
    .eq("id", documentId);

  try {
    const { embeddings, model } = await generateEmbeddings(
      chunkRecords.map((c) => c.content),
      "RETRIEVAL_DOCUMENT"
    );

    // Replace any existing chunks for this document atomically
    await supabase
      .from("document_chunks")
      .delete()
      .eq("document_id", documentId)
      .eq("course_id", courseId);

    const rows = chunkRecords.map((chunk, idx) => ({
      document_id: documentId,
      course_id: courseId,
      instructor_id: instructorId,
      chunk_index: chunk.chunkIndex,
      page_number: chunk.pageNumber,
      content: chunk.content,
      token_estimate: chunk.tokenEstimate,
      embedding: formatVectorLiteral(embeddings[idx]),
    }));

    const { error: insertError } = await supabase
      .from("document_chunks")
      .insert(rows);

    if (insertError) {
      throw new Error(`Failed to store document chunks: ${insertError.message}`);
    }

    await supabase
      .from("course_documents")
      .update({
        indexing_status: "indexed",
        indexed_at: new Date().toISOString(),
        indexing_error: null,
        embedding_model: model,
        chunk_count: rows.length,
        content_hash: contentHash,
      })
      .eq("id", documentId);

    return {
      status: "indexed",
      chunkCount: rows.length,
      embeddingModel: model,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to index document chunks.";

    await supabase
      .from("course_documents")
      .update({
        indexing_status: "failed",
        indexing_error: message,
      })
      .eq("id", documentId);

    return {
      status: "failed",
      chunkCount: 0,
      error: message,
    };
  }
}
