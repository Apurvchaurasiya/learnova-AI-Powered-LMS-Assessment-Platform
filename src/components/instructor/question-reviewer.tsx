"use client";

import { useState } from "react";
import { Check, Edit3, Loader2, Plus, RefreshCw, Trash2, X } from "lucide-react";
import type {
  CourseDocument,
  Question,
  QuestionDifficulty,
  QuestionStatus,
  Quiz,
} from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Textarea } from "@/components/ui/textarea";

interface QuestionReviewerProps {
  courseId: string;
  quiz: Quiz;
  initialQuestions: Question[];
  documents: CourseDocument[];
}

export function QuestionReviewer({
  courseId,
  quiz,
  initialQuestions,
  documents,
}: QuestionReviewerProps) {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    questionText: string;
    options: [string, string, string, string];
    correctOptionIndex: number;
    explanation: string;
    difficulty: QuestionDifficulty;
    sourceEvidence: string;
  } | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [newQ, setNewQ] = useState({
    questionText: "",
    opt0: "",
    opt1: "",
    opt2: "",
    opt3: "",
    correctOptionIndex: 0,
    explanation: "",
    difficulty: "medium" as QuestionDifficulty,
    sourceEvidence: "Instructor-authored question",
  });
  const [adding, setAdding] = useState(false);

  const approvedCount = questions.filter((q) => q.status === "approved").length;
  const draftCount = questions.filter((q) => q.status === "draft").length;

  function startEdit(q: Question) {
    setEditingId(q.id);
    setEditDraft({
      questionText: q.question_text,
      options: [...q.options] as [string, string, string, string],
      correctOptionIndex: q.correct_option_index,
      explanation: q.explanation,
      difficulty: q.difficulty,
      sourceEvidence: q.source_evidence,
    });
  }

  async function saveEdit(questionId: string) {
    if (!editDraft) return;
    setBusyId(questionId);
    setError(null);

    const res = await fetch(`/api/questions/${questionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editDraft),
    });

    const json = await res.json().catch(() => ({}));
    setBusyId(null);

    if (!res.ok) {
      setError(json.error ?? "Failed to save question.");
      return;
    }

    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? json.question : q))
    );
    setEditingId(null);
    setEditDraft(null);
  }

  async function updateStatus(questionId: string, status: QuestionStatus) {
    setBusyId(questionId);
    setError(null);
    const res = await fetch(`/api/questions/${questionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = await res.json().catch(() => ({}));
    setBusyId(null);

    if (!res.ok) {
      setError(json.error ?? "Failed to update status.");
      return;
    }

    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? json.question : q))
    );
  }

  async function handleDelete(questionId: string) {
    setBusyId(questionId);
    const res = await fetch(`/api/questions/${questionId}`, {
      method: "DELETE",
    });
    setBusyId(null);
    if (res.ok) {
      setQuestions((prev) => prev.filter((q) => q.id !== questionId));
    }
  }

  async function handleRegenerate(q: Question) {
    const docId = q.document_id ?? documents[0]?.id;
    if (!docId) {
      setError("No extracted source document available to regenerate from.");
      return;
    }
    setBusyId(q.id);
    setError(null);

    const res = await fetch("/api/ai/generate-questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId,
        documentId: docId,
        quizId: quiz.id,
        count: 1,
        difficulty: q.difficulty,
      }),
    });

    const json = await res.json().catch(() => ({}));
    setBusyId(null);

    if (!res.ok || !json.questions?.[0]) {
      setError(json.error ?? "Failed to regenerate question.");
      return;
    }

    await fetch(`/api/questions/${q.id}`, { method: "DELETE" });
    setQuestions((prev) =>
      prev.map((item) => (item.id === q.id ? json.questions[0] : item))
    );
  }

  async function handleAddManual(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    setError(null);

    const res = await fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId,
        quizId: quiz.id,
        questionText: newQ.questionText,
        options: [newQ.opt0, newQ.opt1, newQ.opt2, newQ.opt3],
        correctOptionIndex: Number(newQ.correctOptionIndex),
        explanation: newQ.explanation,
        difficulty: newQ.difficulty,
        sourceEvidence: newQ.sourceEvidence,
        status: "approved",
      }),
    });

    const json = await res.json().catch(() => ({}));
    setAdding(false);

    if (!res.ok) {
      setError(json.error ?? "Failed to create question.");
      return;
    }

    setQuestions((prev) => [...prev, json.question]);
    setShowAdd(false);
    setNewQ({
      questionText: "",
      opt0: "",
      opt1: "",
      opt2: "",
      opt3: "",
      correctOptionIndex: 0,
      explanation: "",
      difficulty: "medium",
      sourceEvidence: "Instructor-authored question",
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#343143] bg-[#13131D] px-5 py-3.5">
        <div className="flex items-center gap-5 text-sm font-mono">
          <span>
            <strong className="text-[#34D399]">{approvedCount}</strong>{" "}
            <span className="text-[#C0BDCC]">approved</span>
          </span>
          <span>
            <strong className="text-[#FBBF24]">{draftCount}</strong>{" "}
            <span className="text-[#C0BDCC]">pending draft</span>
          </span>
          <span>
            <strong className="text-[#FAF9FF]">{questions.length}</strong>{" "}
            <span className="text-[#C0BDCC]">total</span>
          </span>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowAdd((v) => !v)}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Manual Question
        </Button>
      </div>

      {error && <ErrorState message={error} />}

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle>Add Manual Question</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddManual} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Question</Label>
                <Textarea
                  value={newQ.questionText}
                  onChange={(e) =>
                    setNewQ({ ...newQ, questionText: e.target.value })
                  }
                  required
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="space-y-1">
                    <Label>Option {String.fromCharCode(65 + idx)}</Label>
                    <Input
                      value={newQ[`opt${idx}` as "opt0" | "opt1" | "opt2" | "opt3"]}
                      onChange={(e) =>
                        setNewQ({ ...newQ, [`opt${idx}`]: e.target.value })
                      }
                      required
                    />
                  </div>
                ))}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Correct Answer</Label>
                  <Select
                    value={newQ.correctOptionIndex}
                    onChange={(e) =>
                      setNewQ({
                        ...newQ,
                        correctOptionIndex: Number(e.target.value),
                      })
                    }
                  >
                    <option value={0}>Option A</option>
                    <option value={1}>Option B</option>
                    <option value={2}>Option C</option>
                    <option value={3}>Option D</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Difficulty</Label>
                  <Select
                    value={newQ.difficulty}
                    onChange={(e) =>
                      setNewQ({
                        ...newQ,
                        difficulty: e.target.value as QuestionDifficulty,
                      })
                    }
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Explanation</Label>
                <Textarea
                  value={newQ.explanation}
                  onChange={(e) =>
                    setNewQ({ ...newQ, explanation: e.target.value })
                  }
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdd(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={adding}>
                  {adding ? "Saving..." : "Save Question"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {questions.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              title="No questions in this quiz yet"
              description="Use the AI Question Workspace or add a manual question."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {questions.map((q, index) => {
            const isEditing = editingId === q.id && editDraft !== null;
            const isBusy = busyId === q.id;

            return (
              <Card key={q.id}>
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-[#C0BDCC]">
                        Question {index + 1}
                        {q.page_number ? ` · Page ${q.page_number}` : ""}
                      </span>
                      <Badge
                        variant={
                          q.status === "approved"
                            ? "success"
                            : q.status === "rejected"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {q.status}
                      </Badge>
                      <Badge variant="default">{q.difficulty}</Badge>
                      {q.ai_generated && <Badge variant="indigo">AI</Badge>}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {q.status !== "approved" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => updateStatus(q.id, "approved")}
                          className="text-[#34D399] border-[#34D399]/30 hover:bg-[#34D399]/10"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                      )}
                      {q.status === "approved" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => updateStatus(q.id, "draft")}
                        >
                          Unapprove
                        </Button>
                      )}
                      <IconButton
                        disabled={isBusy}
                        onClick={() =>
                          isEditing ? setEditingId(null) : startEdit(q)
                        }
                        title={isEditing ? "Cancel edit" : "Edit question"}
                      >
                        {isEditing ? (
                          <X className="h-3.5 w-3.5" />
                        ) : (
                          <Edit3 className="h-3.5 w-3.5" />
                        )}
                      </IconButton>
                      <IconButton
                        disabled={isBusy}
                        onClick={() => handleRegenerate(q)}
                        title="Regenerate with AI"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#A78BFA]" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                      </IconButton>
                      <IconButton
                        disabled={isBusy}
                        onClick={() => handleDelete(q.id)}
                        title="Delete question"
                        className="text-[#FB7185] hover:text-[#FB7185] hover:bg-[#FB7185]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  </div>

                  {isEditing && editDraft ? (
                    <div className="space-y-4 pt-3 border-t border-[#343143]">
                      <div className="space-y-1.5">
                        <Label>Question Text</Label>
                        <Textarea
                          value={editDraft.questionText}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              questionText: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {editDraft.options.map((opt, oIdx) => (
                          <div key={oIdx} className="space-y-1">
                            <Label>Option {String.fromCharCode(65 + oIdx)}</Label>
                            <Input
                              value={opt}
                              onChange={(e) => {
                                const next = [...editDraft.options] as [
                                  string,
                                  string,
                                  string,
                                  string,
                                ];
                                next[oIdx] = e.target.value;
                                setEditDraft({ ...editDraft, options: next });
                              }}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label>Correct Option</Label>
                          <Select
                            value={editDraft.correctOptionIndex}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                correctOptionIndex: Number(e.target.value),
                              })
                            }
                          >
                            <option value={0}>Option A</option>
                            <option value={1}>Option B</option>
                            <option value={2}>Option C</option>
                            <option value={3}>Option D</option>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Difficulty</Label>
                          <Select
                            value={editDraft.difficulty}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                difficulty: e.target.value as QuestionDifficulty,
                              })
                            }
                          >
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Explanation</Label>
                        <Textarea
                          value={editDraft.explanation}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              explanation: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          disabled={isBusy}
                          onClick={() => saveEdit(q.id)}
                        >
                          Save Changes
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm font-medium text-[#FAF9FF] leading-relaxed">
                        {q.question_text}
                      </p>

                      <div className="grid gap-2 sm:grid-cols-2 text-xs">
                        {q.options.map((opt, oIdx) => (
                          <div
                            key={oIdx}
                            className={`rounded-lg border px-3 py-2 ${
                              oIdx === q.correct_option_index
                                ? "border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399] font-medium"
                                : "border-[#343143] bg-[#191925] text-[#C0BDCC]"
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </div>
                        ))}
                      </div>

                      <div className="text-xs text-[#C0BDCC] space-y-2">
                        <p>
                          <span className="font-medium text-[#FAF9FF]">
                            Explanation:{" "}
                          </span>
                          {q.explanation}
                        </p>
                        <div className="rounded-lg border border-[#343143] bg-[#191925]/70 px-3.5 py-2.5">
                          <span className="font-medium text-[#FAF9FF]">
                            Source evidence:{" "}
                          </span>
                          &ldquo;{q.source_evidence}&rdquo;
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
