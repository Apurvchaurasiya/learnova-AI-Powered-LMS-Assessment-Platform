"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { z } from "zod";
import { courseCreateSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ErrorState } from "@/components/ui/states";
import { Textarea } from "@/components/ui/textarea";

type CourseCreateValues = z.infer<typeof courseCreateSchema>;

export function CourseCreateForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CourseCreateValues>({
    resolver: zodResolver(courseCreateSchema),
    defaultValues: {
      category: "Computer Science",
    },
  });

  async function onSubmit(values: CourseCreateValues) {
    setServerError(null);
    const res = await fetch("/api/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setServerError(json.error ?? "Failed to create course.");
      return;
    }

    router.push(`/instructor/courses/${json.course.id}`);
    router.refresh();
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {serverError && <ErrorState message={serverError} />}

          <div className="space-y-1.5">
            <Label htmlFor="title">Course title</Label>
            <Input
              id="title"
              placeholder="e.g., Distributed Systems & Consensus"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-[#FB7185]">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              placeholder="e.g., Computer Science, Biology, Economics"
              {...register("category")}
            />
            {errors.category && (
              <p className="text-xs text-[#FB7185]">
                {errors.category.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Course description</Label>
            <Textarea
              id="description"
              rows={4}
              placeholder="Describe what students will learn and what topics the assessments cover..."
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-[#FB7185]">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link href="/instructor">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button type="submit" variant="aurora" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Course"
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
