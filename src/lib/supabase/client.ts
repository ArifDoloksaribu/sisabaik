import { createBrowserClient } from "@supabase/ssr";

/** Supabase client untuk Client Components (browser). Dipakai untuk upload foto (F2.2) dan auth di form. */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
