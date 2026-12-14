/**
 * L9: Kode pickup
 * Tugas: F3.6, F4.4 (docs/progress.md)
 * Spesifikasi: docs/04-prd-user-flow.md (daftar layar + user flow), docs/06-api-spec.md
 *
 * PickupCodeCard: kode dari GET /api/claims/:id/code, kontak dari /contact (tombol wa.me).
 * Tombol Batalkan → POST /api/claims/:id/cancel (P1).
 */
// TODO(F3.6)
// TODO(F4.4)
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-md p-4">
      <h1 className="text-xl font-semibold">Kode pickup</h1>
      <p className="mt-2 text-sm text-gray-500">Placeholder L9 · id: {id} · F3.6, F4.4</p>
    </main>
  );
}
