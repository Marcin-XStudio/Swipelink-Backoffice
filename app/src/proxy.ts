import { NextRequest } from "next/server";
import { updateSession } from "@/clients/supabase/middleware";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

// Matcher is empty by default so the boilerplate runs without Supabase env
// values configured. Once auth is wired (login page + db trigger), restore
// the matcher to:
//   ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]
// See agent_docs/redirection-logic.md.
export const config = {
  matcher: [],
};
