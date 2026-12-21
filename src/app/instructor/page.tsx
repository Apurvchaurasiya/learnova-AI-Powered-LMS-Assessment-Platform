import Link from "next/link";
import { ArrowRight, BookOpen, FileText, Plus, Users } from "lucide-react";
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

export default async function InstructorDashboardPage() {
  const profile = await requireProfile("instructor");
  const supabase = await createClient();

  const { data: courses } = await supabase
    .from("courses")
    .select("*")
    .eq("instructor_id", profile.id)
    .order("created_at", { ascending: false });

  const courseList = courses ?? [];
  const courseIds = courseList.map((c) => c.id);

  const [
    { count: totalDocuments },
    { count: totalEnrollments },
    { data: quizzes },
  ] = await Promise.all([
    courseIds.length > 0
      ? supabase
          .from("course_documents")
          .select("id", { count: "exact", head: true })
          .in("course_id", courseIds)
      : Promise.resolve({ count: 0 }),
    courseIds.length > 0
      ? supabase
          .from("enrollments")
          .select("id", { count: "exact", head: true })
          .in("course_id", courseIds)
      : Promise.resolve({ count: 0 }),
    courseIds.length > 0
      ? supabase.from("quizzes").select("id, status").in("course_id", courseIds)
      : Promise.resolve({ data: [] }),
  ]);

  const publishedCourses = courseList.filter(
    (c) => c.status === "published"
  ).length;
  const publishedQuizzes = (quizzes ?? []).filter(
    (q) => q.status === "published"
  ).length;

  return (
    <AppShell profile={profile}>
      <PageHeader
        title="Instructor Dashboard"
        description="Manage your courses, upload materials, and review AI-generated quizzes."
        actions={
          <Link href="/instructor/courses/new">
            <Button variant="aurora">
              <Plus className="h-4 w-4" />
              Create Course
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <StatCard
          label="Total Courses"
          value={courseList.length}
          sublabel={`${publishedCourses} published`}
          icon={<BookOpen className="h-4 w-4 text-[#A78BFA]" />}
        />
        <StatCard
          label="Enrolled Students"
          value={totalEnrollments ?? 0}
          icon={<Users className="h-4 w-4 text-[#38BDF8]" />}
        />
        <StatCard
          label="Course Materials"
          value={totalDocuments ?? 0}
          icon={<FileText className="h-4 w-4 text-[#EC4899]" />}
        />
        <StatCard
          label="Published Quizzes"
          value={publishedQuizzes}
          icon={<BookOpen className="h-4 w-4 text-[#34D399]" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#343143] pb-4">
          <CardTitle>Your Courses</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {courseList.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="No courses created yet"
              description="Create your first course to upload materials and generate quizzes."
              action={
                <Link href="/instructor/courses/new">
                  <Button size="sm">Create your first course</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[#343143]">
              {courseList.map((course) => (
                <div
                  key={course.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#191925]/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <Link
                        href={`/instructor/courses/${course.id}`}
                        className="font-heading text-sm font-semibold text-[#FAF9FF] hover:text-[#A78BFA] truncate transition-colors"
                      >
                        {course.title}
                      </Link>
                      <Badge
                        variant={
                          course.status === "published"
                            ? "success"
                            : course.status === "archived"
                            ? "warning"
                            : "default"
                        }
                      >
                        {course.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs font-mono text-[#C0BDCC] line-clamp-1">
                      {course.category} · Updated {formatDate(course.updated_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link href={`/instructor/courses/${course.id}/documents`}>
                      <Button variant="outline" size="sm">
                        Documents
                      </Button>
                    </Link>
                    <Link href={`/instructor/courses/${course.id}`}>
                      <Button variant="secondary" size="sm">
                        Manage
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
