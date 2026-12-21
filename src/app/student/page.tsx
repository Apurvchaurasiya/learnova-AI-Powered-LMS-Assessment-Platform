import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, Compass, TrendingUp } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/states";

export default async function StudentDashboardPage() {
  const profile = await requireProfile("student");
  const supabase = await createClient();

  const [{ data: enrollments }, { data: attempts }] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        `
        id, status, enrolled_at,
        course:courses!inner(
          id, title, category, description, status,
          instructor:profiles!courses_instructor_id_fkey(full_name)
        )
      `
      )
      .eq("student_id", profile.id)
      .order("enrolled_at", { ascending: false }),
    supabase
      .from("quiz_attempts")
      .select(
        `
        id, status, score, max_score, percentage, passed, submitted_at,
        quiz:quizzes!inner(id, title, course_id)
      `
      )
      .eq("student_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const enrolledList = enrollments ?? [];
  const attemptList = attempts ?? [];
  const completedAttempts = attemptList.filter(
    (a) => a.status !== "in_progress"
  );
  const avgScore =
    completedAttempts.length > 0
      ? Math.round(
          completedAttempts.reduce(
            (sum, a) => sum + Number(a.percentage ?? 0),
            0
          ) / completedAttempts.length
        )
      : null;

  return (
    <AppShell profile={profile}>
      <PageHeader
        title={`Welcome back, ${profile.full_name}`}
        description="Continue your enrolled courses or discover new assessments."
        actions={
          <>
            <Link href="/student/progress">
              <Button variant="outline">
                <TrendingUp className="h-4 w-4" />
                View Progress
              </Button>
            </Link>
            <Link href="/courses">
              <Button variant="aurora">
                <Compass className="h-4 w-4" />
                Discover Courses
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <StatCard
          label="Enrolled Courses"
          value={enrolledList.length}
          icon={<BookOpen className="h-4 w-4 text-[#A78BFA]" />}
        />
        <StatCard
          label="Quizzes Completed"
          value={completedAttempts.length}
          icon={<CheckCircle2 className="h-4 w-4 text-[#34D399]" />}
        />
        <StatCard
          label="Average Score"
          value={avgScore !== null ? `${avgScore}%` : "—"}
          icon={<TrendingUp className="h-4 w-4 text-[#38BDF8]" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-[#343143] pb-4">
            <CardTitle>Enrolled Courses</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {enrolledList.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-5 w-5" />}
                title="You haven't enrolled in any courses yet"
                description="Browse published courses to access materials and quizzes."
                action={
                  <Link href="/courses">
                    <Button size="sm">Browse Courses</Button>
                  </Link>
                }
              />
            ) : (
              <div className="divide-y divide-[#343143]">
                {enrolledList.map((item) => {
                  const course = item.course as unknown as {
                    id: string;
                    title: string;
                    category: string;
                    instructor: { full_name: string } | null;
                  };
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#191925]/50"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/student/courses/${course.id}`}
                          className="font-heading text-sm font-semibold text-[#FAF9FF] hover:text-[#A78BFA] truncate block transition-colors"
                        >
                          {course.title}
                        </Link>
                        <p className="mt-1 text-xs font-mono text-[#C0BDCC]">
                          {course.category} · Instructor:{" "}
                          {course.instructor?.full_name ?? "Instructor"} ·{" "}
                          {formatDate(item.enrolled_at)}
                        </p>
                      </div>
                      <Link href={`/student/courses/${course.id}`}>
                        <Button size="sm" variant="secondary">
                          Open
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader className="border-b border-[#343143] pb-4">
            <CardTitle>Recent Attempts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {attemptList.length === 0 ? (
              <p className="p-6 text-sm text-[#C0BDCC]">
                No quiz attempts yet.
              </p>
            ) : (
              <div className="divide-y divide-[#343143]">
                {attemptList.map((att) => {
                  const quiz = att.quiz as unknown as {
                    id: string;
                    title: string;
                  };
                  return (
                    <Link
                      key={att.id}
                      href={
                        att.status === "in_progress"
                          ? `/student/quizzes/${quiz.id}/attempt/${att.id}`
                          : `/student/attempts/${att.id}`
                      }
                      className="flex items-center justify-between px-5 py-3.5 hover:bg-[#191925]/50 text-sm transition-colors"
                    >
                      <span className="font-medium text-[#FAF9FF] truncate pr-2">
                        {quiz.title}
                      </span>
                      {att.status === "in_progress" ? (
                        <Badge variant="warning">Resume</Badge>
                      ) : (
                        <Badge variant={att.passed ? "success" : "danger"}>
                          {att.percentage}%
                        </Badge>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
