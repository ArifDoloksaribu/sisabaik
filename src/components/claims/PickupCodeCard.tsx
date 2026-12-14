"use client";

import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { waLink } from "@/lib/format";

type Contact = { display_name: string; phone: string | null; address: string | null };
type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ok"; code: string; contact: Contact | null };

/**
 * PickupCodeCard: kode 4 digit besar (GET /api/claims/:id/code, hanya penerima pemilik klaim aktif)
 * + tombol WhatsApp (wa.me) ke donor dari GET /api/claims/:id/contact.
 */
export function PickupCodeCard({ claimId, listingTitle }: { claimId: string; listingTitle: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [codeRes, contactRes] = await Promise.all([
        fetch(`/api/claims/${claimId}/code`, { cache: "no-store" }),
        fetch(`/api/claims/${claimId}/contact`, { cache: "no-store" }),
      ]);
      const codeBody = await codeRes.json().catch(() => null);
      const contact = contactRes.ok ? ((await contactRes.json()) as Contact) : null;
      if (cancelled) return;
      if (!codeRes.ok || !codeBody?.pickup_code) {
        setState({ kind: "error", message: codeBody?.error?.message ?? "Kode tidak bisa dimuat." });
      } else {
        setState({ kind: "ok", code: codeBody.pickup_code, contact });
      }
    })().catch(() => !cancelled && setState({ kind: "error", message: "Kode tidak bisa dimuat. Periksa koneksi." }));
    return () => {
      cancelled = true;
    };
  }, [claimId]);

  if (state.kind === "loading") {
    return <div className="h-40 animate-pulse rounded-xl bg-emerald-50" aria-label="Memuat kode" />;
  }
  if (state.kind === "error") {
    return (
      <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
        {state.message}
      </p>
    );
  }

  const wa = waLink(state.contact?.phone, `Halo, saya penerima SisaBaik untuk "${listingTitle}". Saya akan menjemput.`);
  return (
    <div className="space-y-3">
      <div className="rounded-xl border-2 border-emerald-600 bg-emerald-50 p-4 text-center">
        <p className="text-sm text-emerald-800">Kode pickup</p>
        <p
          className="font-mono text-6xl font-bold tracking-[0.3em] text-emerald-900"
          aria-label={`Kode pickup ${state.code.split("").join(" ")}`}
        >
          {state.code}
        </p>
        <p className="mt-1 text-xs text-emerald-800">Sebutkan kode ini ke donor saat menjemput.</p>
      </div>
      {wa ? (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] font-medium text-white"
        >
          <MessageCircle className="size-5" aria-hidden />
          WhatsApp {state.contact?.display_name ?? "donor"}
        </a>
      ) : (
        <p className="text-center text-sm text-gray-500">Donor belum mencantumkan nomor HP.</p>
      )}
    </div>
  );
}
