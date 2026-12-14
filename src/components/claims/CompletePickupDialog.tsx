"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { PackageCheck, TriangleAlert } from "lucide-react";
import { CompletePickup, type CompletePickupInput } from "@/lib/schemas";
import { UNUSUAL_KG_FACTOR } from "@/lib/constants";
import { formatKg } from "@/lib/format";
import { fieldErrorClass, inputClass, primaryButtonClass } from "@/components/auth/styles";

type Props = { claimId: string; estKg: number; receiverName: string; listingTitle: string };

/**
 * CompletePickupDialog (L6): input kode + kg aktual → POST /api/claims/:id/complete.
 * kg > 3× est_kg → minta konfirmasi dulu (F4.3); kode salah → pesan di field kode.
 */
export function CompletePickupDialog({ claimId, estKg, receiverName, listingTitle }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingUnusual, setPendingUnusual] = useState<CompletePickupInput | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CompletePickupInput>({ resolver: zodResolver(CompletePickup) });

  function open() {
    reset();
    setPendingUnusual(null);
    setFormError(null);
    setIsOpen(true);
  }

  async function send(values: CompletePickupInput) {
    setFormError(null);
    const res = await fetch(`/api/claims/${claimId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const body = await res.json().catch(() => null);
    if (res.ok) {
      setIsOpen(false);
      // Halaman dinamis: replace() sudah mengambil data terbaru (tanpa refresh() yang bisa balapan).
      router.replace(`/donor/listing?selesai=${values.actual_kg}`);
      return;
    }
    const err = body?.error as
      { code: string; message: string; details?: Record<string, unknown> } | undefined;
    if (err?.code === "wrong_code") {
      setError("code", { message: err.message });
    } else if (err?.code === "invalid_kg" && err.details?.confirm_required) {
      setPendingUnusual(values);
    } else if (err?.code === "validation_error" && err.details) {
      for (const [field, msgs] of Object.entries(err.details as Record<string, string[]>)) {
        setError(field as keyof CompletePickupInput, { message: msgs[0] });
      }
    } else {
      setFormError(err?.message ?? "Gagal menyimpan. Coba lagi.");
      if (err?.code === "claim_not_active") router.refresh();
    }
  }

  async function onSubmit(values: CompletePickupInput) {
    if (values.actual_kg > UNUSUAL_KG_FACTOR * estKg) {
      setPendingUnusual(values);
      return;
    }
    await send(values);
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={`${primaryButtonClass} flex items-center justify-center gap-2`}
      >
        <PackageCheck className="size-5" aria-hidden />
        Konfirmasi pickup
      </button>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onKeyDown={(e) => e.key === "Escape" && setIsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`dlg-${claimId}`}
            className="w-full max-w-[398px] space-y-4 rounded-xl bg-white p-4"
          >
            <div>
              <h2 id={`dlg-${claimId}`} className="text-lg font-semibold">
                Konfirmasi pickup
              </h2>
              <p className="text-sm text-gray-600">
                {listingTitle} · diambil {receiverName}
              </p>
            </div>

            {pendingUnusual ? (
              <div className="space-y-3">
                <p
                  role="alert"
                  className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"
                >
                  <TriangleAlert className="size-5 shrink-0" aria-hidden />
                  Berat {formatKg(pendingUnusual.actual_kg)} lebih dari {UNUSUAL_KG_FACTOR}×
                  perkiraan ({formatKg(estKg)}). Yakin angkanya benar?
                </p>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSubmit(() =>
                    send({ ...pendingUnusual, confirm_unusual_kg: true }),
                  )}
                  className={primaryButtonClass}
                >
                  Ya, simpan {formatKg(pendingUnusual.actual_kg)}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingUnusual(null)}
                  className="min-h-11 w-full rounded-lg border border-gray-300 font-medium"
                >
                  Ubah berat
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                <label className="block text-sm font-medium">
                  Kode dari penerima
                  <input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={4}
                    placeholder="4 digit"
                    className={`${inputClass} text-center font-mono text-2xl tracking-[0.5em]`}
                    {...register("code")}
                  />
                  {errors.code && <span className={fieldErrorClass}>{errors.code.message}</span>}
                </label>
                <label className="block text-sm font-medium">
                  Berat aktual (kg){" "}
                  <span className="font-normal text-gray-500">perkiraan {formatKg(estKg)}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step={0.01}
                    min={0.01}
                    className={inputClass}
                    {...register("actual_kg", { valueAsNumber: true })}
                  />
                  {errors.actual_kg && (
                    <span className={fieldErrorClass}>{errors.actual_kg.message}</span>
                  )}
                </label>
                {formError && (
                  <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {formError}
                  </p>
                )}
                <button type="submit" disabled={isSubmitting} className={primaryButtonClass}>
                  {isSubmitting ? "Menyimpan…" : "Simpan serah terima"}
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="min-h-11 w-full rounded-lg text-sm text-gray-600 hover:bg-gray-100"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
}
