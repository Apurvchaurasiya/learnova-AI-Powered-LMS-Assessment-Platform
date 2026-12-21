import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ courseId: string }> };

export async function POST(_request: NextRequest, { params }: Params) {
  const { courseId } = await params;
  const { profile, error, status } = await getApiAuthProfile("student");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("id, status")
    .eq("id", courseId)
    .single();

  if (!course || course.status !== "published") {
    return NextResponse.json(
      { error: "Course is not available for enrollment" },
      { status: 404 }
    );
  }

  const { data: existing } = await supabase
    .from("enrollments")
    .select("*")
    .eq("course_id", courseId)
    .eq("student_id", profile.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ enrollment: existing });
  }

  const { data, error: dbError } = await supabase
    .from("enrollments")
    .insert({
      course_id: courseId,
      student_id: profile.id,
      status: "active",
    })
    .select("*")
    .single();

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ enrollment: data }, { status: 201 });
}
