import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/SignInForm";
import { getSessionProfile } from "@/lib/supabase/server";

/**
 * L2: Masuk
 * Tugas: F1.1 (docs/progress.md)
 * Email + password (supabase.auth.signInWithPassword). Setelah masuk → beranda sesuai peran.
 */
export default async function Page() {
  if (await getSessionProfile()) redirect("/");

  return (
    <main className="w-full p-4">
      <h1 className="text-xl font-semibold">Masuk</h1>
      <p className="mt-1 text-sm text-gray-600">Masuk untuk memposting atau mengklaim makanan surplus.</p>
      <SignInForm />
    </main>
  );
}
