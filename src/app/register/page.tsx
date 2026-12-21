"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, Loader2 } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { registerSchema } from "@/lib/validations";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "student",
    },
  });

  const selectedRole = useWatch({ control, name: "role" });

  async function onSubmit(values: RegisterValues) {
    setServerError(null);
    setNotice(null);

    const supabase = createClient();
    const emailRedirectTo = `${window.location.origin}/auth/callback`;

    const { data, error } = await supabase.auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: values.fullName,
          role: values.role,
        },
      },
    });

    if (error) {
      setServerError(error.message);
      return;
    }

    if (!data.session) {
      setNotice(
        "Account created! Check your email to confirm your address, then sign in."
      );
      return;
    }

    const profileRes = await fetch("/api/auth/profile", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });
    const profileJson = await profileRes.json().catch(() => ({}));
    if (!profileRes.ok || !profileJson.profile) {
      setServerError(
        profileJson.error ??
          "Account created, but profile initialization failed. Please try signing in."
      );
      return;
    }

    const destination =
      profileJson.profile.role === "instructor" ? "/instructor" : "/student";
    window.location.assign(destination);
  }

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#09090F] px-4 py-12">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <Link
        href="/"
        className="mb-7 flex items-center gap-2.5 font-heading text-base font-semibold tracking-tight text-[#FAF9FF]"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-lg aurora-gradient text-[#09090F]">
          <BookOpen className="h-4 w-4" />
        </span>
        <span>Learnova</span>
      </Link>

      <Card className="w-full max-w-md border-[#343143] bg-[#13131D]">
        <CardHeader>
          <CardTitle className="text-xl">Create your Learnova account</CardTitle>
          <CardDescription>
            Choose your role to get started as an instructor or student.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <div className="rounded-lg border border-[#FB7185]/30 bg-[#FB7185]/10 px-3.5 py-2.5 text-sm text-[#FB7185]">
                {serverError}
              </div>
            )}
            {notice && (
              <div className="rounded-lg border border-[#34D399]/30 bg-[#34D399]/10 px-3.5 py-2.5 text-sm text-[#34D399]">
                {notice}
              </div>
            )}

            <div className="space-y-1.5">
              <Label>I am joining as</Label>
              <div className="grid grid-cols-2 gap-2.5">
                {(["student", "instructor"] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setValue("role", role)}
                    className={cn(
                      "rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer",
                      selectedRole === role
                        ? "border-[#A78BFA] bg-[#A78BFA]/10 text-[#FAF9FF]"
                        : "border-[#343143] bg-[#191925] text-[#C0BDCC] hover:border-[#4A4660] hover:text-[#FAF9FF]"
                    )}
                  >
                    <div className="font-heading font-medium capitalize">
                      {role}
                    </div>
                    <div className="text-xs text-[#C0BDCC]">
                      {role === "instructor"
                        ? "Create courses & quizzes"
                        : "Enroll & take quizzes"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fullName">Full name</Label>
              <Input
                id="fullName"
                placeholder="Dr. Elena Vance"
                {...register("fullName")}
              />
              {errors.fullName && (
                <p className="text-xs text-[#FB7185]">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@university.edu"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-[#FB7185]">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Minimum 8 characters"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs text-[#FB7185]">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="aurora"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                "Create account"
              )}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-[#C0BDCC]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-[#A78BFA] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
