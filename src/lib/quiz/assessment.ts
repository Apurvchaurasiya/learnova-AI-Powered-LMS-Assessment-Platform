import type {
  AttemptSnapshot,
  AttemptSnapshotQuestion,
  Question,
  SanitizedAttemptQuestion,
} from "@/types/database";

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds an immutable server-side snapshot of the quiz attempt.
 * Randomizes question order and option order when enabled, while storing
 * `option_permutation` (displayed index -> original option index) on the server.
 */
export function buildAttemptSnapshot(
  questions: Question[],
  shuffleQuestions: boolean,
  shuffleOptions: boolean
): AttemptSnapshot {
  const orderedQuestions = shuffleQuestions ? shuffleArray(questions) : [...questions];

  const snapshotQuestions: AttemptSnapshotQuestion[] = orderedQuestions.map((q) => {
    const indices = [0, 1, 2, 3];
    const permutation = shuffleOptions ? shuffleArray(indices) : indices;
    const shuffledOptions = permutation.map((origIdx) => q.options[origIdx]);

    return {
      question_id: q.id,
      question_text: q.question_text,
      options: shuffledOptions,
      option_permutation: permutation,
    };
  });

  return { questions: snapshotQuestions };
}

/**
 * Strips `option_permutation` before sending questions to the student browser.
 */
export function sanitizeSnapshotForStudent(
  snapshot: AttemptSnapshot
): SanitizedAttemptQuestion[] {
  return snapshot.questions.map((q) => ({
    question_id: q.question_id,
    question_text: q.question_text,
    options: q.options,
  }));
}

export interface GradedAnswerRecord {
  questionId: string;
  selectedDisplayedIndex: number | null;
  isCorrect: boolean;
}

export interface GradingResult {
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  records: GradedAnswerRecord[];
}

/**
 * Server-side scoring using the immutable attempt snapshot and authoritative question records.
 */
export function gradeAttempt(
  snapshot: AttemptSnapshot,
  questionsById: Map<string, Question>,
  submittedAnswers: Record<string, number | null>,
  passingScore: number
): GradingResult {
  let score = 0;
  const maxScore = snapshot.questions.length;
  const records: GradedAnswerRecord[] = [];

  for (const snapQ of snapshot.questions) {
    const question = questionsById.get(snapQ.question_id);
    const selectedDisplayed =
      typeof submittedAnswers[snapQ.question_id] === "number"
        ? submittedAnswers[snapQ.question_id]
        : null;

    let isCorrect = false;
    if (
      question &&
      selectedDisplayed !== null &&
      selectedDisplayed >= 0 &&
      selectedDisplayed < snapQ.option_permutation.length
    ) {
      const originalSelectedIndex = snapQ.option_permutation[selectedDisplayed];
      isCorrect = originalSelectedIndex === question.correct_option_index;
    }

    if (isCorrect) {
      score += 1;
    }

    records.push({
      questionId: snapQ.question_id,
      selectedDisplayedIndex: selectedDisplayed,
      isCorrect,
    });
  }

  const percentage =
    maxScore > 0 ? Math.round((score / maxScore) * 10000) / 100 : 0;
  const passed = percentage >= passingScore;

  return {
    score,
    maxScore,
    percentage,
    passed,
    records,
  };
}
