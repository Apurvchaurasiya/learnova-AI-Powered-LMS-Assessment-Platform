import crypto from "node:crypto";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export const MAX_DOCUMENT_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_DOCUMENT_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);

export const ALLOWED_DOCUMENT_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export interface PageText {
  pageNumber: number | null;
  text: string;
}

export interface ChunkRecord {
  chunkIndex: number;
  pageNumber: number | null;
  content: string;
  tokenEstimate: number;
}

export interface ExtractionOptions {
  chunkSize?: number;
  chunkOverlap?: number;
}

export interface ExtractionResult {
  text: string;
  chunks: string[];
  chunkRecords: ChunkRecord[];
  contentHash: string;
  characterCount: number;
  wordCount: number;
}

export function getFileExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : "";
}

export function computeContentHash(text: string): string {
  return crypto.createHash("sha256").update(text, "utf8").digest("hex");
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export function validateUploadedDocument(
  fileName: string,
  mimeType: string,
  size: number,
  buffer: Buffer
): { valid: true; extension: string } | { valid: false; error: string } {
  if (size <= 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }
  if (size > MAX_DOCUMENT_SIZE_BYTES) {
    return {
      valid: false,
      error: "File exceeds the 15 MB maximum upload limit.",
    };
  }

  const ext = getFileExtension(fileName);
  if (!ALLOWED_DOCUMENT_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      error: "Unsupported file extension. Allowed types: .pdf, .doc, .docx.",
    };
  }

  if (mimeType && !ALLOWED_DOCUMENT_MIMES.has(mimeType)) {
    return {
      valid: false,
      error: "Unsupported MIME type. Allowed types: PDF, DOC, and DOCX.",
    };
  }

  // Magic-byte signature verification
  if (ext === ".pdf") {
    const header = buffer.subarray(0, 5).toString("ascii");
    if (header !== "%PDF-") {
      return {
        valid: false,
        error: "File content does not match a valid PDF header.",
      };
    }
  } else if (ext === ".docx") {
    const isZip =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04;
    if (!isZip) {
      return {
        valid: false,
        error: "File content does not match a valid DOCX archive.",
      };
    }
  } else if (ext === ".doc") {
    const isOle2 =
      buffer.length >= 8 &&
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0;
    const isRtf = buffer.subarray(0, 5).toString("ascii") === "{\\rtf";
    const isZip =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04;
    if (!isOle2 && !isRtf && !isZip) {
      return {
        valid: false,
        error: "File content does not match a valid DOC document.",
      };
    }
  }

  return { valid: true, extension: ext };
}

export function normalizeText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]/g, " ")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

export function chunkText(
  text: string,
  maxChars = 1200,
  overlapChars = 200
): string[] {
  if (!text) return [];
  const safeMax = Math.max(200, maxChars);
  const safeOverlap = Math.min(Math.max(0, overlapChars), Math.floor(safeMax / 2));

  if (text.length <= safeMax) return [text];

  const chunks: string[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + safeMax, text.length);

    if (end < text.length) {
      const paragraphBreak = text.lastIndexOf("\n\n", end);
      const sentenceBreak = text.lastIndexOf(". ", end);
      if (paragraphBreak > start + safeMax * 0.5) {
        end = paragraphBreak;
      } else if (sentenceBreak > start + safeMax * 0.5) {
        end = sentenceBreak + 1;
      }
    }

    const slice = text.slice(start, end).trim();
    if (slice.length > 0) {
      chunks.push(slice);
    }

    if (end >= text.length) break;
    start = Math.max(end - safeOverlap, start + 1);
  }

  return chunks;
}

/**
 * Splits page-tagged text into ChunkRecords while preserving page numbers.
 */
export function buildChunkRecordsFromPages(
  pages: PageText[],
  options: ExtractionOptions = {}
): ChunkRecord[] {
  const chunkSize = options.chunkSize ?? 1200;
  const chunkOverlap = options.chunkOverlap ?? 200;

  const records: ChunkRecord[] = [];
  let chunkIndex = 0;

  for (const page of pages) {
    const cleaned = normalizeText(page.text);
    if (!cleaned) continue;

    const pieces = chunkText(cleaned, chunkSize, chunkOverlap);
    for (const piece of pieces) {
      records.push({
        chunkIndex,
        pageNumber: page.pageNumber,
        content: piece,
        tokenEstimate: estimateTokens(piece),
      });
      chunkIndex += 1;
    }
  }

  return records;
}

function extractPrintableTextFromLegacyDoc(buffer: Buffer): string {
  if (buffer.subarray(0, 5).toString("ascii") === "{\\rtf") {
    const raw = buffer.toString("latin1");
    return raw
      .replace(/\\[a-z]+\d*\s?/gi, " ")
      .replace(/[{}]/g, " ")
      .replace(/\s+/g, " ");
  }

  const utf16Matches = buffer
    .toString("utf16le")
    .match(/[\u0020-\u007E\n\r]{12,}/g);
  const asciiMatches = buffer
    .toString("latin1")
    .match(/[A-Za-z0-9.,;:'"?!()\-\s]{16,}/g);

  return [...(utf16Matches ?? []), ...(asciiMatches ?? [])]
    .filter((segment) => /[a-zA-Z]{3,}/.test(segment))
    .join("\n");
}

export async function extractDocumentText(
  buffer: Buffer,
  fileName: string,
  options: ExtractionOptions = {}
): Promise<ExtractionResult> {
  const ext = getFileExtension(fileName);
  const pages: PageText[] = [];

  if (ext === ".pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const result = await extractText(pdf, { mergePages: false });
    const pageTexts = Array.isArray(result.text)
      ? result.text
      : [String(result.text ?? "")];

    pageTexts.forEach((pageText, idx) => {
      const normalizedPage = normalizeText(pageText);
      if (normalizedPage) {
        pages.push({ pageNumber: idx + 1, text: normalizedPage });
      }
    });
  } else if (ext === ".docx") {
    const result = await mammoth.extractRawText({ buffer });
    const normalized = normalizeText(result.value);
    if (normalized) {
      pages.push({ pageNumber: null, text: normalized });
    }
  } else if (ext === ".doc") {
    let rawText = "";
    try {
      const result = await mammoth.extractRawText({ buffer });
      rawText = result.value;
    } catch {
      rawText = extractPrintableTextFromLegacyDoc(buffer);
    }
    const normalized = normalizeText(rawText);
    if (normalized) {
      pages.push({ pageNumber: null, text: normalized });
    }
  } else {
    throw new Error("Unsupported document format.");
  }

  const fullText = normalizeText(pages.map((p) => p.text).join("\n\n"));
  if (fullText.length < 40) {
    throw new Error(
      "Could not extract sufficient readable text from this document. Scanned image-only PDFs or encrypted files are not supported."
    );
  }

  const chunkRecords = buildChunkRecordsFromPages(pages, options);
  const chunks = chunkRecords.map((r) => r.content);
  const wordCount = fullText.split(/\s+/).filter(Boolean).length;

  return {
    text: fullText,
    chunks,
    chunkRecords,
    contentHash: computeContentHash(fullText),
    characterCount: fullText.length,
    wordCount,
  };
}
