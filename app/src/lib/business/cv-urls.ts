import "server-only";
import { env } from "@/env";

/**
 * Build the public CV URLs from a Resume.bucket_path. Returns null when
 * `bucket_path` is empty, mirroring Forest's "Aucun fichier CV associé"
 * branch.
 *
 * The bucket is `resumes` (or whatever `RESUMES_BUCKET` overrides to). URLs
 * are stable across uploads since the action overwrites at the same path
 * (see Forest's `update-cv-action.ts` and the action's `cacheControl: 0`).
 */
export type CvUrls = {
  view: string;
  download: string;
};

export function buildCvUrls(bucketPath: string | null | undefined): CvUrls | null {
  if (!bucketPath) return null;

  const base = `https://${env.SUPABASE_PROJECT_ID}.supabase.co/storage/v1/object/public/${env.RESUMES_BUCKET}/${bucketPath}`;
  const filename = bucketPath.split("/").pop() ?? "cv";
  const safeFilename = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;

  return {
    view: base,
    download: `${base}?download=${encodeURIComponent(safeFilename)}`,
  };
}
