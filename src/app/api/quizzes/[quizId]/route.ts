import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { quizUpdateSchema } from "@/lib/validations";

type Params = { params: Promise<{ quizId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { quizId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("*")
    .eq("id", quizId)
    .single();

  if (!quiz || quiz.instructor_id !== profile.id) {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }

  const { data: questions } = await supabase
    .from("questions")
    .select("*")
    .eq("quiz_id", quizId)
    .order("created_at", { ascending: true });

  return NextResponse.json({ quiz, questions: questions ?? [] });
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { quizId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => null);
  const parsed = quizUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid quiz update" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("quizzes")
    .select("*")
    .eq("id", quizId)
    .single();

  if (!existing || existing.instructor_id !== profile.id) {
    return NextResponse.json({ error: "Quiz not found or forbidden" }, { status: 404 });
  }

  // Enforce at least 1 approved question before publishing
  if (parsed.data.status === "published") {
    const { count } = await supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("quiz_id", quizId)
      .eq("status", "approved");

    if (!count || count < 1) {
      return NextResponse.json(
        {
          error:
            "Approve at least one question before publishing this quiz.",
        },
        { status: 400 }
      );
    }
  }

  const updatePayload: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updatePayload.title = parsed.data.title;
  if (parsed.data.description !== undefined)
    updatePayload.description = parsed.data.description;
  if (parsed.data.durationMinutes !== undefined)
    updatePayload.duration_minutes = parsed.data.durationMinutes;
  if (parsed.data.passingScore !== undefined)
    updatePayload.passing_score = parsed.data.passingScore;
  if (parsed.data.shuffleQuestions !== undefined)
    updatePayload.shuffle_questions = parsed.data.shuffleQuestions;
  if (parsed.data.shuffleOptions !== undefined)
    updatePayload.shuffle_options = parsed.data.shuffleOptions;
  if (parsed.data.status !== undefined) {
    updatePayload.status = parsed.data.status;
    if (parsed.data.status === "published" && !existing.published_at) {
      updatePayload.published_at = new Date().toISOString();
    }
  }

  const { data: quiz, error: dbError } = await supabase
    .from("quizzes")
    .update(updatePayload)
    .eq("id", quizId)
    .select("*")
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ quiz });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { quizId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("quizzes")
    .select("instructor_id")
    .eq("id", quizId)
    .single();

  if (!existing || existing.instructor_id !== profile.id) {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }

  const { error: dbError } = await supabase
    .from("quizzes")
    .delete()
    .eq("id", quizId);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
