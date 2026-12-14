import { redirect } from "next/navigation";
import { BadgeCheck } from "lucide-react";
import { VerifyReceiverButton } from "@/components/profile/VerifyReceiverButton";
import { fetchReceivers, isAdmin } from "@/lib/admin";
import { ORG_TYPE_LABEL } from "@/lib/constants";
import { formatWib } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

/**
 * L11: Verifikasi penerima
 * Tugas: F1.5 (docs/progress.md)
 * Data: fetchReceivers (sama dengan GET /api/admin/receivers?verified=false). Tombol → PATCH /api/admin/profiles/:id/verify.
 * Guard peran /admin ada di proxy; is_admin dicek lagi di sini.
 */
export default async function Page() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");
  if (!(await isAdmin(supabase))) redirect("/");

  const { items = [], error } = await fetchReceivers(supabase, false);

  return (
    <main className="w-full space-y-4 p-4">
      <div>
        <h1 className="text-xl font-semibold">Verifikasi penerima</h1>
        <p className="text-sm text-gray-600">
          Penerima terverifikasi mendapat lencana di mata donor. Cek dulu lembaganya (mis. telepon atau kunjungan).
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          Gagal memuat daftar. Coba muat ulang.
        </p>
      )}

      {items.length === 0 && !error ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center text-sm text-gray-500">
          <BadgeCheck className="size-8" aria-hidden />
          Semua penerima sudah terverifikasi.
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.id} className="space-y-2 rounded-xl border border-gray-200 bg-white p-3">
              <div>
                <p className="font-medium">{r.display_name}</p>
                <p className="text-xs text-gray-500">
                  {r.org_type ? (ORG_TYPE_LABEL[r.org_type as keyof typeof ORG_TYPE_LABEL] ?? r.org_type) : "Lainnya"}
                  {r.city && ` · ${r.city}`} · daftar {formatWib(r.created_at)}
                </p>
              </div>
              <VerifyReceiverButton profileId={r.id} name={r.display_name} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
