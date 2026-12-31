import type { APIRoute } from "astro";
import { createClient } from "@/lib/supabase";
import { authErrorMessage } from "@/lib/services/authErrors";

export const prerender = false;

/** Landing point of the confirmation link from the sign-up e-mail. */
export const GET: APIRoute = async (context) => {
  const params = context.url.searchParams;
  const code = params.get("code");
  if (!code) {
    // The link works once. Opened again by a sailor who is already in, it is not an error.
    if (context.locals.user) return context.redirect("/dashboard");
    const message = authErrorMessage({ code: params.get("error_code") });
    return context.redirect(`/auth/signin?error=${encodeURIComponent(message)}`);
  }

  const supabase = createClient(context.request.headers, context.cookies);
  const { error } = (await supabase?.auth.exchangeCodeForSession(code)) ?? { error: true };
  // Supabase confirms the address before redirecting here. The exchange itself fails when the link is
  // opened in another browser than the sign-up (no PKCE verifier cookie), so the sailor just signs in.
  return context.redirect(error ? "/auth/signin?confirmed" : "/dashboard");
};
