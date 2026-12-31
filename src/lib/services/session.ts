import type { AstroGlobal } from "astro";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase";

/** For protected pages: the middleware guarantees a user; Supabase must be configured. */
export function requireSession(astro: AstroGlobal): { user: User; db: SupabaseClient } {
  const user = astro.locals.user;
  const db = createClient(astro.request.headers, astro.cookies);
  if (!user || !db) throw new Error("Brak sesji albo konfiguracji Supabase");
  return { user, db };
}
