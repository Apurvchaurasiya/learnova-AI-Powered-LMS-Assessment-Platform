"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EnrollButtonProps {
  courseId: string;
  isEnrolled: boolean;
}

export function EnrollButton({ courseId, isEnrolled }: EnrollButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isEnrolled) {
    return (
      <Link href={`/student/courses/${courseId}`} className="block">
        <Button variant="secondary" size="sm" className="w-full">
          Continue Learning
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </Link>
    );
  }

  async function handleEnroll() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/courses/${courseId}/enroll`, {
      method: "POST",
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok) {
      setError(json.error ?? "Enrollment failed.");
      return;
    }

    router.push(`/student/courses/${courseId}`);
    router.refresh();
  }

  return (
    <div className="space-y-1.5">
      <Button
        size="sm"
        variant="aurora"
        className="w-full"
        disabled={loading}
        onClick={handleEnroll}
      >
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Enrolling...
          </>
        ) : (
          "Enroll in Course"
        )}
      </Button>
      {error && <p className="text-xs text-[#FB7185]">{error}</p>}
    </div>
  );
}
