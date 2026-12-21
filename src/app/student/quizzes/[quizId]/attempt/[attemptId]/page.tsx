import { notFound, redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { sanitizeSnapshotForStudent } from "@/lib/quiz/assessment";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { QuizRunner } from "@/components/student/quiz-runner";
import type { AttemptSnapshot } from "@/types/database";

type Props = {
  params: Promise<{ quizId: string; attemptId: string }>;
};

export default async function QuizAttemptPage({ params }: Props) {
  const { quizId, attemptId } = await params;
  const profile = await requireProfile("student");
  const supabase = await createClient();

  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("*, quizzes(id, title, duration_minutes, passing_score, course_id)")
    .eq("id", attemptId)
    .eq("quiz_id", quizId)
    .eq("student_id", profile.id)
    .single();

  if (!attempt) {
    notFound();
  }

  if (attempt.status !== "in_progress") {
    redirect(`/student/attempts/${attemptId}`);
  }

  const { data: savedAnswers } = await supabase
    .from("attempt_answers")
    .select("question_id, selected_option_index")
    .eq("attempt_id", attemptId);

  const quiz = attempt.quizzes as unknown as {
    id: string;
    title: string;
    duration_minutes: number;
    passing_score: number;
    course_id: string;
  };

  return (
    <AppShell profile={profile}>
      <QuizRunner
        attemptId={attempt.id}
        quizTitle={quiz.title}
        expiresAt={attempt.expires_at}
        questions={sanitizeSnapshotForStudent(attempt.snapshot as AttemptSnapshot)}
        initialAnswers={(savedAnswers ?? []).reduce<Record<string, number | null>>(
          (acc, row) => {
            acc[row.question_id] = row.selected_option_index;
            return acc;
          },
          {}
        )}
      />
    </AppShell>
  );
}
