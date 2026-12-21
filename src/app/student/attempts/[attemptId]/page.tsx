import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import type { AttemptSnapshot, Question } from "@/types/database";

type Props = { params: Promise<{ attemptId: string }> };

export default async function QuizResultsPage({ params }: Props) {
  const { attemptId } = await params;
  const profile = await requireProfile("student");
  const supabase = await createClient();
  const admin = createAdminClient();

  const { data: attempt } = await supabase
    .from("quiz_attempts")
    .select("*, quizzes(id, title, passing_score, course_id)")
    .eq("id", attemptId)
    .eq("student_id", profile.id)
    .single();

  if (!attempt) {
    notFound();
  }

  const quiz = attempt.quizzes as unknown as {
    id: string;
    title: string;
    passing_score: number;
    course_id: string;
  };

  if (attempt.status === "in_progress") {
    redirect(`/student/quizzes/${quiz.id}/attempt/${attemptId}`);
  }

  const snapshot = attempt.snapshot as AttemptSnapshot;
  const questionIds = snapshot.questions.map((q) => q.question_id);

  const [{ data: answerRows }, { data: questionRows }] = await Promise.all([
    supabase
      .from("attempt_answers")
      .select("question_id, selected_option_index, is_correct")
      .eq("attempt_id", attemptId),
    admin.from("questions").select("*").in("id", questionIds),
  ]);

  const answersByQ = new Map(
    (answerRows ?? []).map((a) => [a.question_id, a])
  );
  const questionsById = new Map(
    (questionRows ?? []).map((q) => [q.id, q as Question])
  );

  return (
    <AppShell profile={profile}>
      <Breadcrumb
        className="mb-4"
        items={[
          { label: "Dashboard", href: "/student" },
          { label: "Course", href: `/student/courses/${quiz.course_id}` },
          { label: "Results" },
        ]}
      />
      <PageHeader
        title={`Quiz Results — ${quiz.title}`}
        description={`Submitted ${formatDateTime(attempt.submitted_at)} · Status: ${attempt.status}`}
        actions={
          <Link href="/student/progress">
            <Button variant="outline" size="sm">
              View All Progress
            </Button>
          </Link>
        }
      />

      {/* Score Summary */}
      <Card className="mb-8">
        <CardContent className="p-6 flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="text-xs uppercase tracking-wider text-[#C0BDCC]">
                Server-Calculated Score
              </div>
              <div className="mt-1 font-heading font-mono text-3xl font-semibold text-[#FAF9FF]">
                {attempt.score} / {attempt.max_score}
              </div>
            </div>
            <div className="h-10 w-px bg-[#343143] hidden sm:block" />
            <div>
              <div className="text-xs uppercase tracking-wider text-[#C0BDCC]">
                Percentage
              </div>
              <div className="mt-1 font-heading font-mono text-3xl font-semibold text-[#FAF9FF]">
                {attempt.percentage}%
              </div>
            </div>
            <div className="h-10 w-px bg-[#343143] hidden sm:block" />
            <div>
              <div className="text-xs uppercase tracking-wider text-[#C0BDCC]">
                Passing Threshold
              </div>
              <div className="mt-1 font-mono text-lg font-medium text-[#C0BDCC]">
                {quiz.passing_score}%
              </div>
            </div>
          </div>

          <Badge
            variant={attempt.passed ? "success" : "danger"}
            className="text-sm px-3.5 py-1"
          >
            {attempt.passed ? "Passed" : "Did Not Pass"}
          </Badge>
        </CardContent>
      </Card>

      {/* Detailed Breakdown */}
      <div className="space-y-4">
        <h2 className="font-heading text-lg font-semibold text-[#FAF9FF]">
          Question Breakdown
        </h2>

        {snapshot.questions.map((snapQ, idx) => {
          const ans = answersByQ.get(snapQ.question_id);
          const fullQ = questionsById.get(snapQ.question_id);
          const selectedDisplayed = ans?.selected_option_index ?? null;
          const isCorrect = Boolean(ans?.is_correct);

          const correctDisplayedIndex = fullQ
            ? snapQ.option_permutation.findIndex(
                (orig) => orig === fullQ.correct_option_index
              )
            : -1;

          return (
            <Card key={snapQ.question_id}>
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <CardTitle className="text-xs font-mono uppercase tracking-wider text-[#C0BDCC]">
                  Question {idx + 1}
                </CardTitle>
                {isCorrect ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#34D399]">
                    <CheckCircle2 className="h-4 w-4" />
                    Correct
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#FB7185]">
                    <XCircle className="h-4 w-4" />
                    Incorrect
                  </span>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm font-medium text-[#FAF9FF] leading-relaxed">
                  {snapQ.question_text}
                </p>

                <div className="grid gap-2 sm:grid-cols-2 text-xs">
                  {snapQ.options.map((opt, oIdx) => {
                    const isSelected = selectedDisplayed === oIdx;
                    const isRightAnswer = correctDisplayedIndex === oIdx;

                    return (
                      <div
                        key={oIdx}
                        className={`rounded-lg border px-3 py-2 ${
                          isRightAnswer
                            ? "border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399] font-medium"
                            : isSelected && !isRightAnswer
                            ? "border-[#FB7185]/40 bg-[#FB7185]/10 text-[#FB7185]"
                            : "border-[#343143] bg-[#191925] text-[#C0BDCC]"
                        }`}
                      >
                        {String.fromCharCode(65 + oIdx)}. {opt}
                        {isSelected ? " (Your answer)" : ""}
                      </div>
                    );
                  })}
                </div>

                {fullQ && (
                  <div className="rounded-lg border border-[#343143] bg-[#191925]/70 px-3.5 py-2.5 text-xs text-[#C0BDCC] space-y-1">
                    <p>
                      <span className="font-medium text-[#FAF9FF]">
                        Feedback:{" "}
                      </span>
                      {fullQ.explanation}
                    </p>
                    <p>
                      <span className="font-medium text-[#FAF9FF]">
                        Source evidence:{" "}
                      </span>
                      &ldquo;{fullQ.source_evidence}&rdquo;
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
