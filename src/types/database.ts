export type UserRole = "instructor" | "student";
export type CourseStatus = "draft" | "published" | "archived";
export type DocumentStatus = "uploaded" | "extracting" | "extracted" | "failed";
export type IndexingStatus = "pending" | "indexing" | "indexed" | "failed";
export type EnrollmentStatus = "active" | "completed";
export type QuizStatus = "draft" | "published" | "archived";
export type QuestionStatus = "draft" | "approved" | "rejected";
export type QuestionDifficulty = "easy" | "medium" | "hard";
export type AttemptStatus = "in_progress" | "submitted" | "expired";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  instructor_id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  status: CourseStatus;
  created_at: string;
  updated_at: string;
}

export interface CourseWithInstructor extends Course {
  instructor?: Pick<Profile, "id" | "full_name" | "email" | "bio">;
}

export interface CourseDocument {
  id: string;
  course_id: string;
  instructor_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  status: DocumentStatus;
  extracted_text: string | null;
  chunk_count: number;
  error_message: string | null;
  content_hash?: string | null;
  indexing_status?: IndexingStatus;
  indexed_at?: string | null;
  indexing_error?: string | null;
  embedding_model?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentChunk {
  id: string;
  document_id: string;
  course_id: string;
  instructor_id: string;
  chunk_index: number;
  page_number: number | null;
  content: string;
  token_estimate: number;
  created_at: string;
}

export interface RetrievedPassage {
  id: string;
  document_id: string;
  chunk_index: number;
  page_number: number | null;
  content: string;
  semantic_score: number;
  keyword_score: number;
  combined_score: number;
}

export interface RagEvaluationMetrics {
  precisionAtK: number;
  evidenceCoverage: number;
  duplicateRate: number;
  questionValidity: number;
  latencyMs: number;
  retrievedChunkCount: number;
}

export interface Enrollment {
  id: string;
  course_id: string;
  student_id: string;
  status: EnrollmentStatus;
  enrolled_at: string;
  completed_at: string | null;
}

export interface Quiz {
  id: string;
  course_id: string;
  instructor_id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  passing_score: number;
  status: QuizStatus;
  shuffle_questions: boolean;
  shuffle_options: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  quiz_id: string | null;
  course_id: string;
  document_id: string | null;
  question_text: string;
  options: [string, string, string, string];
  correct_option_index: number;
  explanation: string;
  difficulty: QuestionDifficulty;
  source_evidence: string;
  source_chunk_id?: string | null;
  page_number?: number | null;
  status: QuestionStatus;
  ai_generated: boolean;
  created_at: string;
  updated_at: string;
}

export interface AttemptSnapshotQuestion {
  question_id: string;
  question_text: string;
  options: string[];
  /**
   * Maps displayed option index (0..3) -> original option index (0..3) in questions.options.
   * Stored server-side in quiz_attempts.snapshot; never exposed to the student client during active attempt.
   */
  option_permutation: number[];
}

export interface AttemptSnapshot {
  questions: AttemptSnapshotQuestion[];
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  student_id: string;
  status: AttemptStatus;
  snapshot: AttemptSnapshot;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  score: number | null;
  max_score: number;
  percentage: number | null;
  passed: boolean | null;
  created_at: string;
}

export interface AttemptAnswer {
  id: string;
  attempt_id: string;
  question_id: string;
  selected_option_index: number | null;
  is_correct: boolean | null;
  answered_at: string;
}

export interface SanitizedAttemptQuestion {
  question_id: string;
  question_text: string;
  options: string[];
}
