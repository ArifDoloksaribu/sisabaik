import { redirect } from "next/navigation";
import { ListingForm } from "@/components/listings/ListingForm";
import { createClient } from "@/lib/supabase/server";

type Me = { id: string; role: string; address: string | null; city: string | null; lat: number | null; lng: number | null };

/**
 * L4: Posting surplus
 * Tugas: F2.1, F2.2, F2.3, F2.4, F6.3 (docs/progress.md)
 * ListingForm (foto, form, checklist, disclaimer). Target < 60 detik untuk donor.
 * proxy.ts sudah memastikan peran donor + profil lengkap.
 */
export default async function Page() {
  const supabase = await createClient();
  const { data: me } = await supabase.rpc("get_me").maybeSingle<Me>();
  if (!me) redirect("/masuk");
  if (me.role !== "donor") redirect("/");
  if (!me.city || me.lat == null || me.lng == null) redirect("/profil");

  return (
    <main className="w-full p-4">
      <h1 className="text-xl font-semibold">Posting surplus</h1>
      <p className="mt-1 text-sm text-gray-600">Isi singkat; penerima terdekat bisa langsung mengklaim.</p>
      <ListingForm profile={{ id: me.id, address: me.address, city: me.city, lat: me.lat, lng: me.lng }} />
    </main>
  );
}
