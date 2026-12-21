"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DocumentDownloadButton({
  courseId,
  documentId,
}: {
  courseId: string;
  documentId: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    const res = await fetch(
      `/api/courses/${courseId}/documents/${documentId}`
    );
    const json = await res.json().catch(() => ({}));
    setLoading(false);

    if (res.ok && json.url) {
      window.open(json.url, "_blank", "noopener,noreferrer");
    }
  }

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={loading}
      onClick={handleDownload}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Download className="h-3.5 w-3.5" />
      )}
      Download
    </Button>
  );
}

export function StartQuizButton({ quizId }: { quizId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/quizzes/${quizId}/attempts`, {
      method: "POST",
    });
    const json = await res.json().catch(() => ({}));
    setLoading(false);

    if (!res.ok || !json.attempt?.id) {
      setError(json.error ?? "Unable to start quiz.");
      return;
    }

    router.push(`/student/quizzes/${quizId}/attempt/${json.attempt.id}`);
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button size="sm" variant="aurora" disabled={loading} onClick={handleStart}>
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Starting...
          </>
        ) : (
          <>
            <Play className="h-3.5 w-3.5" />
            Start Quiz
          </>
        )}
      </Button>
      {error && <p className="text-xs text-[#FB7185]">{error}</p>}
    </div>
  );
}
