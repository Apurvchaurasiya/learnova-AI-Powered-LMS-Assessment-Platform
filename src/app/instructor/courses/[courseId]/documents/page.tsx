import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { CourseSubnav } from "@/components/instructor/course-subnav";
import { DocumentManager } from "@/components/instructor/document-manager";
import type { Course, CourseDocument } from "@/types/database";

type Props = { params: Promise<{ courseId: string }> };

export default async function CourseDocumentsPage({ params }: Props) {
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

  const { data: documents } = await supabase
    .from("course_documents")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  return (
    <AppShell profile={profile}>
      <CourseSubnav course={course as Course} />
      <DocumentManager
        courseId={courseId}
        initialDocuments={(documents ?? []) as CourseDocument[]}
      />
    </AppShell>
  );
}
