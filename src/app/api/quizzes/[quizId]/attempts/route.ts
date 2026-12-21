import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import {
  buildAttemptSnapshot,
  gradeAttempt,
  sanitizeSnapshotForStudent,
} from "@/lib/quiz/assessment";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { AttemptSnapshot, Question } from "@/types/database";

type Params = { params: Promise<{ quizId: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
  const { quizId } = await params;
  const { profile, error, status } = await getApiAuthProfile("student");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const admin = createAdminClient();

  // Verify quiz is published and student is enrolled in its published course
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("*, courses!inner(id, status)")
    .eq("id", quizId)
    .single();

  const parentCourseStatus = (
    quiz as unknown as { courses?: { status: string } } | null
  )?.courses?.status;

  if (!quiz || quiz.status !== "published" || parentCourseStatus !== "published") {
    return NextResponse.json(
      { error: "Quiz is not available." },
      { status: 404 }
    );
  }

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id")
    .eq("course_id", quiz.course_id)
    .eq("student_id", profile.id)
    .maybeSingle();

  if (!enrollment) {
    return NextResponse.json(
      { error: "You must be enrolled in this course to attempt the quiz." },
      { status: 403 }
    );
  }

  // Check for an existing in-progress attempt
  const { data: existingAttempt } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("quiz_id", quizId)
    .eq("student_id", profile.id)
    .eq("status", "in_progress")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingAttempt) {
    const now = Date.now();
    const expiresAt = new Date(existingAttempt.expires_at).getTime();

    if (now <= expiresAt) {
      const { data: savedAnswers } = await supabase
        .from("attempt_answers")
        .select("question_id, selected_option_index")
        .eq("attempt_id", existingAttempt.id);

      return NextResponse.json({
        attempt: {
          id: existingAttempt.id,
          quiz_id: existingAttempt.quiz_id,
          status: existingAttempt.status,
          started_at: existingAttempt.started_at,
          expires_at: existingAttempt.expires_at,
          max_score: existingAttempt.max_score,
        },
        questions: sanitizeSnapshotForStudent(
          existingAttempt.snapshot as AttemptSnapshot
        ),
        savedAnswers: savedAnswers ?? [],
      });
    }

    // Expire stale attempt using saved answers
    const { data: quizQuestions } = await admin
      .from("questions")
      .select("*")
      .eq("quiz_id", quizId)
      .eq("status", "approved");

    const { data: savedAnswers } = await admin
      .from("attempt_answers")
      .select("question_id, selected_option_index")
      .eq("attempt_id", existingAttempt.id);

    const answerMap: Record<string, number | null> = {};
    for (const a of savedAnswers ?? []) {
      answerMap[a.question_id] = a.selected_option_index;
    }

    const qMap = new Map<string, Question>(
      (quizQuestions ?? []).map((q) => [q.id, q as Question])
    );
    const graded = gradeAttempt(
      existingAttempt.snapshot as AttemptSnapshot,
      qMap,
      answerMap,
      quiz.passing_score
    );

    await admin
      .from("quiz_attempts")
      .update({
        status: "expired",
        submitted_at: existingAttempt.expires_at,
        score: graded.score,
        max_score: graded.maxScore,
        percentage: graded.percentage,
        passed: graded.passed,
      })
      .eq("id", existingAttempt.id);
  }

  // Fetch approved questions on server using admin client
  const { data: approvedQuestions, error: qError } = await admin
    .from("questions")
    .select("*")
    .eq("quiz_id", quizId)
    .eq("status", "approved")
    .order("created_at", { ascending: true });

  if (qError || !approvedQuestions || approvedQuestions.length === 0) {
    return NextResponse.json(
      { error: "This quiz has no approved questions yet." },
      { status: 400 }
    );
  }

  const snapshot = buildAttemptSnapshot(
    approvedQuestions as Question[],
    quiz.shuffle_questions,
    quiz.shuffle_options
  );

  const startedAt = new Date();
  const expiresAt = new Date(
    startedAt.getTime() + quiz.duration_minutes * 60 * 1000
  );

  const { data: attempt, error: insertError } = await supabase
    .from("quiz_attempts")
    .insert({
      quiz_id: quizId,
      student_id: profile.id,
      status: "in_progress",
      snapshot,
      started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
      max_score: snapshot.questions.length,
    })
    .select("id, quiz_id, status, started_at, expires_at, max_score")
    .single();

  if (insertError || !attempt) {
    return NextResponse.json(
      { error: insertError?.message ?? "Failed to start quiz attempt" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      attempt,
      questions: sanitizeSnapshotForStudent(snapshot),
      savedAnswers: [],
    },
    { status: 201 }
  );
}
