import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { isProfileComplete } from "@/lib/profile";
import type { ProfileFormInput } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL } from "@/lib/constants";

type Me = {
  role: "donor" | "receiver" | "admin";
  display_name: string;
  org_type: ProfileFormInput["org_type"];
  phone: string | null;
  address: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
};

/**
 * L3: Profil
 * Tugas: F1.3 (docs/progress.md)
 * Form profil + LocationPicker (GPS atau klik peta). Simpan lewat PUT /api/me.
 */
export default async function Page() {
  const supabase = await createClient();
  const { data: me } = await supabase.rpc("get_me").maybeSingle<Me>();
  if (!me) redirect("/masuk");

  const complete = isProfileComplete(me);

  return (
    <main className="w-full p-4">
      <h1 className="text-xl font-semibold">Profil</h1>
      <p className="mt-1 text-sm text-gray-600">Peran: {ROLE_LABEL[me.role]}</p>
      {!complete && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Lengkapi kota dan lokasi dulu supaya bisa {me.role === "donor" ? "memposting surplus" : "mencari makanan terdekat"}.
        </p>
      )}
      <ProfileForm
        role={me.role}
        firstSetup={!complete}
        initial={{
          display_name: me.display_name,
          org_type: me.org_type,
          phone: me.phone ?? "",
          address: me.address ?? "",
          city: me.city ?? "",
          ...(me.lat != null && me.lng != null ? { lat: me.lat, lng: me.lng } : {}),
        }}
      />
    </main>
  );
}
