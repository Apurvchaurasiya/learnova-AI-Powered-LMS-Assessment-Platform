import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getCurrentProfile } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const profile = await getCurrentProfile();
  const dashboardHref =
    profile?.role === "instructor" ? "/instructor" : "/student";

  return (
    <div className="min-h-screen flex flex-col bg-[#09090F] text-[#FAF9FF]">
      <header className="sticky top-0 z-30 border-b border-[#343143] bg-[#09090F]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-heading text-base font-semibold tracking-tight text-[#FAF9FF]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg aurora-gradient text-[#09090F]">
              <BookOpen className="h-4 w-4" />
            </span>
            <span>Learnova</span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link
              href="/courses"
              className="text-sm text-[#C0BDCC] hover:text-[#FAF9FF] px-3 py-1.5 transition-colors"
            >
              Browse Courses
            </Link>
            {profile ? (
              <Link href={dashboardHref}>
                <Button variant="aurora" size="sm">
                  Go to Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link href="/register">
                  <Button variant="aurora" size="sm">
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Editorial Hero */}
        <section className="relative overflow-hidden mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-[540px] rounded-full opacity-20 blur-3xl aurora-gradient"
          />

          <div className="relative max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#343143] bg-[#13131D] px-3.5 py-1 text-xs font-medium text-[#C0BDCC] mb-7">
              <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
              <span>RAG-grounded AI assessment platform</span>
            </div>

            <h1 className="font-heading text-4xl font-semibold tracking-tight text-[#FAF9FF] sm:text-6xl leading-[1.06]">
              Turn course materials into{" "}
              <span className="aurora-text">verified, source-grounded</span>{" "}
              assessments.
            </h1>

            <p className="mt-6 text-base sm:text-lg text-[#C0BDCC] leading-relaxed max-w-2xl">
              Learnova pairs structured course delivery with hybrid pgvector
              retrieval and Gemini Flash. Every generated question is anchored to
              verifiable passages from your PDF and DOCX materials and requires
              instructor approval before students ever see it.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link href="/register">
                <Button variant="aurora" size="lg">
                  Create an account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/courses">
                <Button variant="outline" size="lg">
                  Explore published courses
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Architecture & Workflow */}
        <section className="border-t border-[#343143] bg-[#13131D]/50 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12">
              <span className="text-xs font-mono uppercase tracking-widest text-[#38BDF8]">
                Pipeline
              </span>
              <h2 className="mt-2 font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-[#FAF9FF]">
                Built for academic rigor and assessment integrity
              </h2>
              <p className="mt-2 text-sm text-[#C0BDCC]">
                Two dedicated workspaces—one for instructors authoring grounded
                quizzes, one for students taking timed evaluations.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-[#343143] bg-[#13131D] p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#343143] bg-[#191925] text-[#A78BFA] mb-4">
                  <FileText className="h-5 w-5" />
                </div>
                <h3 className="font-heading text-base font-semibold text-[#FAF9FF]">
                  1. Upload & Index
                </h3>
                <p className="mt-2 text-sm text-[#C0BDCC] leading-relaxed">
                  Upload PDF, DOC, or DOCX syllabi and lecture notes. Server-side
                  parsers extract, normalize, chunk, and embed text into pgvector.
                </p>
              </div>

              <div className="rounded-xl border border-[#343143] bg-[#13131D] p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#343143] bg-[#191925] text-[#EC4899] mb-4">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="font-heading text-base font-semibold text-[#FAF9FF]">
                  2. Grounded AI Review
                </h3>
                <p className="mt-2 text-sm text-[#C0BDCC] leading-relaxed">
                  Hybrid semantic and keyword retrieval feeds Gemini Flash. Zod
                  validation and evidence checks reject unsupported drafts before review.
                </p>
              </div>

              <div className="rounded-xl border border-[#343143] bg-[#13131D] p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#343143] bg-[#191925] text-[#38BDF8] mb-4">
                  <Lock className="h-5 w-5" />
                </div>
                <h3 className="font-heading text-base font-semibold text-[#FAF9FF]">
                  3. Secure Timed Quizzes
                </h3>
                <p className="mt-2 text-sm text-[#C0BDCC] leading-relaxed">
                  Server-randomized question and option order, immutable attempt
                  snapshots, server-enforced deadlines, and authoritative grading.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Role Split */}
        <section className="border-t border-[#343143] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 grid gap-8 md:grid-cols-2">
            <div className="rounded-xl border border-[#343143] bg-[#13131D] p-7">
              <span className="text-xs font-mono uppercase tracking-widest text-[#A78BFA]">
                Instructor Studio
              </span>
              <h3 className="mt-2 font-heading text-xl font-semibold text-[#FAF9FF]">
                Course & Assessment Authoring
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-[#C0BDCC]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#A78BFA] shrink-0 mt-0.5" />
                  <span>Create, publish, and archive courses with material uploads</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#A78BFA] shrink-0 mt-0.5" />
                  <span>Generate difficulty-calibrated MCQs with source citations</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#A78BFA] shrink-0 mt-0.5" />
                  <span>Approve, edit, regenerate, or reject questions before publishing</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#A78BFA] shrink-0 mt-0.5" />
                  <span>Track student enrollments, quiz attempts, and pass rates</span>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#343143] bg-[#13131D] p-7">
              <span className="text-xs font-mono uppercase tracking-widest text-[#38BDF8]">
                Student Workspace
              </span>
              <h3 className="mt-2 font-heading text-xl font-semibold text-[#FAF9FF]">
                Focused Learning & Evaluation
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-[#C0BDCC]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>Discover published courses and enroll in one click</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>Download course materials securely via signed URLs</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>Take timed quizzes with live countdown and question navigation</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>Review instant scores, explanations, and learning progress</span>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#343143] bg-[#09090F] py-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#C0BDCC]">
          <span>Learnova LMS — Next.js, Supabase pgvector & Gemini Flash</span>
          <span className="font-mono">Row Level Security & Server-Side Grading</span>
        </div>
      </footer>
    </div>
  );
}
