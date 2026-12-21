import { GoogleGenAI } from "@google/genai";

export const EMBEDDING_DIMENSION = 768;
export const DEFAULT_EMBEDDING_MODEL = "gemini-embedding-001";
const MAX_BATCH_SIZE = 20;

export type EmbeddingTaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

export interface EmbeddingBatchResult {
  embeddings: number[][];
  model: string;
}

export function getEmbeddingModelName(): string {
  return process.env.GEMINI_EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODEL;
}

/**
 * Generates fixed-dimension (768) embeddings using Google Gemini's embedding API.
 * Server-only: never import in client components.
 */
export async function generateEmbeddings(
  texts: string[],
  taskType: EmbeddingTaskType = "RETRIEVAL_DOCUMENT"
): Promise<EmbeddingBatchResult> {
  if (texts.length === 0) {
    return { embeddings: [], model: getEmbeddingModelName() };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Cannot generate embeddings."
    );
  }

  const model = getEmbeddingModelName();
  const ai = new GoogleGenAI({ apiKey });
  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += MAX_BATCH_SIZE) {
    const batch = texts.slice(i, i + MAX_BATCH_SIZE);
    const response = await ai.models.embedContent({
      model,
      contents: batch,
      config: {
        taskType,
        outputDimensionality: EMBEDDING_DIMENSION,
      },
    });

    const vectors = response.embeddings ?? [];
    if (vectors.length !== batch.length) {
      throw new Error(
        `Embedding count mismatch: expected ${batch.length}, received ${vectors.length}.`
      );
    }

    for (const vec of vectors) {
      if (!vec.values || vec.values.length !== EMBEDDING_DIMENSION) {
        throw new Error(
          `Invalid embedding vector dimension: expected ${EMBEDDING_DIMENSION}, got ${vec.values?.length ?? 0}.`
        );
      }
      allEmbeddings.push(vec.values);
    }
  }

  return { embeddings: allEmbeddings, model };
}

export function formatVectorLiteral(values: number[]): string {
  return `[${values.join(",")}]`;
}
