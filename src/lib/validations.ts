import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  role: z.enum(["instructor", "student"]),
});

export const courseCreateSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000),
  category: z.string().trim().min(2, "Category is required").max(60),
});

export const courseUpdateSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

export const generateQuestionsSchema = z.object({
  courseId: z.string().uuid("Invalid course ID"),
  documentId: z.string().uuid("Invalid document ID"),
  quizId: z.string().uuid("Invalid quiz ID").optional(),
  count: z.coerce.number().int().min(1).max(15),
  difficulty: z.enum(["easy", "medium", "hard"]),
  topicFocus: z.string().trim().max(200).optional(),
  topK: z.coerce.number().int().min(2).max(15).optional(),
});

export const chunkConfigSchema = z.object({
  chunkSize: z.coerce.number().int().min(400).max(4000).default(1200),
  chunkOverlap: z.coerce.number().int().min(0).max(800).default(200),
});

export const questionCreateSchema = z.object({
  courseId: z.string().uuid(),
  quizId: z.string().uuid().nullable().optional(),
  documentId: z.string().uuid().nullable().optional(),
  questionText: z.string().trim().min(5).max(1000),
  options: z.tuple([
    z.string().trim().min(1).max(400),
    z.string().trim().min(1).max(400),
    z.string().trim().min(1).max(400),
    z.string().trim().min(1).max(400),
  ]),
  correctOptionIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(3).max(1000),
  difficulty: z.enum(["easy", "medium", "hard"]),
  sourceEvidence: z.string().trim().min(3).max(1000),
  status: z.enum(["draft", "approved", "rejected"]).optional(),
});

export const questionUpdateSchema = z.object({
  questionText: z.string().trim().min(5).max(1000).optional(),
  options: z
    .tuple([
      z.string().trim().min(1).max(400),
      z.string().trim().min(1).max(400),
      z.string().trim().min(1).max(400),
      z.string().trim().min(1).max(400),
    ])
    .optional(),
  correctOptionIndex: z.number().int().min(0).max(3).optional(),
  explanation: z.string().trim().min(3).max(1000).optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  sourceEvidence: z.string().trim().min(3).max(1000).optional(),
  status: z.enum(["draft", "approved", "rejected"]).optional(),
  quizId: z.string().uuid().nullable().optional(),
});

export const quizCreateSchema = z.object({
  courseId: z.string().uuid(),
  title: z.string().trim().min(3, "Quiz title must be at least 3 characters").max(120),
  description: z.string().trim().max(1000).optional(),
  durationMinutes: z.coerce.number().int().min(1).max(240),
  passingScore: z.coerce.number().int().min(0).max(100),
  shuffleQuestions: z.boolean().default(true),
  shuffleOptions: z.boolean().default(true),
});

export const quizUpdateSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  durationMinutes: z.coerce.number().int().min(1).max(240).optional(),
  passingScore: z.coerce.number().int().min(0).max(100).optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  status: z.enum(["draft", "published", "archived"]).optional(),
});

export const submitAttemptSchema = z.object({
  answers: z.record(
    z.string().uuid(),
    z.number().int().min(0).max(3).nullable()
  ),
});

export const saveAnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionIndex: z.number().int().min(0).max(3).nullable(),
});

export const aiGeneratedQuestionSchema = z.object({
  question: z.string().trim().min(10).max(1000),
  options: z
    .array(z.string().trim().min(1).max(400))
    .length(4, "Exactly 4 answer options are required"),
  correctAnswerIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().min(10).max(1000),
  difficulty: z.enum(["easy", "medium", "hard"]),
  sourceEvidence: z.string().trim().min(10).max(1200),
});

export const aiGenerationResponseSchema = z.object({
  questions: z.array(aiGeneratedQuestionSchema),
});
