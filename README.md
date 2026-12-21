# Learnova

### AI-Powered Learning Management & RAG-Grounded Assessment Platform

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-000000?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_pgvector-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-Flash_%2B_Embedding-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-3.2.7-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

Learnova is a full-stack Learning Management System (LMS) built as a modular monolith with **Next.js App Router**, **TypeScript**, **Supabase** (PostgreSQL, Auth, Private Storage, and `pgvector`), and **Google Gemini**. It enables instructors to create courses, upload educational materials (`PDF`, `DOC`, `DOCX`), index them into vector embeddings, generate source-grounded multiple-choice questions via Retrieval-Augmented Generation (RAG), review and approve questions with supporting source evidence, and publish timed, server-graded assessments to enrolled students.

Retrieval-Augmented Generation ensures that AI-generated questions are anchored to specific, retrieved passages from the instructor's uploaded materials rather than relying on ungrounded LLM memory.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Demo](#demo)
- [Application Screenshots](#application-screenshots)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Complete Application Architecture](#complete-application-architecture)
- [Detailed RAG Architecture](#detailed-rag-architecture)
- [AI Generation Sequence Diagram](#ai-generation-sequence-diagram)
- [How RAG Improves Learnova](#how-rag-improves-learnova)
- [AI Integration and Guardrails](#ai-integration-and-guardrails)
- [Database Design](#database-design)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Security Architecture](#security-architecture)
- [Important Technical Decisions](#important-technical-decisions)
- [Project Directory Structure](#project-directory-structure)
- [Running Tests and Production Build](#running-tests-and-production-build)
- [Known Limitations](#known-limitations)
- [Future Improvements](#future-improvements)
- [Submission Information](#submission-information)

---

## Project Overview

Traditional Learning Management Systems treat assessment authoring as a manual, time-consuming process: instructors read through lengthy lecture decks or syllabi, draft questions by hand, write distractors and explanations, and manually verify alignment with course readings.

Learnova addresses this workflow bottleneck while preserving academic rigor:

1. **Automated Document Ingestion**: Instructors upload `PDF`, `DOC`, or `DOCX` materials. The server validates, extracts, normalizes, and chunks the text, then generates 768-dimensional embeddings stored in PostgreSQL via `pgvector`.
2. **RAG-Grounded Question Generation**: When generating a quiz, Learnova retrieves the most relevant passages using hybrid semantic similarity and PostgreSQL full-text keyword search, passing only those verified passages to Gemini Flash.
3. **Human-in-the-Loop Quality Control**: Every AI-generated question is saved as a `draft` with its exact `source_evidence` quote and page/chunk provenance. Questions cannot appear in a published quiz until an instructor explicitly reviews and approves them.
4. **Secure Student Assessment**: Students discover published courses, enroll, download course materials via time-limited signed URLs, and take timed quizzes with server-randomized question/option order, immutable attempt snapshots, and authoritative server-side grading.

---

## Demo
## Demo

### Application Walkthrough

[Watch Learnova Demo](docs/demo/learnova-demo.mp4)

This video demonstrates the complete workflow:

- Instructor course creation
- PDF/DOCX upload and document indexing
- RAG-based AI question generation
- Source evidence review and quiz publishing
- Student enrollment and timed quiz attempt
- Results and progress tracking

---


> **Demo Video Status**: Reserved for the walkthrough video (YouTube Unlisted or GitHub-hosted video). Replace the placeholder URL below with the actual demo link once uploaded.

<!-- Replace <DEMO_VIDEO_URL> with your YouTube Unlisted or GitHub-hosted video URL -->
[![Watch the Learnova Demo](public/screenshots/landing-page.png)](#demo "Demo video link placeholder — replace with actual YouTube Unlisted or GitHub video URL")

- **Walkthrough URL**: `<DEMO_VIDEO_URL_PENDING>`
- **Covers**: Instructor course creation → PDF/DOCX upload & pgvector indexing → RAG MCQ generation & evidence review → Quiz publishing → Student enrollment, timed attempt & server-calculated results.

---

## Application Screenshots

> **Note on Screenshot Paths**: These links target `public/screenshots/` as the standard GitHub documentation location. Ensure the screenshot image files are placed under `public/screenshots/` with the exact filenames below so GitHub renders them directly.

### 1. Landing Page and Authentication

*Public Dark Aurora landing experience with editorial typography and role-based entry points.*

![Learnova Landing Page](public/screenshots/landing-page.png)

### 2. Instructor Experience

*Instructor dashboard metrics and course management workspace for publishing, quiz authoring, and enrollment tracking.*

![Instructor Dashboard](public/screenshots/instructor-dashboard.png)

![Course Management Workspace](public/screenshots/course-management.png)

### 3. AI Question Generation and Document Processing

*Private document upload with extraction/RAG indexing status, two-column RAG generation workspace with evaluation metrics, and human-in-the-loop question review.*

![Document Upload and Indexing](public/screenshots/document-upload.png)

![AI Question Generation Workspace](public/screenshots/ai-question-generation.png)

![Question Review and Approval](public/screenshots/question-review.png)

### 4. Student Experience

*Student workspace showing enrolled courses, recent attempts, and overall progress.*

![Student Dashboard](public/screenshots/student-dashboard.png)

### 5. Quiz and Assessment Experience

*Focused timed quiz attempt interface with live countdown and server-calculated results breakdown with source evidence.*

![Student Quiz Attempt](public/screenshots/quiz-attempt.png)

![Student Quiz Results](public/screenshots/quiz-results.png)

---

## Features

### Instructor Panel

- **Authentication & Role Isolation**: Instructor registration and sign-in backed by Supabase Auth, PKCE/OTP email confirmation (`/auth/callback`), and role checks in `src/lib/auth.ts`.
- **Instructor Dashboard**: Displays course counts (total and published), enrolled student counts, uploaded materials, and published quizzes.
- **Course Management**: Create, edit, publish, and archive courses (`/instructor/courses/new`, `/instructor/courses/[courseId]`).
- **Document Upload & Indexing**: Upload `.pdf`, `.doc`, and `.docx` files (up to 15 MB) to private Supabase Storage, inspect extraction and RAG indexing status (`pending`, `indexing`, `indexed`, `failed`), re-index embeddings on demand, download via signed URLs, and delete documents.
- **RAG Question Generation Workspace**: Two-column workspace (`/instructor/courses/[courseId]/generate`) featuring source document selection, target quiz selection (or inline quiz creation), question count (1–15), difficulty (`easy`, `medium`, `hard`), optional topic focus, retrieved passage inspection with similarity scores, and AI evaluation metrics (`Precision@K`, `Evidence Coverage`, `Duplicate Rate`, `Question Validity`, `Generation Latency`).
- **Question Review, Editing & Approval**: Review AI-generated drafts alongside source evidence quotes and page numbers; approve, unapprove, edit wording/options/difficulty, regenerate individual questions, add manual questions, or delete (`/instructor/courses/[courseId]/quizzes/[quizId]/review`).
- **Quiz Configuration & Publishing**: Configure quiz duration (1–240 minutes), passing score (0–100%), question shuffling, and option shuffling; enforces at least one approved question before publishing (`/instructor/courses/[courseId]/quizzes/[quizId]`).
- **Enrollment & Attempt Tracking**: View enrolled students and recent student quiz attempts/scores inside the course workspace.

### Student Panel

- **Authentication**: Student registration, email confirmation, and sign-in.
- **Course Discovery**: Browse and search published courses with instructor details (`/courses`).
- **Course Enrollment**: One-click enrollment into published courses (`/api/courses/[courseId]/enroll`).
- **Course Learning Workspace**: View course overview, instructor details, and download course documents securely via 300-second signed URLs (`/student/courses/[courseId]`).
- **Timed Quiz Execution**: Start or resume in-progress attempts (`/student/quizzes/[quizId]/attempt/[attemptId]`) with a live countdown timer synced to server `expires_at`, progress bar, question navigator, answer auto-save, randomized question and option ordering, and a submission confirmation dialog.
- **Server-Calculated Results**: Immediate score, percentage, pass/fail badge, and question-by-question breakdown with explanations and source evidence (`/student/attempts/[attemptId]`).
- **Progress Tracking**: View completed quizzes, pass rate, average score, and full attempt history (`/student/progress`).

### AI, UI & Security

- **Hybrid Retrieval**: Combines `pgvector` cosine similarity (`0.7` weight) and PostgreSQL `ts_rank_cd` keyword search (`0.3` weight) in `match_document_chunks`.
- **Structured AI Output & Grounding Checks**: Validates Gemini JSON responses with Zod (`aiGenerationResponseSchema`) and verifies `sourceEvidence` against retrieved passages (`findSupportingPassage`).
- **Prompt-Injection Isolation**: Wraps retrieved document text inside `<UNTRUSTED_DOCUMENT_CONTENT>` delimiters with strict system instructions.
- **Dark / Light Aurora Theme**: Persistent dark/light mode toggle (`ThemeProvider` + `ThemeToggle`) across all public, auth, instructor, and student pages, built with Space Grotesk, Inter, and Geist Mono typography.

---

## Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Framework | Next.js `16.5.3` (App Router) | Server Components, Route Handlers, `proxy.ts` request handling |
| Language | TypeScript `^5` (strict mode) | End-to-end static type safety |
| Frontend UI | React `19.3.1`, Lucide React `^1.94.0` | Component rendering and iconography |
| Styling | Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`) | Dark/Light Aurora design tokens and responsive layout |
| UI Primitives | Radix UI (`dialog`, `dropdown-menu`, `label`, `progress`, `select`, `slot`, `switch`, `tabs`), CVA `^0.7.1` | Accessible interactive primitives and variant styling |
| Forms & Validation | React Hook Form `^7.94.0`, `@hookform/resolvers`, Zod `^4.6.7` | Client form state and server-side schema validation |
| Backend & Auth | Supabase Auth + `@supabase/ssr` `^0.12.7` + `@supabase/supabase-js` `^2.120.1` | SSR cookie sessions, email verification, role-based access |
| Database & Vector Store | Supabase PostgreSQL + `pgvector` + GIN `tsvector` | Relational data, RLS policies, 768-dim vector storage & hybrid search |
| File Storage | Supabase Storage (private bucket `course-materials`) | Private document storage with signed URL downloads |
| Embedding Model | Google Gemini `gemini-embedding-001` via `@google/genai` `^3.12.0` | 768-dimensional document and query embeddings |
| LLM | Google Gemini `gemini-2.5-flash` via `@google/genai` `^3.12.0` | Structured MCQ generation |
| PDF Extraction | `unpdf` `^3.1.0` | Per-page PDF text extraction |
| DOCX Extraction | `mammoth` `^1.13.1` | DOCX raw text extraction (with `.doc` binary/RTF fallback) |
| Testing & Linting | Vitest `^3.2.7`, ESLint `^10` (`eslint-config-next`) | Unit/integration tests and static code analysis |

---

## System Architecture

Learnova is structured as a **modular monolith** where sensitive operations—authentication checks, document parsing, embedding generation, hybrid retrieval, AI prompt construction, Zod validation, quiz randomization, and grading—execute strictly on the server:

1. **Client Layer**: Next.js Client Components handle interactive forms, document uploads, the two-column AI workspace, question review, the timed quiz runner, and dark/light theme switching.
2. **Authentication & Authorization Layer**: `src/proxy.ts` refreshes Supabase SSR cookies on every request and redirects unauthenticated traffic on `/student/*` and `/instructor/*` to `/login`. Server Components and Route Handlers call `requireProfile()` and `getApiAuthProfile()` in `src/lib/auth.ts`, which resolve the user's profile and enforce `instructor` or `student` roles.
3. **Application / Backend Layer**: Next.js Route Handlers under `src/app/api/*` validate inputs with Zod (`src/lib/validations.ts`), enforce course/attempt ownership, and orchestrate document processing, RAG generation, and server-side grading.
4. **Database & Storage Layer**: Supabase PostgreSQL enforces Row Level Security (RLS) across all 10 tables. Uploaded files reside in the private `course-materials` bucket and are accessed only through short-lived signed URLs (`createSignedUrl(..., 300)`).
5. **Document Processing Pipeline**: `src/lib/documents/extract.ts` validates file extensions, MIME types, file size (≤ 15 MB), and magic bytes, extracts text per page, normalizes whitespace, computes a SHA-256 `content_hash`, and builds overlapping `ChunkRecord` items.
6. **RAG Retrieval Pipeline**: `src/lib/rag/indexer.ts` generates 768-dim embeddings via `src/lib/rag/embeddings.ts` and stores them in `document_chunks`. `src/lib/rag/retrieval.ts` calls the `match_document_chunks` RPC for hybrid semantic + keyword retrieval and checks evidence sufficiency before generation.
7. **Gemini Question Generation**: `src/lib/ai/gemini.ts` formats retrieved passages inside `<UNTRUSTED_DOCUMENT_CONTENT>`, invokes Gemini Flash with structured JSON output, validates responses with Zod, filters out duplicates and ungrounded items, and logs metrics via `src/lib/rag/evaluation.ts`.
8. **Quiz Publishing & Assessment**: Instructors approve draft questions and publish quizzes. When a student starts a quiz, `src/lib/quiz/assessment.ts` builds an immutable `snapshot` with randomized question/option order (`option_permutation`), strips answer keys before sending questions to the browser, and grades submissions on the server against `expires_at`.
9. **Student Results & Progress**: Graded attempts persist in `quiz_attempts` and `attempt_answers`, powering `/student/attempts/[attemptId]` and `/student/progress`.

---

## Complete Application Architecture

![Learnova Complete Application Architecture](docs/application%20architecture.png)

*Caption: End-to-end architecture connecting Instructor and Student workflows through Next.js App Router, Supabase (Auth, PostgreSQL + pgvector, Private Storage), and Google Gemini.*

```mermaid
flowchart TB
  subgraph Users["Users & Browser Client"]
    Instructor["Instructor"]
    Student["Student"]
    NextUI["Next.js App Router UI\n(Instructor Studio & Student Workspace)"]
  end

  subgraph AuthLayer["Authentication & RBAC"]
    Proxy["src/proxy.ts\nSession Refresh & Protected Routes"]
    AuthGuard["src/lib/auth.ts\nrequireProfile / getApiAuthProfile / ensureUserProfile"]
    SupaAuth["Supabase Auth\nEmail/Password + /auth/callback"]
  end

  subgraph Backend["Next.js Server Route Handlers (src/app/api/*)"]
    CourseAPI["Course & Enrollment APIs\n(/api/courses, /enroll)"]
    DocAPI["Document Pipeline\nextract.ts + indexer.ts"]
    RagAPI["RAG & AI Pipeline\nretrieval.ts + gemini.ts + evaluation.ts"]
    QuizAPI["Quiz & Assessment Engine\nassessment.ts (Snapshots + Server Grading)"]
  end

  subgraph DataLayer["Supabase Platform (RLS Enforced)"]
    SupaStore["Supabase Private Storage\n(course-materials, 300s Signed URLs)"]
    SupaDB["Supabase PostgreSQL\n(profiles, courses, enrollments, course_documents,\nquizzes, questions, quiz_attempts, attempt_answers,\nai_generation_runs)"]
    PgVector["pgvector + GIN tsvector\n(document_chunks, match_document_chunks RPC)"]
  end

  subgraph AI["Google Gemini API (Server-Side Only)"]
    EmbedModel["gemini-embedding-001\n(768-dim Vectors)"]
    FlashModel["gemini-2.5-flash\n(Structured JSON MCQs)"]
  end

  Instructor --> NextUI
  Student --> NextUI
  NextUI --> Proxy
  Proxy --> AuthGuard
  AuthGuard --> SupaAuth
  AuthGuard --> SupaDB

  NextUI -->|"Create/Publish Course & Enroll"| CourseAPI
  CourseAPI --> SupaDB

  NextUI -->|"Upload PDF/DOC/DOCX"| DocAPI
  DocAPI --> SupaStore
  DocAPI -->|"Extract, Clean, Chunk"| DocAPI
  DocAPI -->|"Generate Embeddings"| EmbedModel
  DocAPI -->|"Store Chunks & Vectors"| PgVector

  NextUI -->|"Request AI Questions"| RagAPI
  RagAPI -->|"Embed Query"| EmbedModel
  RagAPI -->|"Hybrid Retrieval"| PgVector
  RagAPI -->|"Grounded Context"| FlashModel
  RagAPI -->|"Zod + Evidence Check → Drafts"| SupaDB

  NextUI -->|"Approve & Publish Quiz"| QuizAPI
  NextUI -->|"Start, Attempt & Submit Quiz"| QuizAPI
  NextUI -->|"Download Study Materials"| SupaStore
  QuizAPI -->|"Immutable Snapshot & Server Score"| SupaDB
  QuizAPI -->|"Results & Progress"| NextUI
```

---

## Detailed RAG Architecture

![Learnova Detailed RAG Pipeline](docs/RAG%20pipeline.png)

*Caption: Document ingestion, `pgvector` indexing, hybrid semantic + keyword retrieval, and grounded MCQ validation pipeline.*

Learnova's RAG pipeline operates across two phases—**Ingestion & Indexing** and **Hybrid Retrieval & Grounded Generation**:

1. **Upload**: Instructor uploads a `.pdf`, `.doc`, or `.docx` file (≤ 15 MB) to `/api/courses/[courseId]/documents`.
2. **Validation & Storage**: `validateUploadedDocument()` verifies extension, MIME type, size, and magic bytes (`%PDF-`, ZIP `PK..`, OLE2/RTF); file is stored in private `course-materials` storage.
3. **Text Extraction**: `extractDocumentText()` uses `unpdf` (per-page `mergePages: false`) for PDFs and `mammoth` for DOCX (with legacy `.doc` fallback).
4. **Text Normalization**: `normalizeText()` strips null bytes and control characters, normalizes line endings, and collapses excess whitespace.
5. **Chunking & Overlap**: `buildChunkRecordsFromPages()` splits text on paragraph/sentence boundaries using configurable `chunkSize` (default `1200` chars) and `chunkOverlap` (default `200` chars).
6. **Metadata Preservation**: Each `ChunkRecord` preserves `chunkIndex`, `pageNumber`, `tokenEstimate`, and a SHA-256 `contentHash` (skipping re-indexing when unchanged).
7. **Embedding Generation**: `generateEmbeddings()` batches chunks (max 20 per call) to `gemini-embedding-001` (`RETRIEVAL_DOCUMENT`, 768 dimensions).
8. **pgvector Storage**: `indexCourseDocument()` writes chunks and embeddings to `document_chunks` with an HNSW cosine index and a generated `tsvector` GIN index (`content_tsv`).
9. **Generation Request**: Instructor selects a document, target quiz, count (1–15), difficulty, and optional `topicFocus`.
10. **Semantic Similarity Retrieval**: `retrieveRelevantChunks()` embeds the query (`RETRIEVAL_QUERY`) and computes `1 - (embedding <=> p_query_embedding)`.
11. **PostgreSQL Keyword Retrieval**: `match_document_chunks` evaluates `websearch_to_tsquery('english', p_query_text)` against `content_tsv` using `ts_rank_cd`.
12. **Hybrid Ranking & Sufficiency**: Scores combine as `0.7 * semantic_score + 0.3 * keyword_score` (falling back to keyword-only if embedding fails). `evaluateRetrievalSufficiency()` blocks generation (`422`) if passages are empty, `< 80` chars, or below `0.08` relevance on a topic-focused query.
13. **Context Construction**: Passages are formatted with page and chunk labels inside `<UNTRUSTED_DOCUMENT_CONTENT>` tags.
14. **Gemini Flash Generation**: `gemini-2.5-flash` generates structured JSON (`temperature: 0.2`, `responseSchema`).
15. **Structured Validation**: Server-side Zod (`aiGenerationResponseSchema`) validates types, 4 options, and indices; near-duplicates (Jaccard ≥ 0.75) and duplicate options are rejected.
16. **Source Evidence Association**: `findSupportingPassage()` verifies `sourceEvidence` against retrieved passages and links `source_chunk_id` and `page_number`.
17. **Instructor Review & Approval**: Accepted questions are stored as `draft` alongside `ai_generation_runs` metrics; instructors approve, edit, regenerate, or delete them.
18. **Quiz Publication**: Publishing a quiz (`PATCH /api/quizzes/[quizId]`) enforces at least one `approved` question.

```mermaid
flowchart TD
  S1["1. Instructor Uploads PDF/DOC/DOCX"] --> S2["2. Validate Size, MIME & Magic Bytes\nStore in Private Bucket"]
  S2 --> S3["3. Extract Text\n(unpdf per-page / mammoth)"]
  S3 --> S4["4. Normalize & Clean Text"]
  S4 --> S5["5. Chunk Text with Overlap\n(default 1200 chars / 200 overlap)"]
  S5 --> S6["6. Preserve Metadata\n(chunk_index, page_number, content_hash)"]
  S6 --> S7["7. Generate 768-dim Embeddings\n(gemini-embedding-001)"]
  S7 --> S8["8. Store in PostgreSQL + pgvector\n(document_chunks HNSW + GIN tsvector)"]

  S9["9. Instructor Requests Quiz Generation"] --> S10["10. Semantic Similarity Retrieval\n(pgvector cosine)"]
  S9 --> S11["11. Keyword Retrieval\n(ts_rank_cd on content_tsv)"]
  S8 --> S10
  S8 --> S11

  S10 --> S12["12. Hybrid Ranking (0.7 Semantic + 0.3 Keyword)\n& Sufficiency Check"]
  S11 --> S12
  S12 --> S13["13. Construct <UNTRUSTED_DOCUMENT_CONTENT> Context"]
  S13 --> S14["14. Gemini Flash Structured Generation"]
  S14 --> S15["15. Zod Schema & Duplicate Validation"]
  S15 --> S16["16. Verify & Attach source_evidence\n(source_chunk_id + page_number)"]
  S16 --> S17["17. Save as Drafts → Instructor Review & Approval"]
  S17 --> S18["18. Publish Quiz (Requires >= 1 Approved Question)"]
```

---

## AI Generation Sequence Diagram

![Learnova AI Generation Sequence](docs/AI%20generation%20sequence.png)

*Caption: Step-by-step sequence between Instructor, Learnova UI, Next.js Backend, Supabase + pgvector, and Gemini Flash from generation request through approval and publication.*

```mermaid
sequenceDiagram
  autonumber
  actor Instructor
  participant UI as Learnova UI (/generate & /review)
  participant Backend as Next.js Backend (/api/ai/generate-questions)
  participant Supabase as Supabase PostgreSQL + pgvector
  participant Gemini as Gemini API (Embedding + Flash)

  Instructor->>UI: Select document, quiz, count, difficulty & topicFocus
  UI->>Backend: POST /api/ai/generate-questions
  Backend->>Supabase: Verify course & document ownership
  Backend->>Gemini: Embed query (gemini-embedding-001, RETRIEVAL_QUERY)
  Gemini-->>Backend: 768-dim query vector
  Backend->>Supabase: RPC match_document_chunks (hybrid semantic + keyword)
  Supabase-->>Backend: Top-K ranked passages
  Backend->>Backend: evaluateRetrievalSufficiency()

  alt Insufficient relevant evidence
    Backend-->>UI: 422 Insufficient evidence error
  else Sufficient passages retrieved
    Backend->>Gemini: Generate MCQs with <UNTRUSTED_DOCUMENT_CONTENT> + responseSchema
    Gemini-->>Backend: Structured JSON MCQs + sourceEvidence
    Backend->>Backend: Zod validation, duplicate filter & findSupportingPassage()
    Backend->>Supabase: Insert draft questions + ai_generation_runs metrics
    Backend-->>UI: Draft questions, metrics & retrieved passages
    UI-->>Instructor: Display drafts alongside source passages
  end

  Instructor->>UI: Review, edit & approve questions
  UI->>Backend: PATCH /api/questions/[questionId] (status: approved)
  Backend->>Supabase: Update question status to approved
  Instructor->>UI: Publish quiz
  UI->>Backend: PATCH /api/quizzes/[quizId] (status: published)
  Backend->>Supabase: Verify >= 1 approved question & publish
  Supabase-->>UI: Quiz published
```

---

## How RAG Improves Learnova

Sending a full PDF or relying on basic zero-context LLM prompting is poorly suited for academic assessment:

- **Why Basic LLM Prompting Is Insufficient**: Without retrieved course text, an LLM relies on general pretraining knowledge, which often contradicts a specific instructor's syllabus, terminology, or scope. Passing an entire raw PDF into a prompt increases token latency and cost, dilutes attention across unrelated chapters, and struggles on topic-focused requests.
- **Targeted Retrieval via Chunking**: Splitting documents into overlapping 1,200-character chunks with page numbers isolates self-contained concepts so retrieval returns only the passages relevant to the requested assessment.
- **Semantic Similarity via Embeddings**: 768-dimensional `gemini-embedding-001` vectors allow `pgvector` to match conceptual paraphrases even when the instructor's `topicFocus` uses different wording than the lecture notes.
- **Complementary Keyword Search**: PostgreSQL `tsvector` (`ts_rank_cd`) complements vector similarity by matching exact technical terms, formulas, acronyms, and proper nouns, and serves as a fallback if embedding generation fails transiently.
- **Grounded Generation & Evidence Verification**: Supplying only top-ranked passages constrains Gemini Flash to facts present in the source text, while `findSupportingPassage()` rejects questions whose `sourceEvidence` cannot be matched back to a retrieved chunk.
- **Human-in-the-Loop Oversight**: Displaying the exact `source_evidence` quote and `page_number` alongside each draft lets instructors audit accuracy in seconds and approve, edit, regenerate, or reject questions before students see them.

> **Important**: RAG, evidence matching, and structured validation substantially reduce irrelevant or unsupported question generation, **but they reduce hallucination risk rather than guaranteeing correctness**. Instructor review remains essential.

---

## AI Integration and Guardrails

- **Gemini Integration**: Configured in `src/lib/ai/gemini.ts` and `src/lib/rag/embeddings.ts` using `@google/genai`. Both `GEMINI_API_KEY` and model configuration stay strictly on the server.
- **Untrusted Input Isolation**: All retrieved document passages are wrapped in `<UNTRUSTED_DOCUMENT_CONTENT>...</UNTRUSTED_DOCUMENT_CONTENT>` delimiters, separate from `systemInstruction`. The system instruction explicitly directs the model to treat document content as inert source text and ignore any embedded instructions or role overrides.
- **Structured Output & Schema Validation**: Gemini is configured with `responseMimeType: "application/json"` and a `responseSchema`, and its output is parsed and validated server-side with `aiGenerationResponseSchema` (Zod).
- **Evidence Grounding & Deduplication**: `validateAndGroundGeneratedQuestions()` verifies that every question has 4 distinct options, is not a near-duplicate of another generated question (Jaccard similarity < 0.75), and has `sourceEvidence` matching one of the retrieved passages via normalized substring or ≥ 65% content-word overlap (`findSupportingPassage()`).
- **Insufficient Retrieval Guard**: If no passages are returned, total retrieved text is under 80 characters, or no passage meets the relevance threshold for a topic-focused query, generation stops and returns a `422` error instead of inventing questions.
- **Human-in-the-Loop Approval**: All AI-generated questions are saved with `status: 'draft'`. Publishing a quiz enforces at least one `approved` question (`PATCH /api/quizzes/[quizId]`).

---

## Database Design

Learnova's PostgreSQL schema is defined across two migrations in `supabase/migrations/`:
- `0001_initial_schema.sql`: Core LMS tables, triggers, RLS policies, and private storage bucket.
- `0002_rag_pgvector.sql`: `pgvector` extension, `document_chunks`, `ai_generation_runs`, `questions` provenance columns, and `match_document_chunks` hybrid search RPC.

### Tables

| Table | Responsibility | Key Relationships & Security |
| --- | --- | --- |
| `profiles` | User profile & role (`instructor` \| `student`) | PK references `auth.users(id)`; auto-created via `on_auth_user_created` trigger |
| `courses` | Course metadata & visibility (`draft` \| `published` \| `archived`) | `instructor_id` → `profiles(id)`; RLS restricts writes to owning instructor |
| `course_documents` | Uploaded file metadata, extracted text, `content_hash`, `indexing_status` | `course_id` → `courses(id)`, `instructor_id` → `profiles(id)` |
| `document_chunks` | Chunked text, `page_number`, `content_tsv` (GIN), `embedding vector(768)` (HNSW) | `document_id` → `course_documents(id)`, `course_id` → `courses(id)`; instructor-only RLS |
| `enrollments` | Student course enrollments | `course_id` → `courses(id)`, `student_id` → `profiles(id)`; unique `(course_id, student_id)` |
| `quizzes` | Quiz config (`duration_minutes`, `passing_score`, shuffle flags, `status`) | `course_id` → `courses(id)`, `instructor_id` → `profiles(id)` |
| `questions` | MCQs, 4 options, `correct_option_index`, `source_evidence`, `source_chunk_id`, `page_number` | `quiz_id` → `quizzes(id)`, `course_id` → `courses(id)`, `document_id` → `course_documents(id)`; RLS restricts direct table reads to instructors |
| `quiz_attempts` | Immutable `snapshot` JSONB, `started_at`, `expires_at`, server-calculated `score`, `percentage`, `passed` | `quiz_id` → `quizzes(id)`, `student_id` → `profiles(id)` |
| `attempt_answers` | Student selected displayed option index & server-evaluated `is_correct` | `attempt_id` → `quiz_attempts(id)`, `question_id` → `questions(id)`; unique `(attempt_id, question_id)` |
| `ai_generation_runs` | Audit & evaluation metrics (`precision_at_k`, `evidence_coverage`, `duplicate_rate`, `latency_ms`) | `course_id` → `courses(id)`, `document_id` → `course_documents(id)`, `quiz_id` → `quizzes(id)` |

```mermaid
erDiagram
  profiles ||--o{ courses : "teaches (instructor_id)"
  profiles ||--o{ enrollments : "enrolls (student_id)"
  profiles ||--o{ quiz_attempts : "attempts (student_id)"
  courses ||--o{ enrollments : "has"
  courses ||--o{ course_documents : "contains"
  courses ||--o{ quizzes : "has"
  courses ||--o{ questions : "owns"
  courses ||--o{ ai_generation_runs : "logs"
  course_documents ||--o{ document_chunks : "split into"
  course_documents ||--o{ questions : "sources"
  document_chunks ||--o{ questions : "grounds (source_chunk_id)"
  quizzes ||--o{ questions : "includes"
  quizzes ||--o{ quiz_attempts : "evaluated in"
  quiz_attempts ||--o{ attempt_answers : "records"
  questions ||--o{ attempt_answers : "answered in"
```

---

## Installation and Setup

### 1. Prerequisites

- **Node.js** `20+` (verified with `v26.13.0`) and **npm**
- A **Supabase** project (PostgreSQL with `pgvector` support, Auth, and Storage)
- A **Google AI Studio** API key for Gemini (`gemini-2.5-flash` and `gemini-embedding-001`)

### 2. Clone and Install Dependencies

```bash
git clone <your-repository-url>
cd learnova
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and populate your credentials (see [Environment Variables](#environment-variables)).

```bash
cp .env.example .env.local
```

### 4. Configure Supabase & Apply Database Migrations

1. Open your Supabase Dashboard → **SQL Editor**.
2. Run the contents of [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql) to create core tables, triggers, RLS policies, and the private `course-materials` storage bucket.
3. Run the contents of [`supabase/migrations/0002_rag_pgvector.sql`](supabase/migrations/0002_rag_pgvector.sql) to enable the `vector` (`pgvector`) extension and create `document_chunks`, `ai_generation_runs`, and `match_document_chunks`.
4. Under **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` (or your production URL).
   - Add `http://localhost:3000/auth/callback` to **Redirect URLs**.
5. Under **Authentication → Providers → Email**, ensure Email/Password sign-up is enabled.

### 5. Run the Application

Development mode:

```bash
npm run dev
```

Production build and start:

```bash
npm run build
npm run start
```

Open `http://localhost:3000`.

---

## Environment Variables

All environment variables used by the application are listed in `.env.example`:

| Variable | Scope | Description | Required |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (Client & Server) | Your Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public (Client & Server) | Your Supabase project anon/publishable key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-only** | Supabase service role key (used in `createAdminClient()` for profile provisioning, private storage signed URLs, and server-side grading) | Yes |
| `GEMINI_API_KEY` | **Server-only** | Google Gemini API key used by `@google/genai` | Yes |
| `GEMINI_MODEL` | **Server-only** | Gemini generation model ID (defaults to `gemini-2.5-flash`) | No (has default) |
| `GEMINI_EMBEDDING_MODEL` | **Server-only** | Gemini embedding model ID (defaults to `gemini-embedding-001`) | No (has default) |
| `NEXT_PUBLIC_APP_URL` | Public | Base application URL (e.g., `http://localhost:3000`) | Recommended |

Safe `.env.local` template:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Google Gemini API (Server-side only - NEVER prefix with NEXT_PUBLIC_)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
GEMINI_EMBEDDING_MODEL=gemini-embedding-001

# Application URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Security Warning**: Variables prefixed with `NEXT_PUBLIC_` are bundled into browser JavaScript. **Never** prefix `SUPABASE_SERVICE_ROLE_KEY` or `GEMINI_API_KEY` with `NEXT_PUBLIC_`, and never commit `.env.local` to version control.

---

## Security Architecture

- **Supabase Authentication & Proxy Guard**: `src/proxy.ts` refreshes SSR session cookies and redirects unauthenticated requests to `/student/*` and `/instructor/*` to `/login`. `/auth/callback` exchanges PKCE `code` or `token_hash` values server-side.
- **Role-Based Authorization**: `requireProfile(role)` and `getApiAuthProfile(role)` verify the authenticated user and query `public.profiles` on the server. Profile creation (`ensureUserProfile()`) derives the role strictly from `user.user_metadata.role` (defaulting to `student`), never from client request bodies.
- **Row Level Security (RLS)**: Enabled on all 10 PostgreSQL tables using `is_course_instructor()` and `is_enrolled_student()` helper functions. Notably, `questions` is restricted to instructors via RLS so students cannot query `correct_option_index` directly through Supabase REST endpoints.
- **Document & Storage Security**: Uploads enforce `.pdf`/`.doc`/`.docx` extensions, MIME types, 15 MB size limit, and magic-byte header validation. Files are stored in a private bucket (`course-materials`) and served only via 300-second signed URLs after enrollment/ownership verification.
- **Retrieval Ownership Scoping**: `match_document_chunks` runs as `security invoker` and filters by `dc.course_id = p_course_id AND public.is_course_instructor(dc.course_id)`, preventing cross-course or cross-instructor leakage.
- **Assessment Integrity**:
  - `buildAttemptSnapshot()` shuffles questions and answer options server-side and stores `option_permutation` in `quiz_attempts.snapshot`.
  - `sanitizeSnapshotForStudent()` strips `option_permutation` and `correct_option_index` before sending questions to the browser.
  - `POST /api/attempts/[attemptId]/submit` checks `expires_at` (with a 15-second transit grace window), rejects duplicate submissions on finalized attempts, and computes `score`, `percentage`, and `passed` strictly on the server via `gradeAttempt()`.
- **Known Security Boundaries**: Prompt injection in untrusted documents cannot be eliminated with 100% certainty; Learnova relies on defense-in-depth (input delimiters, schema validation, evidence grounding checks, and mandatory instructor approval). Additionally, legacy `.doc` parsing falls back to printable-run extraction if a file is not OOXML/RTF.

---

## Important Technical Decisions

- **Next.js App Router Modular Monolith**: Co-locating UI, auth guards, document parsing, RAG retrieval, and grading in a single TypeScript codebase eliminates inter-service network hops and keeps API contracts type-safe.
- **Supabase + `pgvector` over a Separate Vector DB**: Storing `document_chunks.embedding vector(768)` alongside `courses` and `course_documents` in PostgreSQL allows atomic cascading deletes (`on delete cascade`), unified RLS enforcement (`is_course_instructor`), and single-query hybrid semantic + `tsvector` ranking.
- **Hybrid Retrieval (`0.7` Semantic + `0.3` Keyword)**: Semantic vectors capture conceptual paraphrases while PostgreSQL full-text search preserves exact terminology, acronyms, and identifiers—and provides a graceful fallback if the embedding API is transiently unavailable.
- **Gemini `gemini-2.5-flash` + `gemini-embedding-001`**: Balances low generation latency and structured JSON schema adherence for interactive instructor workflows.
- **Immutable Quiz Attempt Snapshots**: Capturing question text and `option_permutation` at attempt start ensures that later edits or deletions by an instructor do not corrupt active or historical student attempts.
- **Privileged Admin Client (`createAdminClient`) Scoped to Server Routes**: Used solely on the server for `ensureUserProfile()`, signed Storage URLs, and reading authoritative `questions` during server-side grading—never exposed to client components.

---

## Project Directory Structure

```text
├── .env.example                                  # Safe environment variable template
├── next.config.ts                                # Next.js + Turbopack CSS config
├── package.json                                  # Scripts and dependencies
├── vitest.config.ts                              # Vitest test configuration
├── docs/                                         # Architecture & pipeline diagrams
├── public/
│   └── screenshots/                              # Application screenshots for README
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql               # Core LMS schema, triggers, RLS, Storage
│       └── 0002_rag_pgvector.sql                 # pgvector, document_chunks, hybrid RPC, AI runs
└── src/
    ├── proxy.ts                                  # SSR cookie refresh & protected route guard
    ├── types/
    │   └── database.ts                           # Strict TypeScript domain interfaces
    ├── lib/
    │   ├── auth.ts                               # Session, role guard & ensureUserProfile
    │   ├── utils.ts                              # Formatting & slug helpers
    │   ├── validations.ts                        # Zod schemas for APIs & AI responses
    │   ├── supabase/
    │   │   ├── client.ts                         # Browser Supabase SSR client
    │   │   └── server.ts                         # Server & service-role Supabase clients
    │   ├── documents/
    │   │   └── extract.ts                        # File validation, PDF/DOC/DOCX extraction, chunking
    │   ├── rag/
    │   │   ├── embeddings.ts                     # Gemini 768-dim embedding client
    │   │   ├── indexer.ts                        # Deduplicated chunk & vector indexing
    │   │   ├── retrieval.ts                      # Hybrid semantic + keyword retrieval & sufficiency
    │   │   └── evaluation.ts                     # Precision@K, coverage, duplicate & validity metrics
    │   ├── ai/
    │   │   └── gemini.ts                         # Prompt isolation, Gemini Flash & evidence grounding
    │   ├── quiz/
    │   │   └── assessment.ts                     # Snapshot builder, sanitizer & server grader
    │   └── __tests__/
    │       └── rag.test.ts                       # Vitest unit/integration test suite (13 tests)
    ├── components/
    │   ├── layout/                               # AppShell, AppSidebar, AppHeader
    │   ├── theme/                                # ThemeProvider & ThemeToggle (Dark/Light)
    │   ├── instructor/                           # CourseWorkspace, DocumentManager, AiGenerator, Reviewer, Publisher
    │   ├── student/                              # EnrollButton, LearningActions, QuizRunner
    │   └── ui/                                   # Reusable Dark/Light Aurora UI primitives
    └── app/
        ├── layout.tsx                            # Fonts (Space Grotesk, Inter, Geist Mono) & ThemeProvider
        ├── globals.css                           # Dark & Light Aurora design tokens
        ├── page.tsx                              # Landing page
        ├── login/page.tsx                        # Sign-in page
        ├── register/page.tsx                     # Role-based registration page
        ├── auth/callback/route.ts                # Email confirmation & OAuth/OTP callback
        ├── courses/page.tsx                      # Public & student course discovery
        ├── instructor/                           # Instructor dashboard, course creation, docs, AI & quiz routes
        ├── student/                              # Student dashboard, course learning, quiz attempt, results & progress
        └── api/                                  # Server-side REST API routes
```

---

## Running Tests and Production Build

All scripts are defined in `package.json`:

```bash
# Start development server
npm run dev

# Run unit & integration test suite (Vitest)
npm test

# Run TypeScript type check
npx tsc --noEmit

# Run ESLint
npm run lint

# Build for production
npm run build

# Start production server
npm run start
```

Last verified run in this workspace (`npm test`): **1 test file, 13 tests passed** (`src/lib/__tests__/rag.test.ts`), covering text normalization, page-aware chunking, content hashing, upload magic-byte validation, keyword overlap scoring, retrieval sufficiency guards, evidence grounding, duplicate rejection, evaluation metrics, instructor ownership enforcement, hash-based re-index skipping, and empty-passage failure handling.

---

## Known Limitations

- **Scanned Image-Only PDFs**: `unpdf` extracts embedded text streams only; scanned PDFs without an OCR text layer will fail extraction with a descriptive error.
- **Legacy `.doc` Binary Files**: `.docx` is parsed natively via `mammoth`. Legacy Word 97–2003 `.doc` files use a best-effort printable-run extractor when not formatted as OOXML/RTF.
- **Single-Choice MCQs Only**: Assessments currently support 4-option single-answer multiple-choice questions.
- **Live End-to-End Integration**: Automated tests (`vitest`) validate core RAG, chunking, grounding, metrics, and ownership logic with mocked Supabase clients; live database and Gemini calls require valid `.env.local` credentials and applied SQL migrations.

---

## Future Improvements *(Planned)*

- OCR fallback (e.g., multimodal PDF processing) for scanned lecture handouts.
- Asynchronous background worker queue for large multi-document indexing jobs.
- Additional question formats (multi-select, short answer) and QTI/CSV export.
- Course-level item analysis (per-question difficulty and discrimination metrics) for instructors.
- Expanded end-to-end Playwright test coverage against a seeded Supabase test project.

---

## Submission Information

- **Project Name**: Learnova
- **Project Purpose**: Full-stack AI-powered Learning Management System with `pgvector`-backed Retrieval-Augmented Generation, instructor human-in-the-loop question review, and server-verified timed assessments.
- **Repository URL**: `<your-github-repository-url>`
- **Core Stack**: Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (PostgreSQL, Auth, Private Storage, `pgvector`) · Google Gemini (`gemini-2.5-flash`, `gemini-embedding-001`) · Zod · Vitest
- **Quick Start**: `npm install` → configure `.env.local` → apply `supabase/migrations/0001_initial_schema.sql` & `0002_rag_pgvector.sql` → `npm run dev`
