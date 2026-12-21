import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { sanitizeSnapshotForStudent } from "@/lib/quiz/assessment";
import { createClient } from "@/lib/supabase/server";
import { saveAnswerSchema } from "@/lib/validations";
import type { AttemptSnapshot } from "@/types/database";

type Params = { params: Promise<{ attemptId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { attemptId } = await params;
  const { profile, error, status } = await getApiAuthProfile();
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("*, quizzes(*)")
    .eq("id", attemptId)
    .single();

  if (!attempt) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  const quiz = (attempt as unknown as { quizzes: { instructor_id: string } })
    .quizzes;
  const isOwner = attempt.student_id === profile.id;
  const isInstructor = quiz?.instructor_id === profile.id;

  if (!isOwner && !isInstructor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: savedAnswers } = await supabase
    .from("attempt_answers")
    .select("question_id, selected_option_index, is_correct")
    .eq("attempt_id", attemptId);

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      quiz_id: attempt.quiz_id,
      status: attempt.status,
      started_at: attempt.started_at,
      expires_at: attempt.expires_at,
      submitted_at: attempt.submitted_at,
      score: attempt.score,
      max_score: attempt.max_score,
      percentage: attempt.percentage,
      passed: attempt.passed,
    },
    questions: sanitizeSnapshotForStudent(attempt.snapshot as AttemptSnapshot),
    savedAnswers: savedAnswers ?? [],
  });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { attemptId } = await params;
  const { profile, error, status } = await getApiAuthProfile("student");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => null);
  const parsed = saveAnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid answer payload" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("id, student_id, status, expires_at, snapshot")
    .eq("id", attemptId)
    .single();

  if (!attempt || attempt.student_id !== profile.id) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  if (attempt.status !== "in_progress") {
    return NextResponse.json(
      { error: "This attempt has already been finalized." },
      { status: 400 }
    );
  }

  if (Date.now() > new Date(attempt.expires_at).getTime() + 5000) {
    return NextResponse.json(
      { error: "Quiz time has expired." },
      { status: 400 }
    );
  }

  const snapshot = attempt.snapshot as AttemptSnapshot;
  const validQuestion = snapshot.questions.some(
    (q) => q.question_id === parsed.data.questionId
  );
  if (!validQuestion) {
    return NextResponse.json(
      { error: "Question is not part of this attempt." },
      { status: 400 }
    );
  }

  const { error: upsertError } = await supabase
    .from("attempt_answers")
    .upsert(
      {
        attempt_id: attemptId,
        question_id: parsed.data.questionId,
        selected_option_index: parsed.data.selectedOptionIndex,
        answered_at: new Date().toISOString(),
      },
      { onConflict: "attempt_id,question_id" }
    );

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
