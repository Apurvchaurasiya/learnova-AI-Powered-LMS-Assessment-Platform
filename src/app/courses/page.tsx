import Link from "next/link";
import { BookOpen, Compass } from "lucide-react";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/layout/app-shell";
import { EnrollButton } from "@/components/student/enroll-button";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CourseCard } from "@/components/ui/domain-cards";
import { PageHeader } from "@/components/ui/page-header";
import { SearchInput } from "@/components/ui/search-input";
import { EmptyState } from "@/components/ui/states";

type Props = { searchParams: Promise<{ q?: string }> };

export default async function CourseDiscoveryPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const profile = await getCurrentProfile();
  const supabase = await createClient();

  let query = supabase
    .from("courses")
    .select(
      `
      *,
      instructor:profiles!courses_instructor_id_fkey(id, full_name, bio)
    `
    )
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (q && q.trim()) {
    const term = `%${q.trim()}%`;
    query = query.or(
      `title.ilike.${term},description.ilike.${term},category.ilike.${term}`
    );
  }

  const { data: courses } = await query;

  let enrolledIds = new Set<string>();
  if (profile?.role === "student") {
    const { data: enrollments } = await supabase
      .from("enrollments")
      .select("course_id")
      .eq("student_id", profile.id);
    enrolledIds = new Set((enrollments ?? []).map((e) => e.course_id));
  }

  const content = (
    <div className="space-y-6">
      <PageHeader
        title="Discover Courses"
        description="Explore published courses, review instructor details, and enroll to access materials and quizzes."
        actions={
          <form method="GET" className="flex items-center gap-2 w-full sm:w-80">
            <SearchInput
              name="q"
              defaultValue={q ?? ""}
              placeholder="Search courses or topics..."
            />
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>
        }
      />

      {!courses || courses.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={<Compass className="h-5 w-5" />}
              title="No published courses found"
              description={
                q
                  ? "Try clearing your search filter."
                  : "Instructors have not published any courses yet."
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const instructor = course.instructor as unknown as {
              full_name: string;
              bio: string | null;
            } | null;
            const isEnrolled = enrolledIds.has(course.id);

            return (
              <CourseCard
                key={course.id}
                category={course.category}
                title={course.title}
                description={course.description}
                instructorName={instructor?.full_name ?? "Instructor"}
                statusBadge={
                  isEnrolled ? <Badge variant="success">Enrolled</Badge> : null
                }
                footer={
                  profile?.role === "student" ? (
                    <EnrollButton
                      courseId={course.id}
                      isEnrolled={isEnrolled}
                    />
                  ) : !profile ? (
                    <Link href="/login" className="block">
                      <Button variant="outline" className="w-full" size="sm">
                        Sign in to Enroll
                      </Button>
                    </Link>
                  ) : (
                    <span className="block text-xs font-mono text-[#C0BDCC]">
                      Instructor catalog view
                    </span>
                  )
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );

  if (profile) {
    return <AppShell profile={profile}>{content}</AppShell>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#09090F] text-[#FAF9FF]">
      <header className="border-b border-[#343143] bg-[#09090F]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-heading text-base font-semibold text-[#FAF9FF]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg aurora-gradient text-[#09090F]">
              <BookOpen className="h-4 w-4" />
            </span>
            <span>Learnova</span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="aurora" size="sm">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {content}
      </main>
    </div>
  );
}
