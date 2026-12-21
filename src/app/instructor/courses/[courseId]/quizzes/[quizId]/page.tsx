import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { QuizPublisher } from "@/components/instructor/quiz-publisher";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { PageHeader } from "@/components/ui/page-header";
import type { Quiz } from "@/types/database";

type Props = { params: Promise<{ courseId: string; quizId: string }> };

export default async function QuizPublishPage({ params }: Props) {
  const { courseId, quizId } = await params;
  const profile = await requireProfile("instructor");
  const supabase = await createClient();

  const [{ data: quiz }, { data: questions }] = await Promise.all([
    supabase
      .from("quizzes")
      .select("*")
      .eq("id", quizId)
      .eq("course_id", courseId)
      .eq("instructor_id", profile.id)
      .single(),
    supabase.from("questions").select("id, status").eq("quiz_id", quizId),
  ]);

  if (!quiz) {
    notFound();
  }

  const approvedCount = (questions ?? []).filter(
    (q) => q.status === "approved"
  ).length;
  const totalCount = (questions ?? []).length;

  return (
    <AppShell profile={profile}>
      <Breadcrumb
        className="mb-4"
        items={[
          { label: "Dashboard", href: "/instructor" },
          { label: "Course", href: `/instructor/courses/${courseId}` },
          { label: quiz.title },
        ]}
      />
      <PageHeader
        title="Configure & Publish Quiz"
        description="Set time limits, passing threshold, randomization, and publication status."
      />

      <QuizPublisher
        courseId={courseId}
        quiz={quiz as Quiz}
        approvedCount={approvedCount}
        totalCount={totalCount}
      />
    </AppShell>
  );
}
