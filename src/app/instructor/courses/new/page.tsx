import { requireProfile } from "@/lib/auth";
import { AppShell } from "@/components/layout/app-shell";
import { CourseCreateForm } from "@/components/instructor/course-create-form";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { PageHeader } from "@/components/ui/page-header";

export default async function NewCoursePage() {
  const profile = await requireProfile("instructor");

  return (
    <AppShell profile={profile}>
      <div className="max-w-2xl">
        <Breadcrumb
          className="mb-4"
          items={[
            { label: "Dashboard", href: "/instructor" },
            { label: "New Course" },
          ]}
        />
        <PageHeader
          title="Create a New Course"
          description="Set up your course details. You can upload materials and publish when ready."
        />
        <CourseCreateForm />
      </div>
    </AppShell>
  );
}
