import type { APIRoute } from "astro";
import { createClient } from "@/lib/supabase";
import { authErrorMessage } from "@/lib/services/authErrors";
import { credentialsSchema, formToObject } from "@/lib/services/forms";

export const POST: APIRoute = async (context) => {
  const parsed = credentialsSchema.safeParse(formToObject(await context.request.formData()));
  if (!parsed.success) {
    return context.redirect(`/auth/signup?error=${encodeURIComponent("Podaj poprawny adres e-mail i hasło.")}`);
  }
  const { email, password } = parsed.data;

  const supabase = createClient(context.request.headers, context.cookies);
  if (!supabase) {
    return context.redirect(`/auth/signup?error=${encodeURIComponent("Supabase nie jest skonfigurowany")}`);
  }
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: new URL("/auth/callback", context.url).toString() },
  });

  if (error) {
    return context.redirect(`/auth/signup?error=${encodeURIComponent(authErrorMessage(error))}`);
  }

  return context.redirect("/auth/confirm-email");
};
