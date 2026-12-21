import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { questionUpdateSchema } from "@/lib/validations";

type Params = { params: Promise<{ questionId: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  const { questionId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => null);
  const parsed = questionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid question update" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("questions")
    .select("id, course_id, courses!inner(instructor_id)")
    .eq("id", questionId)
    .single();

  const courseInstructor = (
    existing as unknown as { courses?: { instructor_id: string } } | null
  )?.courses?.instructor_id;

  if (!existing || courseInstructor !== profile.id) {
    return NextResponse.json({ error: "Question not found or forbidden" }, { status: 404 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.questionText !== undefined)
    updates.question_text = parsed.data.questionText;
  if (parsed.data.options !== undefined) updates.options = parsed.data.options;
  if (parsed.data.correctOptionIndex !== undefined)
    updates.correct_option_index = parsed.data.correctOptionIndex;
  if (parsed.data.explanation !== undefined)
    updates.explanation = parsed.data.explanation;
  if (parsed.data.difficulty !== undefined)
    updates.difficulty = parsed.data.difficulty;
  if (parsed.data.sourceEvidence !== undefined)
    updates.source_evidence = parsed.data.sourceEvidence;
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.quizId !== undefined) updates.quiz_id = parsed.data.quizId;

  const { data: question, error: dbError } = await supabase
    .from("questions")
    .update(updates)
    .eq("id", questionId)
    .select("*")
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ question });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { questionId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("questions")
    .select("id, courses!inner(instructor_id)")
    .eq("id", questionId)
    .single();

  const courseInstructor = (
    existing as unknown as { courses?: { instructor_id: string } } | null
  )?.courses?.instructor_id;

  if (!existing || courseInstructor !== profile.id) {
    return NextResponse.json({ error: "Question not found or forbidden" }, { status: 404 });
  }

  const { error: dbError } = await supabase
    .from("questions")
    .delete()
    .eq("id", questionId);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
