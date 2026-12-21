import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/utils";
import { courseCreateSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const scope = request.nextUrl.searchParams.get("scope");

  if (scope === "instructor") {
    const { profile, error, status } = await getApiAuthProfile("instructor");
    if (!profile) {
      return NextResponse.json({ error }, { status });
    }
    const { data, error: dbError } = await supabase
      .from("courses")
      .select("*")
      .eq("instructor_id", profile.id)
      .order("created_at", { ascending: false });

    if (dbError) {
      return NextResponse.json({ error: dbError.message }, { status: 500 });
    }
    return NextResponse.json({ courses: data });
  }

  const { data, error } = await supabase
    .from("courses")
    .select(
      `
      *,
      instructor:profiles!courses_instructor_id_fkey(id, full_name, email, bio)
    `
    )
    .eq("status", "published")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ courses: data });
}

export async function POST(request: NextRequest) {
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const body = await request.json().catch(() => null);
  const parsed = courseCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid course data" },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data, error: dbError } = await supabase
    .from("courses")
    .insert({
      instructor_id: profile.id,
      title: parsed.data.title,
      slug: slugify(parsed.data.title),
      description: parsed.data.description,
      category: parsed.data.category,
      status: "draft",
    })
    .select("*")
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ course: data }, { status: 201 });
}
