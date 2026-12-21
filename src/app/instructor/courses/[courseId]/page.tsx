import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { CourseSubnav } from "@/components/instructor/course-subnav";
import { CourseWorkspace } from "@/components/instructor/course-workspace";
import type { Course, Quiz } from "@/types/database";

type Props = { params: Promise<{ courseId: string }> };

export default async function InstructorCourseWorkspacePage({ params }: Props) {
  const { courseId } = await params;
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

  const [{ data: quizzes }, { data: enrollments }, { data: attempts }] =
    await Promise.all([
      supabase
        .from("quizzes")
        .select("*")
        .eq("course_id", courseId)
        .order("created_at", { ascending: false }),
      supabase
        .from("enrollments")
        .select("*, student:profiles!enrollments_student_id_fkey(id, full_name, email)")
        .eq("course_id", courseId)
        .order("enrolled_at", { ascending: false }),
      supabase
        .from("quiz_attempts")
        .select(
          "id, quiz_id, student_id, status, score, max_score, percentage, passed, submitted_at, quizzes!inner(course_id, title), student:profiles!quiz_attempts_student_id_fkey(full_name, email)"
        )
        .eq("quizzes.course_id", courseId)
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

  return (
    <AppShell profile={profile}>
      <CourseSubnav course={course as Course} />
      <CourseWorkspace
        course={course as Course}
        initialQuizzes={(quizzes ?? []) as Quiz[]}
        enrollments={(enrollments ?? []) as unknown as Array<{
          id: string;
          enrolled_at: string;
          status: string;
          student: { id: string; full_name: string; email: string } | null;
        }>}
        attempts={(attempts ?? []) as unknown as Array<{
          id: string;
          status: string;
          score: number | null;
          max_score: number;
          percentage: number | null;
          passed: boolean | null;
          submitted_at: string | null;
          quizzes: { title: string } | null;
          student: { full_name: string; email: string } | null;
        }>}
      />
    </AppShell>
  );
}
