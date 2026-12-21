"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import type { Quiz, QuizStatus } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorState } from "@/components/ui/states";
import { Textarea } from "@/components/ui/textarea";
import { Toast } from "@/components/ui/toast";

interface QuizPublisherProps {
  courseId: string;
  quiz: Quiz;
  approvedCount: number;
  totalCount: number;
}

export function QuizPublisher({
  courseId,
  quiz: initialQuiz,
  approvedCount,
  totalCount,
}: QuizPublisherProps) {
  const router = useRouter();
  const [quiz, setQuiz] = useState(initialQuiz);
  const [title, setTitle] = useState(initialQuiz.title);
  const [description, setDescription] = useState(initialQuiz.description ?? "");
  const [durationMinutes, setDurationMinutes] = useState(
    initialQuiz.duration_minutes
  );
  const [passingScore, setPassingScore] = useState(initialQuiz.passing_score);
  const [shuffleQuestions, setShuffleQuestions] = useState(
    initialQuiz.shuffle_questions
  );
  const [shuffleOptions, setShuffleOptions] = useState(
    initialQuiz.shuffle_options
  );
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    const res = await fetch(`/api/quizzes/${quiz.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description: description || null,
        durationMinutes: Number(durationMinutes),
        passingScore: Number(passingScore),
        shuffleQuestions,
        shuffleOptions,
      }),
    });

    const json = await res.json().catch(() => ({}));
    setSaving(false);

    if (!res.ok) {
      setError(json.error ?? "Failed to update quiz settings.");
      return;
    }

    setQuiz(json.quiz);
    setNotice("Quiz settings saved.");
    router.refresh();
  }

  async function handleStatus(status: QuizStatus) {
    setPublishing(true);
    setError(null);
    setNotice(null);

    const res = await fetch(`/api/quizzes/${quiz.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });

    const json = await res.json().catch(() => ({}));
    setPublishing(false);

    if (!res.ok) {
      setError(json.error ?? "Failed to update quiz status.");
      return;
    }

    setQuiz(json.quiz);
    setNotice(`Quiz is now ${status}.`);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Assessment Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            {error && <ErrorState message={error} />}
            {notice && <Toast message={notice} variant="success" />}

            <div className="space-y-1.5">
              <Label htmlFor="q-title">Quiz title</Label>
              <Input
                id="q-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="q-desc">Instructions / Description</Label>
              <Textarea
                id="q-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional instructions shown before students begin..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="q-dur">Duration (minutes)</Label>
                <Input
                  id="q-dur"
                  type="number"
                  min={1}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="q-pass">Passing score (%)</Label>
                <Input
                  id="q-pass"
                  type="number"
                  min={0}
                  max={100}
                  value={passingScore}
                  onChange={(e) => setPassingScore(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex items-center gap-2.5 text-sm text-[#FAF9FF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="h-4 w-4 rounded border-[#343143] bg-[#191925] accent-[#A78BFA]"
                />
                <span>Randomize question order per attempt</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm text-[#FAF9FF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="h-4 w-4 rounded border-[#343143] bg-[#191925] accent-[#A78BFA]"
                />
                <span>Randomize answer option order per attempt</span>
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="h-fit">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Publication Status</CardTitle>
            <Badge
              variant={
                quiz.status === "published"
                  ? "success"
                  : quiz.status === "archived"
                  ? "warning"
                  : "default"
              }
            >
              {quiz.status}
            </Badge>
          </div>
          <CardDescription>
            At least one approved question is required before publishing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-[#343143] bg-[#191925] p-3.5 text-sm space-y-1.5 font-mono">
            <div className="flex justify-between">
              <span className="text-[#C0BDCC]">Approved</span>
              <span className="font-semibold text-[#34D399]">
                {approvedCount}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#C0BDCC]">Total questions</span>
              <span className="font-medium text-[#FAF9FF]">{totalCount}</span>
            </div>
          </div>

          <Link
            href={`/instructor/courses/${courseId}/quizzes/${quiz.id}/review`}
            className="block"
          >
            <Button variant="outline" className="w-full">
              Review Questions ({totalCount})
            </Button>
          </Link>

          {quiz.status !== "published" && (
            <Button
              variant="aurora"
              className="w-full"
              disabled={publishing || approvedCount < 1}
              onClick={() => handleStatus("published")}
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Publish Quiz
            </Button>
          )}

          {quiz.status === "published" && (
            <Button
              variant="outline"
              className="w-full"
              disabled={publishing}
              onClick={() => handleStatus("draft")}
            >
              Unpublish to Draft
            </Button>
          )}

          {quiz.status !== "archived" && (
            <Button
              variant="secondary"
              className="w-full"
              disabled={publishing}
              onClick={() => handleStatus("archived")}
            >
              Archive Quiz
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
