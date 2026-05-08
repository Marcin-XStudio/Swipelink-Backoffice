import { redirect } from "next/navigation";

export default function HomePage() {
  // The Supabase auth proxy will catch unauthenticated visitors and bounce
  // them to /auth/login. Authenticated, allowlisted visitors land on /admin.
  redirect("/admin");
}
