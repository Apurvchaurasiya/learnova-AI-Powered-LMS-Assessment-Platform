import type { SupabaseClient } from "@supabase/supabase-js";
import {
  formatVectorLiteral,
  generateEmbeddings,
} from "@/lib/rag/embeddings";
import type { RetrievedPassage } from "@/types/database";

export interface RetrieveChunksInput {
  supabase: SupabaseClient;
  courseId: string;
  documentId?: string;
  query: string;
  topK?: number;
}

export interface RetrieveChunksResult {
  passages: RetrievedPassage[];
  sufficient: boolean;
  reason?: string;
  usedSemantic: boolean;
}

const MIN_TOTAL_EVIDENCE_CHARS = 80;
const MIN_TOPIC_SCORE_THRESHOLD = 0.08;

export function normalizeQueryTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

/**
 * Pure keyword overlap scorer used for deterministic testing and fallback ranking.
 */
export function computeKeywordOverlapScore(
  query: string,
  content: string
): number {
  const queryTokens = normalizeQueryTokens(query);
  if (queryTokens.length === 0) return 0;

  const contentLower = content.toLowerCase();
  let hits = 0;
  for (const token of queryTokens) {
    if (contentLower.includes(token)) {
      hits += 1;
    }
  }
  return hits / queryTokens.length;
}

/**
 * Evaluates whether retrieved passages contain enough grounded substance
 * to generate valid multiple-choice questions.
 */
export function evaluateRetrievalSufficiency(
  passages: RetrievedPassage[],
  hasTopicFocus: boolean
): { sufficient: boolean; reason?: string } {
  if (passages.length === 0) {
    return {
      sufficient: false,
      reason: "No indexed passages were found for this document.",
    };
  }

  const totalChars = passages.reduce(
    (sum, p) => sum + p.content.trim().length,
    0
  );
  if (totalChars < MIN_TOTAL_EVIDENCE_CHARS) {
    return {
      sufficient: false,
      reason:
        "Retrieved passages contain insufficient text to support grounded questions.",
    };
  }

  if (hasTopicFocus) {
    const maxScore = Math.max(...passages.map((p) => p.combined_score));
    if (maxScore < MIN_TOPIC_SCORE_THRESHOLD) {
      return {
        sufficient: false,
        reason:
          "No passages matched the requested topic focus with sufficient relevance.",
      };
    }
  }

  return { sufficient: true };
}

/**
 * Hybrid semantic (pgvector cosine) + keyword (PostgreSQL tsvector) retrieval.
 * Scoped strictly to `courseId` (and optionally `documentId`).
 */
export async function retrieveRelevantChunks(
  input: RetrieveChunksInput
): Promise<RetrieveChunksResult> {
  const { supabase, courseId, documentId, query, topK = 6 } = input;
  const trimmedQuery = query.trim();
  const hasTopicFocus = trimmedQuery.length > 0;

  let queryEmbeddingLiteral: string | null = null;
  let usedSemantic = false;

  if (trimmedQuery.length > 0) {
    try {
      const { embeddings } = await generateEmbeddings(
        [trimmedQuery],
        "RETRIEVAL_QUERY"
      );
      if (embeddings[0]) {
        queryEmbeddingLiteral = formatVectorLiteral(embeddings[0]);
        usedSemantic = true;
      }
    } catch {
      // Fall back to keyword-only retrieval if embedding call fails transiently
      usedSemantic = false;
    }
  }

  const { data, error } = await supabase.rpc("match_document_chunks", {
    p_course_id: courseId,
    p_document_id: documentId ?? null,
    p_query_embedding: queryEmbeddingLiteral,
    p_query_text: trimmedQuery,
    p_match_count: topK,
  });

  if (error) {
    throw new Error(`Retrieval RPC failed: ${error.message}`);
  }

  const passages = (data ?? []) as RetrievedPassage[];
  const sufficiency = evaluateRetrievalSufficiency(passages, hasTopicFocus);

  return {
    passages,
    sufficient: sufficiency.sufficient,
    reason: sufficiency.reason,
    usedSemantic,
  };
}
