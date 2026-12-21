"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Plus } from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { Course, CourseStatus, Quiz } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QuizCard } from "@/components/ui/domain-cards";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorState } from "@/components/ui/states";
import { Textarea } from "@/components/ui/textarea";
import { Toast } from "@/components/ui/toast";

interface CourseWorkspaceProps {
  course: Course;
  initialQuizzes: Quiz[];
  enrollments: Array<{
    id: string;
    enrolled_at: string;
    status: string;
    student: { id: string; full_name: string; email: string } | null;
  }>;
  attempts: Array<{
    id: string;
    status: string;
    score: number | null;
    max_score: number;
    percentage: number | null;
    passed: boolean | null;
    submitted_at: string | null;
    quizzes: { title: string } | null;
    student: { full_name: string; email: string } | null;
  }>;
}

export function CourseWorkspace({
  course,
  initialQuizzes,
  enrollments,
  attempts,
}: CourseWorkspaceProps) {
  const router = useRouter();
  const [title, setTitle] = useState(course.title);
  const [category, setCategory] = useState(course.category);
  const [description, setDescription] = useState(course.description);
  const [savingCourse, setSavingCourse] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [quizzes, setQuizzes] = useState<Quiz[]>(initialQuizzes);
  const [showNewQuiz, setShowNewQuiz] = useState(false);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDuration, setQuizDuration] = useState(15);
  const [quizPassing, setQuizPassing] = useState(70);
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  async function handleSaveCourse(e: React.FormEvent) {
    e.preventDefault();
    setSavingCourse(true);
    setError(null);
    setFeedback(null);

    const res = await fetch(`/api/courses/${course.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, category, description }),
    });
    const json = await res.json().catch(() => ({}));
    setSavingCourse(false);

    if (!res.ok) {
      setError(json.error ?? "Failed to update course.");
      return;
    }

    setFeedback("Course details updated.");
    router.refresh();
  }

  async function handleStatusChange(nextStatus: CourseStatus) {
    setStatusLoading(true);
    setError(null);
    setFeedback(null);

    const res = await fetch(`/api/courses/${course.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const json = await res.json().catch(() => ({}));
    setStatusLoading(false);

    if (!res.ok) {
      setError(json.error ?? "Failed to change course status.");
      return;
    }

    setFeedback(`Course status set to ${nextStatus}.`);
    router.refresh();
  }

  async function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    setCreatingQuiz(true);
    setError(null);

    const res = await fetch(`/api/courses/${course.id}/quizzes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: course.id,
        title: quizTitle,
        durationMinutes: Number(quizDuration),
        passingScore: Number(quizPassing),
        shuffleQuestions: true,
        shuffleOptions: true,
      }),
    });

    const json = await res.json().catch(() => ({}));
    setCreatingQuiz(false);

    if (!res.ok) {
      setError(json.error ?? "Failed to create quiz.");
      return;
    }

    setQuizzes((prev) => [json.quiz, ...prev]);
    setQuizTitle("");
    setShowNewQuiz(false);
    router.refresh();
  }

  return (
    <div className="space-y-8">
      {error && <ErrorState message={error} />}
      {feedback && <Toast message={feedback} variant="success" />}

      {/* Course Settings & Publishing */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Course Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveCourse} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="course-title">Title</Label>
                  <Input
                    id="course-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="course-category">Category</Label>
                  <Input
                    id="course-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="course-desc">Description</Label>
                <Textarea
                  id="course-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={savingCourse}>
                  {savingCourse ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Course Visibility</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-[#C0BDCC] leading-relaxed">
              Published courses appear in the Student Course Discovery catalog
              and allow student enrollment.
            </p>
            <div className="flex flex-col gap-2">
              {course.status !== "published" && (
                <Button
                  variant="aurora"
                  onClick={() => handleStatusChange("published")}
                  disabled={statusLoading}
                >
                  {statusLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Publish Course
                </Button>
              )}
              {course.status === "published" && (
                <Button
                  variant="outline"
                  onClick={() => handleStatusChange("draft")}
                  disabled={statusLoading}
                >
                  Revert to Draft
                </Button>
              )}
              {course.status !== "archived" && (
                <Button
                  variant="secondary"
                  onClick={() => handleStatusChange("archived")}
                  disabled={statusLoading}
                >
                  Archive Course
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quizzes Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-[#343143] pb-4">
          <CardTitle>Quizzes ({quizzes.length})</CardTitle>
          <div className="flex items-center gap-2">
            <Link href={`/instructor/courses/${course.id}/generate`}>
              <Button variant="outline" size="sm">
                Generate AI Questions
              </Button>
            </Link>
            <Button size="sm" onClick={() => setShowNewQuiz((v) => !v)}>
              <Plus className="h-3.5 w-3.5" />
              New Quiz
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {showNewQuiz && (
            <form
              onSubmit={handleCreateQuiz}
              className="border-b border-[#343143] bg-[#191925]/60 p-5 space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-1">
                  <Label htmlFor="quiz-title">Quiz title</Label>
                  <Input
                    id="quiz-title"
                    placeholder="Module 1 Assessment"
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="quiz-duration">Duration (minutes)</Label>
                  <Input
                    id="quiz-duration"
                    type="number"
                    min={1}
                    max={240}
                    value={quizDuration}
                    onChange={(e) => setQuizDuration(Number(e.target.value))}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="quiz-passing">Passing score (%)</Label>
                  <Input
                    id="quiz-passing"
                    type="number"
                    min={0}
                    max={100}
                    value={quizPassing}
                    onChange={(e) => setQuizPassing(Number(e.target.value))}
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowNewQuiz(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={creatingQuiz}>
                  {creatingQuiz ? "Creating..." : "Create Quiz"}
                </Button>
              </div>
            </form>
          )}

          {quizzes.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#C0BDCC]">
              No quizzes yet. Create a quiz and generate questions from your
              course documents.
            </div>
          ) : (
            <div className="divide-y divide-[#343143]">
              {quizzes.map((quiz) => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  actions={
                    <>
                      <Link
                        href={`/instructor/courses/${course.id}/quizzes/${quiz.id}/review`}
                      >
                        <Button variant="outline" size="sm">
                          Review Questions
                        </Button>
                      </Link>
                      <Link
                        href={`/instructor/courses/${course.id}/quizzes/${quiz.id}`}
                      >
                        <Button variant="secondary" size="sm">
                          Configure & Publish
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </>
                  }
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enrollments & Student Attempts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-[#343143] pb-4">
            <CardTitle>Enrolled Students ({enrollments.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {enrollments.length === 0 ? (
              <p className="p-6 text-sm text-[#C0BDCC]">
                No students enrolled yet.
              </p>
            ) : (
              <div className="divide-y divide-[#343143]">
                {enrollments.map((enr) => (
                  <div
                    key={enr.id}
                    className="flex items-center justify-between px-5 py-3.5 text-sm hover:bg-[#191925]/40"
                  >
                    <div>
                      <div className="font-medium text-[#FAF9FF]">
                        {enr.student?.full_name ?? "Student"}
                      </div>
                      <div className="text-xs text-[#C0BDCC]">
                        {enr.student?.email}
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[#C0BDCC]">
                      {formatDate(enr.enrolled_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-[#343143] pb-4">
            <CardTitle>Recent Quiz Attempts</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {attempts.length === 0 ? (
              <p className="p-6 text-sm text-[#C0BDCC]">
                No quiz attempts recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-[#343143]">
                {attempts.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center justify-between px-5 py-3.5 text-sm hover:bg-[#191925]/40"
                  >
                    <div>
                      <div className="font-medium text-[#FAF9FF]">
                        {att.student?.full_name ?? "Student"} —{" "}
                        {att.quizzes?.title}
                      </div>
                      <div className="text-xs font-mono text-[#C0BDCC]">
                        {att.submitted_at
                          ? formatDateTime(att.submitted_at)
                          : "In progress"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {att.status === "in_progress" ? (
                        <Badge variant="warning">In progress</Badge>
                      ) : (
                        <Badge variant={att.passed ? "success" : "danger"}>
                          {att.score}/{att.max_score} ({att.percentage}%)
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
