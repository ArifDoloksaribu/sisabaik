import { fail, ok } from "@/lib/api";
import { DB_ERRORS, mapDbError } from "@/lib/errors";
import { isProfileComplete } from "@/lib/profile";
import { ProfileUpdate } from "@/lib/schemas";
import { createClient } from "@/lib/supabase/server";

/**
 * #1–2 /api/me
 * Spesifikasi lengkap: docs/06-api-spec.md
 */

type Supabase = Awaited<ReturnType<typeof createClient>>;

type ProfileRow = {
  id: string;
  role: "donor" | "receiver" | "admin";
  display_name: string;
  org_type: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  lat: number | null;
  lng: number | null;
  is_verified: boolean;
};

const unauthenticated = () => fail(401, "not_authenticated", DB_ERRORS.not_authenticated.message);

/** Profil lengkap milik sendiri lewat RPC get_me (kolom phone/address tidak bisa dibaca langsung). */
async function readMe(supabase: Supabase) {
  const { data, error } = await supabase.rpc("get_me").maybeSingle<ProfileRow>();
  if (error) return { response: mapDbError(error) };
  if (!data) return { response: fail(404, "not_found", "Profil tidak ditemukan.") };
  const { id, role, display_name, org_type, phone, address, city, lat, lng, is_verified } = data;
  return {
    profile: {
      id, role, display_name, org_type, phone, address, city, lat, lng, is_verified,
      profile_complete: isProfileComplete(data),
    },
  };
}

// #1 GET /api/me → profil + profile_complete
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return unauthenticated();
  const me = await readMe(supabase);
  return me.response ?? ok(me.profile);
}

// #2 PUT /api/me → update kolom profil sendiri; role & is_verified diabaikan (zod membuang key lain)
export async function PUT(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return unauthenticated();

  const body = await req.json().catch(() => null);
  const parsed = ProfileUpdate.safeParse(body);
  if (!parsed.success) {
    return fail(400, "validation_error", "Data profil tidak valid.", parsed.error.flatten().fieldErrors);
  }
  if (Object.keys(parsed.data).length === 0) {
    return fail(400, "validation_error", "Isi minimal satu kolom.");
  }

  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
  if (error) return mapDbError(error);

  const me = await readMe(supabase);
  return me.response ?? ok(me.profile);
}
