import Link from "next/link";
import { Award, CheckCircle2, TrendingUp } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ProgressBar } from "@/components/ui/progress-bar";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/states";

export default async function StudentProgressPage() {
  const profile = await requireProfile("student");
  const supabase = await createClient();

  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select(
      `
      id, status, score, max_score, percentage, passed, started_at, submitted_at,
      quiz:quizzes!inner(
        id, title, passing_score,
        course:courses!inner(id, title)
      )
    `
    )
    .eq("student_id", profile.id)
    .order("created_at", { ascending: false });

  const attemptList = attempts ?? [];
  const completed = attemptList.filter((a) => a.status !== "in_progress");
  const passedCount = completed.filter((a) => a.passed).length;
  const avgPercentage =
    completed.length > 0
      ? Math.round(
          completed.reduce((s, a) => s + Number(a.percentage ?? 0), 0) /
            completed.length
        )
      : null;

  return (
    <AppShell profile={profile}>
      <PageHeader
        title="Learning Progress"
        description="Review your assessment history, scores, and pass rates across all courses."
      />

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <StatCard
          label="Completed Quizzes"
          value={completed.length}
          icon={<CheckCircle2 className="h-4 w-4 text-[#A78BFA]" />}
        />
        <StatCard
          label="Quizzes Passed"
          value={`${passedCount} / ${completed.length}`}
          icon={<Award className="h-4 w-4 text-[#34D399]" />}
        />
        <StatCard
          label="Average Score"
          value={avgPercentage !== null ? `${avgPercentage}%` : "—"}
          icon={<TrendingUp className="h-4 w-4 text-[#38BDF8]" />}
        />
      </div>

      <Card>
        <CardHeader className="border-b border-[#343143] pb-4">
          <CardTitle>Attempt History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {attemptList.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-5 w-5" />}
              title="No quiz attempts recorded yet"
              description="Enroll in a course and take a quiz to track your progress."
            />
          ) : (
            <div className="divide-y divide-[#343143]">
              {attemptList.map((att) => {
                const quiz = att.quiz as unknown as {
                  id: string;
                  title: string;
                  course: { id: string; title: string };
                };

                return (
                  <div
                    key={att.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-[#191925]/40 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-heading text-sm font-semibold text-[#FAF9FF]">
                        {quiz.title}
                      </div>
                      <p className="mt-0.5 text-xs font-mono text-[#C0BDCC]">
                        {quiz.course.title} ·{" "}
                        {att.submitted_at
                          ? `Submitted ${formatDateTime(att.submitted_at)}`
                          : `Started ${formatDateTime(att.started_at)}`}
                      </p>
                      {att.status !== "in_progress" &&
                        att.percentage !== null && (
                          <ProgressBar
                            value={Number(att.percentage)}
                            tone={att.passed ? "success" : "danger"}
                            className="mt-2.5 max-w-xs"
                          />
                        )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {att.status === "in_progress" ? (
                        <>
                          <Badge variant="warning">In Progress</Badge>
                          <Link
                            href={`/student/quizzes/${quiz.id}/attempt/${att.id}`}
                          >
                            <Button size="sm">Resume</Button>
                          </Link>
                        </>
                      ) : (
                        <>
                          <Badge variant={att.passed ? "success" : "danger"}>
                            {att.score}/{att.max_score} ({att.percentage}%)
                          </Badge>
                          <Link href={`/student/attempts/${att.id}`}>
                            <Button size="sm" variant="outline">
                              View Breakdown
                            </Button>
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
