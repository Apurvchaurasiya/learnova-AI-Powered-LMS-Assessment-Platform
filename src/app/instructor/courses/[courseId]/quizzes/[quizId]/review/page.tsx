import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { QuestionReviewer } from "@/components/instructor/question-reviewer";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import type { CourseDocument, Question, Quiz } from "@/types/database";

type Props = { params: Promise<{ courseId: string; quizId: string }> };

export default async function QuizReviewPage({ params }: Props) {
  const { courseId, quizId } = await params;
  const profile = await requireProfile("instructor");
  const supabase = await createClient();

  const [{ data: quiz }, { data: questions }, { data: documents }] =
    await Promise.all([
      supabase
        .from("quizzes")
        .select("*")
        .eq("id", quizId)
        .eq("course_id", courseId)
        .eq("instructor_id", profile.id)
        .single(),
      supabase
        .from("questions")
        .select("*")
        .eq("quiz_id", quizId)
        .order("created_at", { ascending: true }),
      supabase
        .from("course_documents")
        .select("*")
        .eq("course_id", courseId)
        .eq("status", "extracted"),
    ]);

  if (!quiz) {
    notFound();
  }

  return (
    <AppShell profile={profile}>
      <Breadcrumb
        className="mb-4"
        items={[
          { label: "Dashboard", href: "/instructor" },
          { label: "Course", href: `/instructor/courses/${courseId}` },
          { label: quiz.title, href: `/instructor/courses/${courseId}/quizzes/${quizId}` },
          { label: "Review Questions" },
        ]}
      />
      <PageHeader
        title={`Review Questions — ${quiz.title}`}
        description="Verify source evidence, edit wording, and approve questions before publishing."
        actions={
          <>
            <Link
              href={`/instructor/courses/${courseId}/generate?quiz=${quizId}`}
            >
              <Button variant="outline" size="sm">
                Generate More
              </Button>
            </Link>
            <Link href={`/instructor/courses/${courseId}/quizzes/${quizId}`}>
              <Button variant="aurora" size="sm">
                Configure & Publish
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </>
        }
      />

      <QuestionReviewer
        courseId={courseId}
        quiz={quiz as Quiz}
        initialQuestions={(questions ?? []) as Question[]}
        documents={(documents ?? []) as CourseDocument[]}
      />
    </AppShell>
  );
}
