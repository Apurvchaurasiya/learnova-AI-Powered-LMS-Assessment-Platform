"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, LayoutGrid, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Course } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";

interface CourseSubnavProps {
  course: Course;
}

export function CourseSubnav({ course }: CourseSubnavProps) {
  const pathname = usePathname();
  const base = `/instructor/courses/${course.id}`;

  const tabs = [
    { href: base, label: "Overview & Quizzes", icon: LayoutGrid, exact: true },
    { href: `${base}/documents`, label: "Documents", icon: FileText, exact: false },
    { href: `${base}/generate`, label: "AI Question Workspace", icon: Sparkles, exact: false },
  ];

  return (
    <div className="mb-8 border-b border-[#343143] pb-4">
      <Breadcrumb
        className="mb-3"
        items={[
          { label: "Dashboard", href: "/instructor" },
          { label: course.title },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-[#FAF9FF]">
            {course.title}
          </h1>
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
        <span className="text-xs font-mono text-[#C0BDCC]">
          {course.category}
        </span>
      </div>

      <nav className="mt-4 flex flex-wrap gap-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = tab.exact
            ? pathname === tab.href
            : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm transition-colors",
                active
                  ? "border border-[#A78BFA]/50 bg-gradient-to-r from-[#8B5CF6]/20 via-[#D946EF]/10 to-transparent font-semibold text-[#FAF9FF]"
                  : "border border-transparent text-[#C0BDCC] hover:text-[#FAF9FF] hover:bg-[#222131]"
              )}
            >
              <Icon
                className={cn(
                  "h-3.5 w-3.5",
                  active ? "text-[#A78BFA]" : "text-[#C0BDCC]"
                )}
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
