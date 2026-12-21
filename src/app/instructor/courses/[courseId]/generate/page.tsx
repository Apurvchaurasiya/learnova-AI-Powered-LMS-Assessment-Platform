import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { CourseSubnav } from "@/components/instructor/course-subnav";
import { AiGenerator } from "@/components/instructor/ai-generator";
import type { Course, CourseDocument, Quiz } from "@/types/database";

type Props = {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ doc?: string; quiz?: string }>;
};

export default async function GenerateQuestionsPage({
  params,
  searchParams,
}: Props) {
  const { courseId } = await params;
  const { doc, quiz } = await searchParams;
  const profile = await requireProfile("instructor");
  const supabase = await createClient();

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .eq("instructor_id", profile.id)
    .single();

  if (!course) {
    notFound();
  }

  const [{ data: documents }, { data: quizzes }] = await Promise.all([
    supabase
      .from("course_documents")
      .select("*")
      .eq("course_id", courseId)
      .eq("status", "extracted")
      .order("created_at", { ascending: false }),
    supabase
      .from("quizzes")
      .select("*")
      .eq("course_id", courseId)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <AppShell profile={profile}>
      <CourseSubnav course={course as Course} />
      <AiGenerator
        courseId={courseId}
        documents={(documents ?? []) as CourseDocument[]}
        quizzes={(quizzes ?? []) as Quiz[]}
        initialDocId={doc}
        initialQuizId={quiz}
      />
    </AppShell>
  );
}
