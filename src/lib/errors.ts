import { fail } from "./api";

/** Pemetaan pesan exception RPC → HTTP + pesan pengguna. Sumber: tabel "Kode error" di docs/06-api-spec.md. */
export const DB_ERRORS: Record<string, { status: number; message: string }> = {
  not_authenticated: { status: 401, message: "Silakan masuk dulu." },
  not_receiver: { status: 403, message: "Hanya akun penerima yang bisa mengklaim." },
  not_owner: { status: 403, message: "Anda bukan pemilik data ini." },
  not_admin: { status: 403, message: "Khusus admin." },
  claim_not_found: { status: 404, message: "Klaim tidak ditemukan." },
  listing_unavailable: { status: 409, message: "Makanan ini sudah diklaim orang lain atau sudah kedaluwarsa." },
  claim_not_active: { status: 409, message: "Klaim ini sudah selesai atau dibatalkan." },
  wrong_code: { status: 400, message: "Kode salah. Cek lagi dengan penerima." },
  too_many_active_claims: { status: 422, message: "Anda sudah punya 3 klaim aktif. Selesaikan dulu salah satunya." },
  invalid_kg: { status: 422, message: "Berat tidak valid (harus lebih dari 0 dan maksimal 100 kg)." },
};

/** Ubah error Supabase/PostgREST menjadi respons API standar. */
export function mapDbError(error: { message?: string; code?: string } | null) {
  const key = Object.keys(DB_ERRORS).find((k) => error?.message?.includes(k));
  if (key) {
    const { status, message } = DB_ERRORS[key];
    return fail(status, key, message);
  }
  if (error?.code === "42501") return fail(403, "forbidden", "Akses ditolak.");
  console.error("[db]", error);
  return fail(500, "internal_error", "Terjadi kesalahan. Coba lagi.");
}
