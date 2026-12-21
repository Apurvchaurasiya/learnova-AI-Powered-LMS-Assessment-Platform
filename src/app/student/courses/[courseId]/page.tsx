import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { FileText } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatBytes, formatDate } from "@/lib/utils";
import { AppShell } from "@/components/layout/app-shell";
import {
  DocumentDownloadButton,
  StartQuizButton,
} from "@/components/student/course-learning-actions";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { QuizCard } from "@/components/ui/domain-cards";
import { PageHeader } from "@/components/ui/page-header";

type Props = { params: Promise<{ courseId: string }> };

export default async function StudentCourseLearningPage({ params }: Props) {
  const { courseId } = await params;
  const profile = await requireProfile("student");
  const supabase = await createClient();

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("id")
    .eq("course_id", courseId)
    .eq("student_id", profile.id)
    .maybeSingle();

  if (!enrollment) {
    redirect("/courses");
  }

  const [
    { data: course },
    { data: documents },
    { data: quizzes },
    { data: attempts },
  ] = await Promise.all([
    supabase
      .from("courses")
      .select(
        "*, instructor:profiles!courses_instructor_id_fkey(full_name, email, bio)"
      )
      .eq("id", courseId)
      .eq("status", "published")
      .single(),
    supabase
      .from("course_documents")
      .select("id, file_name, file_size, created_at")
      .eq("course_id", courseId)
      .order("created_at", { ascending: false }),
    supabase
      .from("quizzes")
      .select("*")
      .eq("course_id", courseId)
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    supabase
      .from("quiz_attempts")
      .select(
        "id, quiz_id, status, score, max_score, percentage, passed, submitted_at"
      )
      .eq("student_id", profile.id)
      .order("created_at", { ascending: false }),
  ]);

  if (!course) {
    notFound();
  }

  const instructor = course.instructor as unknown as {
    full_name: string;
    email: string;
    bio: string | null;
  } | null;

  return (
    <AppShell profile={profile}>
      <Breadcrumb
        className="mb-4"
        items={[
          { label: "Dashboard", href: "/student" },
          { label: course.title },
        ]}
      />
      <PageHeader
        title={course.title}
        badge={<Badge variant="indigo">{course.category}</Badge>}
        description={`${course.description} — Instructor: ${instructor?.full_name ?? "Instructor"}`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Course Materials */}
          <Card>
            <CardHeader className="border-b border-[#343143] pb-4">
              <CardTitle>Course Materials</CardTitle>
              <CardDescription>
                Download lecture notes and readings to prepare for assessments.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {!documents || documents.length === 0 ? (
                <p className="p-6 text-sm text-[#C0BDCC]">
                  No course documents uploaded yet.
                </p>
              ) : (
                <div className="divide-y divide-[#343143]">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#191925]/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#343143] bg-[#191925] text-[#A78BFA]">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#FAF9FF] truncate">
                            {doc.file_name}
                          </div>
                          <div className="text-xs font-mono text-[#C0BDCC]">
                            {formatBytes(doc.file_size)} · Added{" "}
                            {formatDate(doc.created_at)}
                          </div>
                        </div>
                      </div>
                      <DocumentDownloadButton
                        courseId={courseId}
                        documentId={doc.id}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Published Quizzes */}
          <Card>
            <CardHeader className="border-b border-[#343143] pb-4">
              <CardTitle>Assessments</CardTitle>
              <CardDescription>
                Timed quizzes with randomized question and answer ordering.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {!quizzes || quizzes.length === 0 ? (
                <p className="p-6 text-sm text-[#C0BDCC]">
                  No published quizzes available yet.
                </p>
              ) : (
                <div className="divide-y divide-[#343143]">
                  {quizzes.map((quiz) => {
                    const quizAttempts = (attempts ?? []).filter(
                      (a) => a.quiz_id === quiz.id
                    );
                    const inProgress = quizAttempts.find(
                      (a) => a.status === "in_progress"
                    );

                    return (
                      <QuizCard
                        key={quiz.id}
                        quiz={quiz}
                        actions={
                          inProgress ? (
                            <Link
                              href={`/student/quizzes/${quiz.id}/attempt/${inProgress.id}`}
                            >
                              <Button size="sm">Resume Attempt</Button>
                            </Link>
                          ) : (
                            <StartQuizButton quizId={quiz.id} />
                          )
                        }
                      />
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Past Attempts Sidebar */}
        <Card className="h-fit">
          <CardHeader className="border-b border-[#343143] pb-4">
            <CardTitle>Your Attempts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {!attempts ||
            attempts.filter((a) =>
              (quizzes ?? []).some((q) => q.id === a.quiz_id)
            ).length === 0 ? (
              <p className="p-6 text-sm text-[#C0BDCC]">
                You haven&apos;t attempted any quizzes in this course yet.
              </p>
            ) : (
              <div className="divide-y divide-[#343143]">
                {attempts
                  .filter((a) =>
                    (quizzes ?? []).some((q) => q.id === a.quiz_id)
                  )
                  .map((att) => {
                    const quiz = (quizzes ?? []).find(
                      (q) => q.id === att.quiz_id
                    );
                    return (
                      <Link
                        key={att.id}
                        href={
                          att.status === "in_progress"
                            ? `/student/quizzes/${att.quiz_id}/attempt/${att.id}`
                            : `/student/attempts/${att.id}`
                        }
                        className="flex items-center justify-between px-5 py-3.5 hover:bg-[#191925]/50 text-sm transition-colors"
                      >
                        <div>
                          <div className="font-medium text-[#FAF9FF]">
                            {quiz?.title ?? "Quiz"}
                          </div>
                          <div className="text-xs font-mono text-[#C0BDCC]">
                            {att.submitted_at
                              ? formatDate(att.submitted_at)
                              : "In progress"}
                          </div>
                        </div>
                        {att.status === "in_progress" ? (
                          <Badge variant="warning">Active</Badge>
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
