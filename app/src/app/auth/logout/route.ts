import { NextResponse } from "next/server";
import createSSClient from "@/clients/supabase/server";

export async function POST(request: Request) {
  const supabase = await createSSClient();
  await supabase.auth.signOut();

  const url = new URL("/auth/login", request.url);

  return NextResponse.redirect(url, { status: 303 });
}
