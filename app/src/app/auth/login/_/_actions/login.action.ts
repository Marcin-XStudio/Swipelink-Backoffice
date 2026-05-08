"use server";

import { redirect } from "next/navigation";
import { action, ActionError } from "@/lib/safe-actions/safe-actions";
import createSSClient from "@/clients/supabase/server";
import { loginSchema } from "../_schemas/login.schema";

export const loginAction = action
  .metadata({ actionName: "login" })
  .schema(loginSchema)
  .action(async ({ parsedInput }) => {
    const supabase = await createSSClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: parsedInput.email,
      password: parsedInput.password,
    });

    if (error) {
      throw new ActionError(
        `Supabase signIn failed: ${error.message}`,
        "Email ou mot de passe incorrect.",
      );
    }

    // Redirect happens by throwing a NEXT_REDIRECT internally; the client
    // sees a successful response and the browser follows the redirect.
    redirect("/admin");
  });
