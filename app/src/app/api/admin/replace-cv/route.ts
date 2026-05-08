import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { env } from "@/env";
import createAdminClient from "@/clients/supabase/admin";

const MAX_BYTES = 20 * 1024 * 1024;
const ACCEPT = "application/pdf";

const formSchema = z.object({
  bucketPath: z.string().min(1),
});

export async function POST(request: Request) {
  // Layered auth: layout-level requireAdmin redirects unauth/non-allowlist
  // visitors before they reach a page; route handlers don't share that layout
  // so we re-check here.
  await requireAdmin();

  const form = await request.formData();
  const bucketPath = form.get("bucketPath");
  const parsed = formSchema.safeParse({ bucketPath });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "bucket_path manquant" },
      { status: 400 },
    );
  }

  const file = form.get("cv");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Fichier CV manquant" },
      { status: 400 },
    );
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Fichier trop volumineux (max 20 Mo)" },
      { status: 413 },
    );
  }

  if (file.type && file.type !== ACCEPT) {
    return NextResponse.json(
      { error: "Le fichier doit être un PDF" },
      { status: 415 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const supabase = createAdminClient();

  const { error } = await supabase.storage
    .from(env.RESUMES_BUCKET)
    .upload(parsed.data.bucketPath, buffer, {
      upsert: true,
      contentType: ACCEPT,
      cacheControl: "no-store, max-age=0, must-revalidate",
    });

  if (error) {
    return NextResponse.json(
      { error: `Échec de l'upload : ${error.message}` },
      { status: 500 },
    );
  }

  // Mirror Forest's revalidation pattern. CDN propagation can lag up to ~60s
  // — Forest's success message warns operators about this.
  revalidatePath("/admin/validation-de-candidat");
  revalidatePath("/admin/suivi-des-personnes-contactees");

  return NextResponse.json({ ok: true });
}
