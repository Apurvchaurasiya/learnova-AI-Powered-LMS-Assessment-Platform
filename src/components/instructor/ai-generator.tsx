"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  CourseDocument,
  Question,
  QuestionDifficulty,
  Quiz,
  RagEvaluationMetrics,
  RetrievedPassage,
} from "@/types/database";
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
import { Select } from "@/components/ui/select";
import { EmptyState, ErrorState } from "@/components/ui/states";

interface AiGeneratorProps {
  courseId: string;
  documents: CourseDocument[];
  quizzes: Quiz[];
  initialDocId?: string;
  initialQuizId?: string;
}

export function AiGenerator({
  courseId,
  documents,
  quizzes: initialQuizzes,
  initialDocId,
  initialQuizId,
}: AiGeneratorProps) {
  const [quizzes, setQuizzes] = useState<Quiz[]>(initialQuizzes);
  const [documentId, setDocumentId] = useState(
    initialDocId || documents[0]?.id || ""
  );
  const [quizId, setQuizId] = useState(
    initialQuizId || initialQuizzes[0]?.id || ""
  );
  const [newQuizTitle, setNewQuizTitle] = useState("");
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>("medium");
  const [topicFocus, setTopicFocus] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<Question[]>([]);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [metrics, setMetrics] = useState<RagEvaluationMetrics | null>(null);
  const [passages, setPassages] = useState<RetrievedPassage[]>([]);

  const selectedDoc = documents.find((d) => d.id === documentId);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setGenerating(true);

    let targetQuizId = quizId;

    if (!targetQuizId && newQuizTitle.trim()) {
      const quizRes = await fetch(`/api/courses/${courseId}/quizzes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          title: newQuizTitle.trim(),
          durationMinutes: 15,
          passingScore: 70,
          shuffleQuestions: true,
          shuffleOptions: true,
        }),
      });
      const quizJson = await quizRes.json().catch(() => ({}));
      if (!quizRes.ok) {
        setGenerating(false);
        setError(quizJson.error ?? "Failed to create target quiz.");
        return;
      }
      targetQuizId = quizJson.quiz.id;
      setQuizzes((prev) => [quizJson.quiz, ...prev]);
      setQuizId(targetQuizId);
      setNewQuizTitle("");
    }

    if (!targetQuizId) {
      setGenerating(false);
      setError("Please select an existing quiz or enter a new quiz title.");
      return;
    }

    const res = await fetch("/api/ai/generate-questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId,
        documentId,
        quizId: targetQuizId,
        count: Number(count),
        difficulty,
        topicFocus: topicFocus.trim() || undefined,
      }),
    });

    const json = await res.json().catch(() => ({}));
    setGenerating(false);

    if (!res.ok) {
      setError(json.error ?? "AI generation failed.");
      setPassages(json.retrievedPassages ?? []);
      setMetrics(json.metrics ?? null);
      return;
    }

    setGenerated(json.questions ?? []);
    setRejectedCount(json.rejectedCount ?? 0);
    setMetrics(json.metrics ?? null);
    setPassages(json.retrievedPassages ?? []);
  }

  if (documents.length === 0) {
    return (
      <Card>
        <CardContent className="p-0">
          <EmptyState
            icon={<FileText className="h-5 w-5" />}
            title="No extracted documents available"
            description="Upload and extract a PDF, DOC, or DOCX document first before generating questions."
            action={
              <Link href={`/instructor/courses/${courseId}/documents`}>
                <Button size="sm">Go to Documents</Button>
              </Link>
            }
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      {/* LEFT PANEL: Source Documents, Config & Retrieved Passages */}
      <div className="lg:col-span-5 space-y-6">
        <Card className="overflow-hidden">
          <div className="h-[2px] w-full aurora-gradient" />
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#A78BFA]" />
              Generation Controls
            </CardTitle>
            <CardDescription>
              Hybrid pgvector + keyword retrieval feeds Gemini Flash with
              verified passages.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="space-y-4">
              {error && <ErrorState message={error} />}

              <div className="space-y-1.5">
                <Label htmlFor="doc-select">Source document</Label>
                <Select
                  id="doc-select"
                  value={documentId}
                  onChange={(e) => setDocumentId(e.target.value)}
                >
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.file_name} ({doc.chunk_count} chunks ·{" "}
                      {doc.indexing_status ?? "pending"})
                    </option>
                  ))}
                </Select>
                {selectedDoc && (
                  <div className="flex items-center gap-2 pt-1 text-[11px] font-mono text-[#C0BDCC]">
                    <span>Status: {selectedDoc.status}</span>
                    <span>·</span>
                    <span>RAG: {selectedDoc.indexing_status ?? "pending"}</span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="quiz-select">Target quiz</Label>
                <Select
                  id="quiz-select"
                  value={quizId}
                  onChange={(e) => setQuizId(e.target.value)}
                >
                  <option value="">+ Create new quiz...</option>
                  {quizzes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title} ({q.status})
                    </option>
                  ))}
                </Select>
              </div>

              {!quizId && (
                <div className="space-y-1.5">
                  <Label htmlFor="new-quiz-title">New quiz title</Label>
                  <Input
                    id="new-quiz-title"
                    placeholder="e.g., Week 2 Reading Check"
                    value={newQuizTitle}
                    onChange={(e) => setNewQuizTitle(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="q-count">Questions (1–15)</Label>
                  <Input
                    id="q-count"
                    type="number"
                    min={1}
                    max={15}
                    value={count}
                    onChange={(e) => setCount(Number(e.target.value))}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="q-difficulty">Difficulty</Label>
                  <Select
                    id="q-difficulty"
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as QuestionDifficulty)
                    }
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="topic-focus">Topic focus (optional)</Label>
                <Input
                  id="topic-focus"
                  placeholder="e.g., Raft leader election"
                  value={topicFocus}
                  onChange={(e) => setTopicFocus(e.target.value)}
                />
              </div>

              <div className="pt-2 space-y-3">
                <Button
                  type="submit"
                  variant="aurora"
                  className="w-full"
                  disabled={generating}
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Retrieving & Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Generate Draft Questions
                    </>
                  )}
                </Button>
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#C0BDCC]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#A78BFA]" />
                  <span>Prompt-injection isolation & evidence grounding</span>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Retrieved Source Passages */}
        <Card>
          <CardHeader className="border-b border-[#343143] pb-3.5">
            <CardTitle className="text-sm">
              Retrieved Source Passages ({passages.length})
            </CardTitle>
            <CardDescription className="text-xs">
              Passages retrieved from pgvector & keyword search for this run.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 max-h-[460px] overflow-y-auto">
            {passages.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#C0BDCC]">
                Run generation to inspect the retrieved source passages and
                similarity scores.
              </div>
            ) : (
              <div className="divide-y divide-[#343143]">
                {passages.map((p) => (
                  <div key={p.id} className="p-4 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between font-mono text-[#C0BDCC]">
                      <span className="font-semibold text-[#38BDF8]">
                        Chunk #{p.chunk_index}
                        {p.page_number !== null
                          ? ` · Page ${p.page_number}`
                          : ""}
                      </span>
                      <span>
                        {p.combined_score.toFixed(3)} (S:{p.semantic_score.toFixed(2)} · K:{p.keyword_score.toFixed(2)})
                      </span>
                    </div>
                    <p className="text-[#C0BDCC] leading-relaxed">{p.content}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* RIGHT PANEL: Evaluation Metrics & Generated Questions */}
      <div className="lg:col-span-7 space-y-6">
        {metrics && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-xl border border-[#343143] bg-[#13131D] p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-[#C0BDCC]">
                Precision@K
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-[#FAF9FF]">
                {Math.round(metrics.precisionAtK * 100)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#343143] bg-[#13131D] p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-[#C0BDCC]">
                Evidence
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-[#34D399]">
                {Math.round(metrics.evidenceCoverage * 100)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#343143] bg-[#13131D] p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-[#C0BDCC]">
                Duplicates
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-[#FAF9FF]">
                {Math.round(metrics.duplicateRate * 100)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#343143] bg-[#13131D] p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-[#C0BDCC]">
                Validity
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-[#A78BFA]">
                {Math.round(metrics.questionValidity * 100)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#343143] bg-[#13131D] p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-[#C0BDCC]">
                Latency
              </div>
              <div className="mt-1 font-mono text-lg font-semibold text-[#38BDF8]">
                {(metrics.latencyMs / 1000).toFixed(2)}s
              </div>
            </div>
          </div>
        )}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-[#343143] pb-4">
            <div>
              <CardTitle>
                Generated Draft Questions ({generated.length})
              </CardTitle>
              <CardDescription>
                {generated.length > 0
                  ? rejectedCount > 0
                    ? `${rejectedCount} ungrounded, duplicate, or malformed item(s) were automatically rejected.`
                    : "All generated questions passed server-side evidence verification."
                  : "Generated questions will appear here for inspection and review."}
              </CardDescription>
            </div>
            {generated.length > 0 && quizId && (
              <Link
                href={`/instructor/courses/${courseId}/quizzes/${quizId}/review`}
              >
                <Button size="sm">
                  Review & Approve
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {generated.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="Ready to generate"
                description="Select a source document and target quiz on the left, then click Generate Draft Questions."
              />
            ) : (
              <div className="divide-y divide-[#343143]">
                {generated.map((q, idx) => (
                  <div key={q.id} className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[#C0BDCC]">
                        Draft #{idx + 1} · {q.difficulty}
                        {q.page_number ? ` · Page ${q.page_number}` : ""}
                      </span>
                      <Badge variant="warning">Draft</Badge>
                    </div>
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
                    <div className="rounded-lg border border-[#343143] bg-[#191925]/70 px-3.5 py-2.5 text-xs text-[#C0BDCC]">
                      <span className="font-medium text-[#FAF9FF]">
                        Source evidence:{" "}
                      </span>
                      &ldquo;{q.source_evidence}&rdquo;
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
