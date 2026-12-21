"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Clock, Loader2 } from "lucide-react";
import { cn, formatDurationSeconds } from "@/lib/utils";
import type { SanitizedAttemptQuestion } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ErrorState } from "@/components/ui/states";

interface QuizRunnerProps {
  attemptId: string;
  quizTitle: string;
  expiresAt: string;
  questions: SanitizedAttemptQuestion[];
  initialAnswers: Record<string, number | null>;
}

export function QuizRunner({
  attemptId,
  quizTitle,
  expiresAt,
  questions,
  initialAnswers,
}: QuizRunnerProps) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] =
    useState<Record<string, number | null>>(initialAnswers);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000))
  );
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const autoSubmittedRef = useRef(false);

  const handleSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setConfirmOpen(false);
    setError(null);

    const res = await fetch(`/api/attempts/${attemptId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setSubmitting(false);
      setError(json.error ?? "Submission failed. Please try again.");
      return;
    }

    router.push(`/student/attempts/${attemptId}`);
    router.refresh();
  }, [attemptId, answers, router, submitting]);

  useEffect(() => {
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(remaining);

      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        clearInterval(interval);
        void handleSubmit();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, handleSubmit]);

  async function selectOption(questionId: string, optionIndex: number) {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));

    await fetch(`/api/attempts/${attemptId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionId,
        selectedOptionIndex: optionIndex,
      }),
    }).catch(() => null);
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter(
    (q) => typeof answers[q.question_id] === "number"
  ).length;
  const isUrgent = secondsLeft <= 60;

  return (
    <div className="space-y-6">
      {/* Focused Exam Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#343143] bg-[#13131D] px-5 py-4">
        <div className="min-w-0">
          <h1 className="font-heading text-lg font-semibold text-[#FAF9FF] truncate">
            {quizTitle}
          </h1>
          <div className="mt-1.5 flex items-center gap-3">
            <span className="text-xs font-mono text-[#C0BDCC]">
              {answeredCount} of {questions.length} answered
            </span>
            <ProgressBar
              value={answeredCount}
              max={questions.length}
              className="w-28"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-sm font-mono font-semibold",
              isUrgent
                ? "border-[#FB7185]/40 bg-[#FB7185]/10 text-[#FB7185]"
                : "border-[#343143] bg-[#191925] text-[#FAF9FF]"
            )}
          >
            <Clock className="h-4 w-4" />
            <span>{formatDurationSeconds(secondsLeft)}</span>
          </div>

          <Button
            onClick={() => setConfirmOpen(true)}
            disabled={submitting}
            size="sm"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting...
              </>
            ) : (
              "Submit Quiz"
            )}
          </Button>
        </div>
      </div>

      {error && <ErrorState message={error} />}

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Question Surface */}
        <Card className="lg:col-span-3">
          <CardHeader className="border-b border-[#343143] pb-4">
            <CardTitle className="text-xs font-mono uppercase tracking-wider text-[#C0BDCC]">
              Question {currentIndex + 1} of {questions.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-6">
            <p className="text-base sm:text-lg font-medium text-[#FAF9FF] leading-relaxed">
              {currentQuestion.question_text}
            </p>

            <div className="space-y-3">
              {currentQuestion.options.map((option, oIdx) => {
                const selected =
                  answers[currentQuestion.question_id] === oIdx;
                return (
                  <button
                    key={oIdx}
                    type="button"
                    onClick={() =>
                      selectOption(currentQuestion.question_id, oIdx)
                    }
                    className={cn(
                      "w-full flex items-start gap-3.5 rounded-lg border px-4 py-3.5 text-left text-sm transition-all cursor-pointer",
                      selected
                        ? "border-[#A78BFA] bg-[#A78BFA]/15 text-[#FAF9FF] font-medium shadow-[0_0_0_1px_rgba(167,139,250,0.3)]"
                        : "border-[#343143] bg-[#191925]/70 text-[#C0BDCC] hover:border-[#4A4660] hover:bg-[#222131] hover:text-[#FAF9FF]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-mono font-semibold",
                        selected
                          ? "border-transparent aurora-button text-white"
                          : "border-[#343143] bg-[#13131D] text-[#C0BDCC]"
                      )}
                    >
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    <span className="leading-relaxed">{option}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#343143]">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>

              {currentIndex < questions.length - 1 ? (
                <Button
                  size="sm"
                  onClick={() =>
                    setCurrentIndex((i) =>
                      Math.min(questions.length - 1, i + 1)
                    )
                  }
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => setConfirmOpen(true)}
                  disabled={submitting}
                >
                  Finish & Submit
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Navigator */}
        <Card className="h-fit">
          <CardHeader className="border-b border-[#343143] pb-3.5">
            <CardTitle className="text-sm">Question Navigator</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isAnswered = typeof answers[q.question_id] === "number";
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.question_id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={cn(
                      "h-9 rounded-lg border text-xs font-mono font-medium transition-colors cursor-pointer",
                      isCurrent
                        ? "border-transparent aurora-button text-white font-semibold"
                        : isAnswered
                        ? "border-[#A78BFA]/50 bg-[#A78BFA]/20 text-[#D0BFFF]"
                        : "border-[#343143] bg-[#191925] text-[#C0BDCC] hover:border-[#4A4660] hover:text-[#FAF9FF]"
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Submission Confirmation Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogTitle>Submit Quiz?</DialogTitle>
          <DialogDescription>
            You have answered {answeredCount} of {questions.length} questions.
            Once submitted, your answers will be graded on the server and
            cannot be changed.
          </DialogDescription>
          <div className="mt-6 flex items-center justify-end gap-2.5">
            <DialogClose asChild>
              <Button variant="outline" size="sm">
                Continue Quiz
              </Button>
            </DialogClose>
            <Button size="sm" onClick={handleSubmit} disabled={submitting}>
              {submitting ? "Submitting..." : "Confirm & Submit"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
