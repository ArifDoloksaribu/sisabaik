import { redirect } from "next/navigation";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { getSessionProfile } from "@/lib/supabase/server";

/**
 * L2: Daftar
 * Tugas: F1.2 (docs/progress.md)
 * Pilih peran Donor/Penerima, nama, tipe organisasi, email, password.
 * Trigger handle_new_user membuat baris profiles. Setelah daftar → /profil untuk melengkapi lokasi.
 */
export default async function Page() {
  if (await getSessionProfile()) redirect("/");

  return (
    <main className="w-full p-4">
      <h1 className="text-xl font-semibold">Daftar</h1>
      <p className="mt-1 text-sm text-gray-600">Gratis. Pilih peran Anda; bisa melengkapi profil setelah ini.</p>
      <SignUpForm />
    </main>
  );
}
