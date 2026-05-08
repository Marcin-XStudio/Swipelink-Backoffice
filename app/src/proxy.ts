import { NextRequest } from "next/server";
import { updateSession } from "@/clients/supabase/middleware";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

// Refresh the Supabase session on every non-asset request and gate access
// to authenticated areas. The email-allowlist check happens one layer up,
// inside `app/admin/layout.tsx` via `requireAdmin()`.
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
