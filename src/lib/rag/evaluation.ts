import type { RagEvaluationMetrics, RetrievedPassage } from "@/types/database";

export interface EvaluableQuestion {
  question: string;
  sourceEvidence: string;
}

function tokenizeNormalized(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

export function jaccardSimilarity(a: string, b: string): number {
  const setA = tokenizeNormalized(a);
  const setB = tokenizeNormalized(b);
  if (setA.size === 0 && setB.size === 0) return 1;
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Finds the best matching retrieved passage for a question's sourceEvidence quote.
 */
export function findSupportingPassage(
  sourceEvidence: string,
  passages: RetrievedPassage[]
): RetrievedPassage | null {
  const normEvidence = sourceEvidence
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (normEvidence.length < 15) return null;

  const evidenceWords = normEvidence.split(" ").filter((w) => w.length >= 4);

  let bestPassage: RetrievedPassage | null = null;
  let bestScore = 0;

  for (const passage of passages) {
    const normContent = passage.content
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (normContent.includes(normEvidence)) {
      return passage;
    }

    if (evidenceWords.length >= 4) {
      const contentWordSet = new Set(normContent.split(" "));
      let matched = 0;
      for (const w of evidenceWords) {
        if (contentWordSet.has(w)) matched += 1;
      }
      const ratio = matched / evidenceWords.length;
      if (ratio >= 0.65 && ratio > bestScore) {
        bestScore = ratio;
        bestPassage = passage;
      }
    }
  }

  return bestPassage;
}

/**
 * Precision@K: fraction of top-K retrieved passages that are referenced by
 * at least one accepted grounded question.
 */
export function computeRetrievalPrecisionAtK(
  passages: RetrievedPassage[],
  acceptedQuestions: EvaluableQuestion[],
  k = passages.length
): number {
  const topK = passages.slice(0, Math.max(1, k));
  if (topK.length === 0) return 0;

  const usedPassageIds = new Set<string>();
  for (const q of acceptedQuestions) {
    const match = findSupportingPassage(q.sourceEvidence, topK);
    if (match) {
      usedPassageIds.add(match.id);
    }
  }

  return Number((usedPassageIds.size / topK.length).toFixed(4));
}

/**
 * Duplicate Question Rate: fraction of generated questions that are near-duplicates
 * of an earlier question (Jaccard similarity >= 0.75).
 */
export function computeDuplicateQuestionRate(
  questions: Array<{ question: string }>
): number {
  if (questions.length <= 1) return 0;

  let duplicates = 0;
  for (let i = 1; i < questions.length; i++) {
    for (let j = 0; j < i; j++) {
      if (jaccardSimilarity(questions[i].question, questions[j].question) >= 0.75) {
        duplicates += 1;
        break;
      }
    }
  }

  return Number((duplicates / questions.length).toFixed(4));
}

export function evaluateGenerationRun(params: {
  passages: RetrievedPassage[];
  totalGenerated: number;
  acceptedQuestions: EvaluableQuestion[];
  latencyMs: number;
}): RagEvaluationMetrics {
  const { passages, totalGenerated, acceptedQuestions, latencyMs } = params;

  const precisionAtK = computeRetrievalPrecisionAtK(
    passages,
    acceptedQuestions,
    passages.length
  );
  const evidenceCoverage =
    totalGenerated > 0
      ? Number((acceptedQuestions.length / totalGenerated).toFixed(4))
      : 0;
  const duplicateRate = computeDuplicateQuestionRate(acceptedQuestions);
  const questionValidity = evidenceCoverage;

  return {
    precisionAtK,
    evidenceCoverage,
    duplicateRate,
    questionValidity,
    latencyMs,
    retrievedChunkCount: passages.length,
  };
}
