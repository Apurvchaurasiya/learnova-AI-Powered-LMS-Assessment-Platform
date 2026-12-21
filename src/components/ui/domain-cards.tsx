import * as React from "react";
import { FileText, Clock } from "lucide-react";
import { cn, formatBytes, formatDate } from "@/lib/utils";
import type { CourseDocument, Quiz } from "@/types/database";
import { Badge } from "@/components/ui/badge";

export function CourseCard({
  category,
  title,
  description,
  instructorName,
  statusBadge,
  footer,
  className,
}: {
  category: string;
  title: string;
  description: string;
  instructorName?: string;
  statusBadge?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between rounded-xl border border-[#343143] bg-[#13131D] p-5 shadow-[0_4px_24px_rgba(0,0,0,0.28)] transition-all hover:border-[#A78BFA]/50 hover:bg-[#191925]/80",
        className
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <Badge variant="indigo">{category}</Badge>
          {statusBadge}
        </div>
        <h3 className="font-heading text-base font-semibold tracking-tight text-[#FAF9FF]">
          {title}
        </h3>
        <p className="mt-2 text-sm text-[#C0BDCC] line-clamp-3 leading-relaxed">
          {description}
        </p>
      </div>

      <div className="mt-5 pt-4 border-t border-[#343143] space-y-3">
        {instructorName && (
          <div className="text-xs text-[#C0BDCC]">
            Instructor:{" "}
            <span className="font-medium text-[#FAF9FF]">{instructorName}</span>
          </div>
        )}
        {footer}
      </div>
    </div>
  );
}

export function DocumentCard({
  document,
  actions,
}: {
  document: Pick<
    CourseDocument,
    | "file_name"
    | "file_size"
    | "status"
    | "chunk_count"
    | "created_at"
    | "error_message"
    | "indexing_status"
    | "indexing_error"
  >;
  actions?: React.ReactNode;
}) {
  const idxStatus = document.indexing_status ?? "pending";

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#191925]/60">
      <div className="flex items-start gap-3 min-w-0">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#3E3A52] bg-[#191925] text-[#A78BFA]">
          <FileText className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-[#FAF9FF] truncate">
              {document.file_name}
            </span>
            <Badge
              variant={
                document.status === "extracted"
                  ? "success"
                  : document.status === "failed"
                  ? "danger"
                  : "warning"
              }
            >
              {document.status}
            </Badge>
            {document.status === "extracted" && (
              <Badge
                variant={
                  idxStatus === "indexed"
                    ? "indigo"
                    : idxStatus === "failed"
                    ? "danger"
                    : "warning"
                }
              >
                RAG: {idxStatus}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs font-mono text-[#C0BDCC]">
            {formatBytes(document.file_size)} · {document.chunk_count} chunks ·{" "}
            {formatDate(document.created_at)}
          </p>
          {(document.error_message || document.indexing_error) && (
            <p className="mt-1 text-xs text-[#FDA4AF]">
              {document.error_message || document.indexing_error}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function QuizCard({
  quiz,
  actions,
}: {
  quiz: Pick<
    Quiz,
    "title" | "description" | "duration_minutes" | "passing_score" | "status"
  >;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#191925]/60">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-heading text-sm font-semibold text-[#FAF9FF]">
            {quiz.title}
          </span>
          <Badge
            variant={
              quiz.status === "published"
                ? "success"
                : quiz.status === "archived"
                ? "warning"
                : "default"
            }
          >
            {quiz.status}
          </Badge>
        </div>
        {quiz.description && (
          <p className="mt-1 text-xs text-[#C0BDCC] line-clamp-1">
            {quiz.description}
          </p>
        )}
        <p className="mt-1.5 inline-flex items-center gap-2 text-xs font-mono text-[#C0BDCC]">
          <Clock className="h-3.5 w-3.5 text-[#38BDF8]" />
          <span>{quiz.duration_minutes} min</span>
          <span>·</span>
          <span>Pass {quiz.passing_score}%</span>
        </p>
      </div>

      {actions && (
        <div className="flex items-center gap-2 shrink-0">{actions}</div>
      )}
    </div>
  );
}
