import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client untuk Server Components dan Route Handlers.
 * Memakai cookie sesi pengguna, jadi RLS tetap berlaku. Jangan pernah memakai service role di sini.
 */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Dipanggil dari Server Component: aman diabaikan karena proxy.ts menyegarkan sesi.
          }
        },
      },
    },
  );
}

export type UserRole = "donor" | "receiver" | "admin";
export type SessionProfile = { id: string; email: string | null; role: UserRole; display_name: string };

/**
 * Sesi + profil ringkas untuk Server Components (header, guard halaman).
 * Mengembalikan null jika belum login.
 */
export async function getSessionProfile(): Promise<SessionProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .maybeSingle<{ role: UserRole; display_name: string }>();
  return {
    id: user.id,
    email: user.email ?? null,
    role: data?.role ?? "receiver",
    display_name: data?.display_name ?? user.email?.split("@")[0] ?? "Pengguna",
  };
}
