import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { gradeAttempt } from "@/lib/quiz/assessment";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { submitAttemptSchema } from "@/lib/validations";
import type { AttemptSnapshot, Question } from "@/types/database";

type Params = { params: Promise<{ attemptId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { attemptId } = await params;
  const { profile, error, status } = await getApiAuthProfile("student");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => ({}));
  const parsed = submitAttemptSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid submission payload" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("*, quizzes(id, passing_score, course_id)")
    .eq("id", attemptId)
    .single();

  if (!attempt || attempt.student_id !== profile.id) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  if (attempt.status !== "in_progress") {
    return NextResponse.json({
      attemptId: attempt.id,
      status: attempt.status,
      score: attempt.score,
      maxScore: attempt.max_score,
      percentage: attempt.percentage,
      passed: attempt.passed,
    });
  }

  const quizMeta = (
    attempt as unknown as {
      quizzes: { id: string; passing_score: number; course_id: string };
    }
  ).quizzes;

  const now = new Date();
  const expiresAt = new Date(attempt.expires_at);
  // 15-second grace window for network transit
  const isExpired = now.getTime() > expiresAt.getTime() + 15_000;

  // Load saved answers from DB
  const { data: savedRows } = await supabase
    .from("attempt_answers")
    .select("question_id, selected_option_index")
    .eq("attempt_id", attemptId);

  const effectiveAnswers: Record<string, number | null> = {};
  for (const row of savedRows ?? []) {
    effectiveAnswers[row.question_id] = row.selected_option_index;
  }

  // Only accept client-submitted answers if within the server deadline
  if (!isExpired) {
    for (const [qId, selected] of Object.entries(parsed.data.answers)) {
      effectiveAnswers[qId] = selected;
    }
  }

  const snapshot = attempt.snapshot as AttemptSnapshot;
  const questionIds = snapshot.questions.map((q) => q.question_id);

  const { data: authoritativeQuestions, error: qError } = await admin
    .from("questions")
    .select("*")
    .in("id", questionIds);

  if (qError || !authoritativeQuestions) {
    return NextResponse.json(
      { error: "Failed to load authoritative questions for grading." },
      { status: 500 }
    );
  }

  const questionsById = new Map<string, Question>(
    authoritativeQuestions.map((q) => [q.id, q as Question])
  );

  const graded = gradeAttempt(
    snapshot,
    questionsById,
    effectiveAnswers,
    quizMeta.passing_score
  );

  const answerRows = graded.records.map((r) => ({
    attempt_id: attemptId,
    question_id: r.questionId,
    selected_option_index: r.selectedDisplayedIndex,
    is_correct: r.isCorrect,
    answered_at: now.toISOString(),
  }));

  if (answerRows.length > 0) {
    await admin
      .from("attempt_answers")
      .upsert(answerRows, { onConflict: "attempt_id,question_id" });
  }

  const finalStatus = isExpired ? "expired" : "submitted";
  const { data: updatedAttempt, error: updateError } = await admin
    .from("quiz_attempts")
    .update({
      status: finalStatus,
      submitted_at: now.toISOString(),
      score: graded.score,
      max_score: graded.maxScore,
      percentage: graded.percentage,
      passed: graded.passed,
    })
    .eq("id", attemptId)
    .select("*")
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({
    attempt: updatedAttempt,
    isExpired,
  });
}
