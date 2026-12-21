import { NextRequest, NextResponse } from "next/server";
import { getApiAuthProfile } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ courseId: string; documentId: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  const { courseId, documentId } = await params;
  const { profile, error, status } = await getApiAuthProfile();
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("course_documents")
    .select("id, course_id, file_path, file_name")
    .eq("id", documentId)
    .eq("course_id", courseId)
    .single();

  if (!doc) {
    return NextResponse.json(
      { error: "Document not found or access denied" },
      { status: 404 }
    );
  }

  const admin = createAdminClient();
  const { data: signed, error: signError } = await admin.storage
    .from("course-materials")
    .createSignedUrl(doc.file_path, 300);

  if (signError || !signed) {
    return NextResponse.json(
      { error: signError?.message ?? "Failed to generate signed URL" },
      { status: 500 }
    );
  }

  return NextResponse.json({ url: signed.signedUrl, fileName: doc.file_name });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { courseId, documentId } = await params;
  const { profile, error, status } = await getApiAuthProfile("instructor");
  if (!profile) {
    return NextResponse.json({ error }, { status });
  }

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("course_documents")
    .select("id, instructor_id, file_path")
    .eq("id", documentId)
    .eq("course_id", courseId)
    .single();

  if (!doc) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }
  if (doc.instructor_id !== profile.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const admin = createAdminClient();
  await admin.storage.from("course-materials").remove([doc.file_path]);

  const { error: dbError } = await supabase
    .from("course_documents")
    .delete()
    .eq("id", documentId);

  if (dbError) {
    return NextResponse.json({ error: dbError.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
