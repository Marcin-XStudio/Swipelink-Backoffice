import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import createSSClient from "@/clients/supabase/server";
import { env } from "@/env";

export type AdminSession = {
  userId: string;
  email: string;
};

/**
 * Server-only guard for the `/admin` section. Reads the Supabase session
 * via the SSR cookie client; redirects to `/auth/login` if there is no
 * user, redirects to `/forbidden` if the user's email is not on the
 * `ADMIN_ALLOWLIST_EMAILS` list.
 *
 * Wrapped in React's `cache()` so the same request can call it from a
 * layout AND a child page without a second round-trip.
 */
export const requireAdmin = cache(async (): Promise<AdminSession> => {
  const supabase = await createSSClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect("/auth/login");
  }

  const email = user.email.toLowerCase();
  if (!env.ADMIN_ALLOWLIST_EMAILS.includes(email)) {
    redirect("/forbidden");
  }

  return { userId: user.id, email };
});
