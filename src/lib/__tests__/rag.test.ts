import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  buildChunkRecordsFromPages,
  chunkText,
  computeContentHash,
  normalizeText,
  validateUploadedDocument,
} from "@/lib/documents/extract";
import {
  computeDuplicateQuestionRate,
  computeRetrievalPrecisionAtK,
  evaluateGenerationRun,
  findSupportingPassage,
} from "@/lib/rag/evaluation";
import {
  computeKeywordOverlapScore,
  evaluateRetrievalSufficiency,
} from "@/lib/rag/retrieval";
import {
  generateGroundedMCQs,
  validateAndGroundGeneratedQuestions,
} from "@/lib/ai/gemini";
import { indexCourseDocument } from "@/lib/rag/indexer";
import type { RetrievedPassage } from "@/types/database";

const SAMPLE_PASSAGES: RetrievedPassage[] = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    document_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    chunk_index: 0,
    page_number: 1,
    content:
      "Raft decomposes consensus into three subproblems: leader election, log replication, and safety. A server in Raft can be in one of three states: leader, follower, or candidate.",
    semantic_score: 0.91,
    keyword_score: 0.85,
    combined_score: 0.892,
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    document_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    chunk_index: 1,
    page_number: 2,
    content:
      "Election timeouts are randomized between 150ms and 300ms so split votes are rare and resolved quickly. Each term begins with an election.",
    semantic_score: 0.82,
    keyword_score: 0.6,
    combined_score: 0.754,
  },
];

describe("Document Extraction & Chunking", () => {
  it("normalizes whitespace and control characters", () => {
    const raw = "Hello\u0000   world\r\n\r\n\r\nLine\t\ttwo";
    expect(normalizeText(raw)).toBe("Hello world\n\nLine two");
  });

  it("chunks text with configurable size and overlap", () => {
    const text = "A".repeat(500) + ". " + "B".repeat(500) + ". " + "C".repeat(300);
    const chunks = chunkText(text, 600, 100);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[0].length).toBeLessThanOrEqual(600);
  });

  it("preserves page numbers in ChunkRecords", () => {
    const records = buildChunkRecordsFromPages(
      [
        { pageNumber: 1, text: "First page content about distributed systems." },
        { pageNumber: 2, text: "Second page content about consensus algorithms." },
      ],
      { chunkSize: 1000, chunkOverlap: 100 }
    );
    expect(records).toHaveLength(2);
    expect(records[0].pageNumber).toBe(1);
    expect(records[1].pageNumber).toBe(2);
    expect(records[0].chunkIndex).toBe(0);
    expect(records[1].chunkIndex).toBe(1);
  });

  it("computes deterministic SHA-256 content hashes", () => {
    expect(computeContentHash("abc")).toBe(computeContentHash("abc"));
    expect(computeContentHash("abc")).not.toBe(computeContentHash("abd"));
  });

  it("rejects oversized or invalid-magic-byte uploads", () => {
    const fakePdf = Buffer.from("NOT_A_PDF");
    const res = validateUploadedDocument("notes.pdf", "application/pdf", 100, fakePdf);
    expect(res.valid).toBe(false);
  });
});

describe("Retrieval Sufficiency & Hybrid Scoring", () => {
  it("computes keyword overlap score", () => {
    const score = computeKeywordOverlapScore(
      "Raft leader election",
      "A server in Raft uses leader election."
    );
    expect(score).toBe(1);
  });

  it("rejects empty or insufficient retrieved passages", () => {
    expect(evaluateRetrievalSufficiency([], false).sufficient).toBe(false);
    expect(
      evaluateRetrievalSufficiency(
        [{ ...SAMPLE_PASSAGES[0], content: "Too short" }],
        false
      ).sufficient
    ).toBe(false);
  });

  it("rejects low-relevance passages when topic focus is specified", () => {
    const lowScorePassages = [
      { ...SAMPLE_PASSAGES[0], combined_score: 0.01 },
    ];
    const res = evaluateRetrievalSufficiency(lowScorePassages, true);
    expect(res.sufficient).toBe(false);
  });
});

describe("Evidence Grounding & Evaluation Metrics", () => {
  it("accepts grounded questions and rejects ungrounded or duplicate ones", () => {
    const rawQuestions = [
      {
        question: "What are the three server states in Raft?",
        options: [
          "Leader, follower, candidate",
          "Master, slave, proxy",
          "Primary, backup, client",
          "Coordinator, worker, observer",
        ],
        correctAnswerIndex: 0,
        explanation: "Raft servers operate as leader, follower, or candidate.",
        difficulty: "medium" as const,
        sourceEvidence:
          "A server in Raft can be in one of three states: leader, follower, or candidate.",
      },
      {
        // Ungrounded hallucinated question
        question: "What programming language was Raft originally written in?",
        options: ["Go", "Rust", "C++", "Java"],
        correctAnswerIndex: 0,
        explanation: "Not in source.",
        difficulty: "medium" as const,
        sourceEvidence: "Raft was originally implemented in Go at Stanford.",
      },
      {
        // Near-duplicate of question 1
        question: "What are the three server states in Raft?",
        options: [
          "Leader, follower, candidate",
          "Alpha, beta, gamma",
          "One, two, three",
          "Read, write, execute",
        ],
        correctAnswerIndex: 0,
        explanation: "Duplicate test.",
        difficulty: "medium" as const,
        sourceEvidence:
          "A server in Raft can be in one of three states: leader, follower, or candidate.",
      },
    ];

    const result = validateAndGroundGeneratedQuestions(
      rawQuestions,
      SAMPLE_PASSAGES,
      "medium",
      5
    );

    expect(result.accepted).toHaveLength(1);
    expect(result.rejectedCount).toBe(2);
    expect(result.accepted[0].sourceChunkId).toBe(SAMPLE_PASSAGES[0].id);
    expect(result.accepted[0].pageNumber).toBe(1);
  });

  it("computes Precision@K, duplicate rate, and evaluation summary", () => {
    const match = findSupportingPassage(
      "Election timeouts are randomized between 150ms and 300ms",
      SAMPLE_PASSAGES
    );
    expect(match?.id).toBe(SAMPLE_PASSAGES[1].id);

    const precision = computeRetrievalPrecisionAtK(
      SAMPLE_PASSAGES,
      [
        {
          question: "Q1",
          sourceEvidence:
            "A server in Raft can be in one of three states: leader, follower, or candidate.",
        },
      ],
      2
    );
    expect(precision).toBe(0.5);

    const dupRate = computeDuplicateQuestionRate([
      { question: "What are the three server states in Raft?" },
      { question: "What are the three server states in Raft?" },
    ]);
    expect(dupRate).toBe(0.5);

    const metrics = evaluateGenerationRun({
      passages: SAMPLE_PASSAGES,
      totalGenerated: 2,
      acceptedQuestions: [
        {
          question: "What are the three server states in Raft?",
          sourceEvidence:
            "A server in Raft can be in one of three states: leader, follower, or candidate.",
        },
      ],
      latencyMs: 420,
    });

    expect(metrics.evidenceCoverage).toBe(0.5);
    expect(metrics.questionValidity).toBe(0.5);
    expect(metrics.latencyMs).toBe(420);
  });
});

describe("Authorization & Failure Handling", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("enforces instructor ownership during indexing", async () => {
    const mockSupabase = {
      from: () => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              single: async () => ({
                data: {
                  id: "doc-1",
                  course_id: "course-1",
                  instructor_id: "owner-instructor",
                  content_hash: "hash-1",
                  indexing_status: "pending",
                },
                error: null,
              }),
            }),
          }),
        }),
      }),
    };

    const res = await indexCourseDocument({
      supabase: mockSupabase as never,
      documentId: "doc-1",
      courseId: "course-1",
      instructorId: "other-instructor",
      chunkRecords: [
        {
          chunkIndex: 0,
          pageNumber: 1,
          content: "Some content",
          tokenEstimate: 3,
        },
      ],
      contentHash: "hash-1",
    });

    expect(res.status).toBe("failed");
    expect(res.error).toContain("Forbidden");
  });

  it("skips re-indexing when content_hash is unchanged", async () => {
    const mockSupabase = {
      from: (table: string) => {
        if (table === "course_documents") {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  single: async () => ({
                    data: {
                      id: "doc-1",
                      course_id: "course-1",
                      instructor_id: "inst-1",
                      content_hash: "same-hash",
                      indexing_status: "indexed",
                    },
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            eq: async () => ({ count: 4, error: null }),
          }),
        };
      },
    };

    const res = await indexCourseDocument({
      supabase: mockSupabase as never,
      documentId: "doc-1",
      courseId: "course-1",
      instructorId: "inst-1",
      chunkRecords: [
        {
          chunkIndex: 0,
          pageNumber: 1,
          content: "Some content",
          tokenEstimate: 3,
        },
      ],
      contentHash: "same-hash",
    });

    expect(res.status).toBe("skipped");
    expect(res.chunkCount).toBe(4);
  });

  it("fails cleanly when generating with zero retrieved passages", async () => {
    await expect(
      generateGroundedMCQs({
        passages: [],
        count: 3,
        difficulty: "medium",
      })
    ).rejects.toThrow();
  });
});
