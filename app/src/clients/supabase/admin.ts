import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/env";

/**
 * Service-role Supabase client. Server-only — never import from a client
 * component, route handler that streams to the browser, or any code path
 * that lands in a public bundle.
 *
 * Used for:
 *   - Storage uploads / signed URLs against the `resumes` bucket.
 *   - SMS queue inserts (`Message` + `Conversation` rows) from action handlers.
 *   - Any read/write that intentionally bypasses RLS.
 *
 * Pure SQL reads against `public` tables go through Prisma instead — keep
 * this client for things Prisma can't do or for parity with the Forest
 * agent's `supabase` import (storage + SMS workflow).
 */
export default function createAdminClient() {
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
