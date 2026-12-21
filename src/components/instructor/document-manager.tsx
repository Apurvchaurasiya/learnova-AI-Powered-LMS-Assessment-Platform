"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type { CourseDocument } from "@/types/database";
import { Button, IconButton } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DocumentCard } from "@/components/ui/domain-cards";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Toast } from "@/components/ui/toast";

interface DocumentManagerProps {
  courseId: string;
  initialDocuments: CourseDocument[];
}

export function DocumentManager({
  courseId,
  initialDocuments,
}: DocumentManagerProps) {
  const [documents, setDocuments] = useState<CourseDocument[]>(initialDocuments);
  const [uploading, setUploading] = useState(false);
  const [reindexingId, setReindexingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setNotice(null);

    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`/api/courses/${courseId}/documents`, {
      method: "POST",
      body: formData,
    });

    const json = await res.json().catch(() => ({}));
    setUploading(false);
    e.target.value = "";

    if (!res.ok) {
      setError(json.error ?? "Upload or extraction failed.");
      if (json.document) {
        setDocuments((prev) => [json.document, ...prev]);
      }
      return;
    }

    setDocuments((prev) => [json.document, ...prev]);
    if (json.indexing?.status === "failed") {
      setError(
        `Text extracted (${json.stats?.wordCount ?? 0} words), but embedding indexing failed: ${json.indexing.error}`
      );
    } else {
      setNotice(
        `Uploaded, extracted ${json.stats?.wordCount ?? 0} words across ${json.stats?.chunkCount ?? 1} chunks, and indexed for RAG retrieval.`
      );
    }
  }

  async function handleReindex(documentId: string) {
    setReindexingId(documentId);
    setError(null);
    setNotice(null);

    const res = await fetch(
      `/api/courses/${courseId}/documents/${documentId}/index`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      }
    );

    const json = await res.json().catch(() => ({}));
    setReindexingId(null);

    if (json.document) {
      setDocuments((prev) =>
        prev.map((d) => (d.id === documentId ? json.document : d))
      );
    }

    if (!res.ok) {
      setError(json.error ?? "Re-indexing failed.");
      return;
    }

    setNotice(
      `Document indexed (${json.indexing?.chunkCount ?? 0} chunks embedded).`
    );
  }

  async function handleDownload(documentId: string) {
    const res = await fetch(`/api/courses/${courseId}/documents/${documentId}`);
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.url) {
      window.open(json.url, "_blank", "noopener,noreferrer");
    }
  }

  async function handleDelete(documentId: string) {
    const res = await fetch(`/api/courses/${courseId}/documents/${documentId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setDocuments((prev) => prev.filter((d) => d.id !== documentId));
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Upload Course Material</CardTitle>
          <CardDescription>
            Supported formats: PDF, DOC, and DOCX (maximum 15 MB). Text is
            extracted, normalized, chunked, and embedded into pgvector on the
            server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <ErrorState message={error} />}
          {notice && <Toast message={notice} variant="success" />}

          <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#454159] bg-[#191925]/50 px-6 py-12 text-center hover:border-[#A78BFA] hover:bg-[#191925] transition-colors cursor-pointer">
            {uploading ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-[#A78BFA] mb-2.5" />
                <span className="font-heading text-sm font-medium text-[#FAF9FF]">
                  Uploading, extracting, and indexing embeddings...
                </span>
              </>
            ) : (
              <>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-[#343143] bg-[#13131D] text-[#A78BFA]">
                  <Upload className="h-5 w-5" />
                </div>
                <span className="font-heading text-sm font-medium text-[#FAF9FF]">
                  Click to select a PDF, DOC, or DOCX file
                </span>
                <span className="mt-1 text-xs text-[#C0BDCC]">
                  Stored privately in Supabase Storage with signed URL access
                </span>
              </>
            )}
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              disabled={uploading}
              onChange={handleFileUpload}
            />
          </label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-[#343143] pb-4">
          <CardTitle>Uploaded Materials ({documents.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {documents.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No documents uploaded yet"
              description="Upload a lecture PDF or DOCX above to extract text and index embeddings."
            />
          ) : (
            <div className="divide-y divide-[#343143]">
              {documents.map((doc) => {
                const isReindexing = reindexingId === doc.id;
                return (
                  <DocumentCard
                    key={doc.id}
                    document={doc}
                    actions={
                      <>
                        {doc.status === "extracted" && (
                          <>
                            <IconButton
                              disabled={isReindexing}
                              onClick={() => handleReindex(doc.id)}
                              title="Re-index embeddings"
                            >
                              <RefreshCw
                                className={`h-4 w-4 ${
                                  isReindexing ? "animate-spin text-[#A78BFA]" : ""
                                }`}
                              />
                            </IconButton>
                            <Link
                              href={`/instructor/courses/${courseId}/generate?doc=${doc.id}`}
                            >
                              <Button size="sm" variant="outline">
                                <Sparkles className="h-3.5 w-3.5 text-[#A78BFA]" />
                                Generate MCQs
                              </Button>
                            </Link>
                          </>
                        )}
                        <IconButton
                          onClick={() => handleDownload(doc.id)}
                          title="Download via signed URL"
                        >
                          <Download className="h-4 w-4" />
                        </IconButton>
                        <IconButton
                          onClick={() => handleDelete(doc.id)}
                          title="Delete document"
                          className="text-[#FB7185] hover:text-[#FB7185] hover:bg-[#FB7185]/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </IconButton>
                      </>
                    }
                  />
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
