"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { BookOpen, Loader2 } from "lucide-react";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { loginSchema } from "@/lib/validations";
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

type LoginValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const [serverError, setServerError] = useState<string | null>(urlError);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    });

    if (error || !data.user) {
      setServerError(error?.message ?? "Invalid email or password.");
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
          "Signed in, but failed to load your user profile. Please try again."
      );
      return;
    }

    const destination =
      profileJson.profile.role === "instructor" ? "/instructor" : "/student";

    window.location.assign(destination);
  }

  return (
    <Card className="w-full max-w-md border-[#343143] bg-[#13131D]">
      <CardHeader>
        <CardTitle className="text-xl">Sign in to your account</CardTitle>
        <CardDescription>
          Enter your credentials to access your instructor or student workspace.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {serverError && (
            <div className="rounded-lg border border-[#FB7185]/30 bg-[#FB7185]/10 px-3.5 py-2.5 text-sm text-[#FB7185]">
              {serverError}
            </div>
          )}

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
              placeholder="••••••••"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-[#FB7185]">{errors.password.message}</p>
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
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[#C0BDCC]">
          Don&apos;t have an account?{" "}
          <Link
            href="/register"
            className="font-medium text-[#A78BFA] hover:underline"
          >
            Create one
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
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

      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-xl border border-[#343143] bg-[#13131D] p-6 text-sm text-[#C0BDCC]">
            Loading sign-in...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
