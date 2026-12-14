/**
 * L8: Detail listing
 * Tugas: F3.4, F3.5 (docs/progress.md)
 * Spesifikasi: docs/04-prd-user-flow.md (daftar layar + user flow), docs/06-api-spec.md
 *
 * GET /api/listings/:id. Tombol Klaim (penerima) → POST /api/listings/:id/claim → /penerima/klaim/[claim_id].
 * 409 → pesan 'sudah diklaim'; 422 → batas 3 klaim.
 */
import { Disclaimer } from "@/components/listings/Disclaimer";

// TODO(F3.4)
// TODO(F3.5)
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-md p-4">
      <h1 className="text-xl font-semibold">Detail listing</h1>
      <p className="mt-2 text-sm text-gray-500">Placeholder L8 · id: {id} · F3.4, F3.5</p>
      <div className="mt-4">
        <Disclaimer variant="detail" />
      </div>
    </main>
  );
}
