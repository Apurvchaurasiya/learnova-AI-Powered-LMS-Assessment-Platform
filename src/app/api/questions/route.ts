import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { questionCreateSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => null);
  const parsed = questionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid question data" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", parsed.data.courseId)
    .single();

  if (!course || course.instructor_id !== profile.id) {
    return NextResponse.json({ error: "Course not found or forbidden" }, { status: 403 });
  }

  const { data: question, error: dbError } = await supabase
    .from("questions")
    .insert({
      course_id: parsed.data.courseId,
      quiz_id: parsed.data.quizId ?? null,
      document_id: parsed.data.documentId ?? null,
      question_text: parsed.data.questionText,
      options: parsed.data.options,
      correct_option_index: parsed.data.correctOptionIndex,
      explanation: parsed.data.explanation,
      difficulty: parsed.data.difficulty,
      source_evidence: parsed.data.sourceEvidence,
      status: parsed.data.status ?? "approved",
      ai_generated: false,
    })
    .select("*")
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ question }, { status: 201 });
}
