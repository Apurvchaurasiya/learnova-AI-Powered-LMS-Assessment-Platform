import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";

function resolveRoleFromMetadata(user: User): UserRole {
  const rawRole = user.user_metadata?.role;
  return rawRole === "instructor" ? "instructor" : "student";
}

function resolveNameFromMetadata(user: User): string {
  const rawName = user.user_metadata?.full_name;
  if (typeof rawName === "string" && rawName.trim().length > 0) {
    return rawName.trim().slice(0, 100);
  }
  const emailPrefix = (user.email ?? "user").split("@")[0];
  return emailPrefix || "Learnova User";
}

/**
 * Ensures a `profiles` row exists for an authenticated Supabase Auth user.
 * Uses the server-side admin client so profile provisioning never silently fails
 * even if the user registered before the DB trigger was installed.
 * Never trusts roles supplied by client request bodies.
 */
export async function ensureUserProfile(user: User): Promise<Profile> {
  const supabase = await createClient();
  const { data: existing, error: selectError } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (selectError) {
    throw new Error(
      `Database error loading user profile: ${selectError.message}`
    );
  }

  if (existing) {
    return existing as Profile;
  }

  const admin = createAdminClient();
  const role = resolveRoleFromMetadata(user);
  const fullName = resolveNameFromMetadata(user);

  const { data: created, error: insertError } = await admin
    .from("profiles")
    .upsert(
      {
        id: user.id,
        email: user.email ?? "",
        full_name: fullName,
        role,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (insertError || !created) {
    throw new Error(
      `Failed to provision user profile: ${insertError?.message ?? "Unknown error"}`
    );
  }

  return created as Profile;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  return ensureUserProfile(user);
}

export async function requireProfile(allowedRole?: UserRole): Promise<Profile> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/login");
  }

  // User is authenticated; ensure profile exists rather than looping back to /login
  const profile = await ensureUserProfile(user);

  if (allowedRole && profile.role !== allowedRole) {
    redirect(profile.role === "instructor" ? "/instructor" : "/student");
  }

  return profile;
}

/**
 * For API route handlers: returns profile or null without redirecting.
 */
export async function getApiAuthProfile(
  requiredRole?: UserRole
): Promise<{ profile: Profile | null; error: string | null; status: number }> {
  try {
    const profile = await getCurrentProfile();
    if (!profile) {
      return {
        profile: null,
        error: "Unauthorized. Please sign in.",
        status: 401,
      };
    }
    if (requiredRole && profile.role !== requiredRole) {
      return {
        profile: null,
        error: `Forbidden. Requires ${requiredRole} role.`,
        status: 403,
      };
    }
    return { profile, error: null, status: 200 };
  } catch (err) {
    return {
      profile: null,
      error: err instanceof Error ? err.message : "Authentication error",
      status: 500,
    };
  }
}
