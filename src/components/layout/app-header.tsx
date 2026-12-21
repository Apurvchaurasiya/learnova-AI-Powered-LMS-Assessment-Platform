"use client";

import { useRouter } from "next/navigation";
import { LogOut, Menu } from "lucide-react";
import type { Profile } from "@/types/database";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme/theme-toggle";

interface AppHeaderProps {
  profile: Profile;
  onOpenMobile: () => void;
}

export function AppHeader({ profile, onOpenMobile }: AppHeaderProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#343143] bg-[#09090F]/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation"
          className="lg:hidden rounded-lg border border-[#3E3A52] bg-[#191925] p-2 text-[#FAF9FF] hover:bg-[#222131] cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>
        <span className="text-xs font-mono uppercase tracking-widest text-[#C0BDCC]">
          Learnova · <span className="text-[#A78BFA]">{profile.role}</span>
        </span>
      </div>

      <div className="flex items-center gap-3">
        <ThemeToggle />
        <div className="hidden sm:flex items-center gap-2.5">
          <Avatar name={profile.full_name} />
          <div className="flex flex-col">
            <span className="text-xs font-medium text-[#FAF9FF]">
              {profile.full_name}
            </span>
            <span className="text-[11px] text-[#C0BDCC]">{profile.email}</span>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </Button>
      </div>
    </header>
  );
}
