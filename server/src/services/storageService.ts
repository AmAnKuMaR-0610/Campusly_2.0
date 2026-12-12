import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { env } from "../config/env";
import { HttpError } from "../utils/httpError";

const LOCAL_UPLOAD_ROOT = path.resolve(process.cwd(), "uploads");
export const LOCAL_POSTERS_DIR = path.join(LOCAL_UPLOAD_ROOT, "posters");
const LOCAL_CERTS_DIR = path.join(LOCAL_UPLOAD_ROOT, "certificates");

let supabaseClient: SupabaseClient | null = null;
let warnedLocalFallback = false;

function getSupabase(): SupabaseClient | null {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    if (!warnedLocalFallback) {
      warnedLocalFallback = true;
      console.warn(
        "[storage] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured; using local disk fallback in server/uploads/"
      );
    }
    return null;
  }
  if (!supabaseClient) {
    supabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
}

export type DetectedFile = { ext: "jpg" | "png" | "webp" | "pdf"; mime: string };

/** Inspects actual file header magic bytes (never trusts client MIME or filename). */
export function detectFileType(buf: Buffer): DetectedFile | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  // PDF: %PDF-
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { ext: "pdf", mime: "application/pdf" };
  }
  return null;
}

export function validateImageUpload(file: Express.Multer.File, maxBytes = 2 * 1024 * 1024): DetectedFile {
  if (file.size > maxBytes) {
    throw new HttpError(413, "File is too large. Maximum size is 2 MB.");
  }
  const detected = detectFileType(file.buffer);
  if (!detected || detected.ext === "pdf") {
    throw new HttpError(400, "Invalid image file. Only JPG, PNG, or WebP images are allowed.");
  }
  return detected;
}

export function validateCertificateUpload(file: Express.Multer.File, maxBytes = 2 * 1024 * 1024): DetectedFile {
  if (file.size > maxBytes) {
    throw new HttpError(413, "File is too large. Maximum size is 2 MB.");
  }
  const detected = detectFileType(file.buffer);
  if (!detected || detected.ext === "webp") {
    throw new HttpError(400, "Invalid certificate file. Only PDF, JPG, or PNG files are allowed.");
  }
  return detected;
}

/** Uploads a public image (event poster or stall photo) and returns a browser-accessible URL. */
export async function uploadPublicImage(
  folder: "events" | "stalls",
  file: Express.Multer.File
): Promise<{ url: string; mime: string }> {
  const detected = validateImageUpload(file, 2 * 1024 * 1024);
  const key = `${folder}/${Date.now()}-${crypto.randomUUID()}.${detected.ext}`;
  const sb = getSupabase();

  if (sb) {
    const { error } = await sb.storage
      .from(env.SUPABASE_POSTERS_BUCKET)
      .upload(key, file.buffer, { contentType: detected.mime, upsert: false });
    if (error) throw new HttpError(502, `Storage upload failed: ${error.message}`);
    const { data } = sb.storage.from(env.SUPABASE_POSTERS_BUCKET).getPublicUrl(key);
    return { url: data.publicUrl, mime: detected.mime };
  }

  const dest = path.join(LOCAL_POSTERS_DIR, key);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, file.buffer);
  return { url: `/uploads/posters/${key}`, mime: detected.mime };
}

/** Uploads a private certificate proof and returns the storage object key (stored in DB). */
export async function uploadPrivateCertificate(
  userId: string,
  file: Express.Multer.File
): Promise<{ storageKey: string; mime: string }> {
  const detected = validateCertificateUpload(file, 2 * 1024 * 1024);
  const key = `${userId}/${Date.now()}-${crypto.randomUUID()}.${detected.ext}`;
  const sb = getSupabase();

  if (sb) {
    const { error } = await sb.storage
      .from(env.SUPABASE_CERTS_BUCKET)
      .upload(key, file.buffer, { contentType: detected.mime, upsert: false });
    if (error) throw new HttpError(502, `Certificate upload failed: ${error.message}`);
    return { storageKey: `supabase:${key}`, mime: detected.mime };
  }

  const dest = path.join(LOCAL_CERTS_DIR, key);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, file.buffer);
  return { storageKey: `local:${key}`, mime: detected.mime };
}

/** Resolves a private certificate proof into either a Supabase signed URL or a local file buffer. */
export async function resolvePrivateCertificate(
  storageKey: string
): Promise<{ mode: "signedUrl"; url: string } | { mode: "buffer"; buffer: Buffer; filename: string }> {
  if (storageKey.startsWith("supabase:")) {
    const sb = getSupabase();
    if (!sb) throw new HttpError(500, "Supabase Storage credentials are missing to sign proof URL");
    const objectKey = storageKey.slice("supabase:".length);
    const { data, error } = await sb.storage
      .from(env.SUPABASE_CERTS_BUCKET)
      .createSignedUrl(objectKey, 300);
    if (error || !data?.signedUrl) {
      throw new HttpError(502, `Failed to sign proof URL: ${error?.message ?? "Unknown error"}`);
    }
    return { mode: "signedUrl", url: data.signedUrl };
  }

  if (storageKey.startsWith("local:")) {
    const rel = storageKey.slice("local:".length);
    const resolved = path.resolve(LOCAL_CERTS_DIR, rel);
    if (!resolved.startsWith(LOCAL_CERTS_DIR)) throw new HttpError(400, "Invalid proof path");
    try {
      const buffer = await fs.readFile(resolved);
      return { mode: "buffer", buffer, filename: path.basename(resolved) };
    } catch {
      throw new HttpError(404, "Proof file not found on disk");
    }
  }

  // Legacy external URL fallback if any
  return { mode: "signedUrl", url: storageKey };
}

// Remove only keys created by our upload handlers, after the database write succeeds.
export async function removeStoredFile(value: string | null, folder: "events" | "stalls" | "certificates") {
  if (!value) return;
  const privateFile = folder === "certificates";
  const bucket = privateFile ? env.SUPABASE_CERTS_BUCKET : env.SUPABASE_POSTERS_BUCKET;
  const localPrefix = privateFile ? "local:" : "/uploads/posters/";
  const remotePrefix = privateFile ? "supabase:" : `${env.SUPABASE_URL?.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/`;
  const local = value.startsWith(localPrefix);
  if (!local && !value.startsWith(remotePrefix)) return;
  const key = value.slice((local ? localPrefix : remotePrefix).length);
  if (!/^[a-zA-Z0-9_-]+\/\d+-[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(key)) return;
  if (!privateFile && !key.startsWith(folder + "/")) return;
  try {
    if (local) {
      await fs.rm(path.join(privateFile ? LOCAL_CERTS_DIR : LOCAL_POSTERS_DIR, key), { force: true });
    } else {
      const sb = getSupabase();
      if (!sb) throw new Error("Storage unavailable");
      const { error } = await sb.storage.from(bucket).remove([key]);
      if (error) throw error;
    }
  } catch (error) {
    console.error("Storage cleanup failed", error);
  }
}
