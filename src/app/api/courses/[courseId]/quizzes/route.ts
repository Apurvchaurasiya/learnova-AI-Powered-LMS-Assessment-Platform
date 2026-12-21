import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { quizCreateSchema } from "@/lib/validations";

type Params = { params: Promise<{ courseId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { courseId } = await params;
  const { profile, error, status } = await getApiAuthProfile();
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data, error: dbError } = await supabase
    .from("quizzes")
    .select("*")
    .eq("course_id", courseId)
    .order("created_at", { ascending: false });

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ quizzes: data });
}

export async function POST(request: NextRequest, { params }: Params) {
  const { courseId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => null);
  const parsed = quizCreateSchema.safeParse({ ...body, courseId });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid quiz data" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("id, instructor_id")
    .eq("id", courseId)
    .single();

  if (!course || course.instructor_id !== profile.id) {
    return NextResponse.json({ error: "Course not found or forbidden" }, { status: 403 });
  }

  const { data: quiz, error: dbError } = await supabase
    .from("quizzes")
    .insert({
      course_id: courseId,
      instructor_id: profile.id,
      title: parsed.data.title,
      description: parsed.data.description ?? null,
      duration_minutes: parsed.data.durationMinutes,
      passing_score: parsed.data.passingScore,
      shuffle_questions: parsed.data.shuffleQuestions,
      shuffle_options: parsed.data.shuffleOptions,
      status: "draft",
    })
    .select("*")
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ quiz }, { status: 201 });
}
