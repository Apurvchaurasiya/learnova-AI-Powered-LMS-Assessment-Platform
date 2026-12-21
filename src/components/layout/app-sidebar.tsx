"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Compass,
  LayoutDashboard,
  Plus,
  TrendingUp,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";

interface AppSidebarProps {
  profile: Profile;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({
  profile,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const pathname = usePathname();
  const isInstructor = profile.role === "instructor";

  const navItems = isInstructor
    ? [
        { href: "/instructor", label: "Dashboard", icon: LayoutDashboard, exact: true },
        { href: "/instructor/courses/new", label: "New Course", icon: Plus, exact: true },
        { href: "/courses", label: "Catalog View", icon: Compass, exact: false },
      ]
    : [
        { href: "/student", label: "Dashboard", icon: LayoutDashboard, exact: true },
        { href: "/courses", label: "Discover Courses", icon: Compass, exact: false },
        { href: "/student/progress", label: "Progress", icon: TrendingUp, exact: false },
      ];

  const homeHref = isInstructor ? "/instructor" : "/student";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#11111A] border-r border-[#343143]">
      <div>
        <div className="flex h-16 items-center justify-between px-5 border-b border-[#343143]">
          <Link
            href={homeHref}
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 font-heading text-base font-semibold tracking-tight text-[#FAF9FF]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg aurora-gradient text-white shadow-sm">
              <BookOpen className="h-4 w-4" />
            </span>
            <span>Learnova</span>
          </Link>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden rounded-md p-1.5 text-[#C0BDCC] hover:bg-[#222131] hover:text-[#FAF9FF] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 py-5">
          <div className="px-3 mb-2.5 text-[11px] font-mono font-medium uppercase tracking-wider text-[#C0BDCC]">
            {isInstructor ? "Instructor Studio" : "Student Workspace"}
          </div>
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.exact
                ? pathname === item.href
                : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onCloseMobile}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-all",
                    active
                      ? "bg-gradient-to-r from-[#8B5CF6]/25 via-[#D946EF]/15 to-transparent border border-[#A78BFA]/50 font-semibold text-[#FAF9FF]"
                      : "border border-transparent text-[#C0BDCC] hover:bg-[#222131] hover:text-[#FAF9FF]"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      active ? "text-[#A78BFA]" : "text-[#C0BDCC]"
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-[#343143] p-4">
        <div className="rounded-lg border border-[#343143] bg-[#191925] px-3.5 py-2.5">
          <div className="text-xs font-medium text-[#FAF9FF] truncate">
            {profile.full_name}
          </div>
          <div className="mt-0.5 text-[11px] font-mono uppercase tracking-wider text-[#A78BFA]">
            {profile.role}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
