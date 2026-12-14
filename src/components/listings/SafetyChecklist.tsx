"use client";

import type { UseFormRegister } from "react-hook-form";
import { ShieldCheck } from "lucide-react";
import { SAFETY_ITEMS } from "@/lib/constants";
import type { ListingCreateInput } from "@/lib/schemas";

/**
 * SafetyChecklist: 4 centang dari SAFETY_ITEMS; tombol Posting nonaktif sampai semua dicentang
 * (diatur di ListingForm). Nilai tersimpan di safety_check.
 */
export function SafetyChecklist({ register }: { register: UseFormRegister<ListingCreateInput> }) {
  return (
    <fieldset className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
      <legend className="flex items-center gap-1 px-1 text-sm font-medium text-emerald-800">
        <ShieldCheck className="size-4" aria-hidden />
        Checklist keamanan pangan (wajib)
      </legend>
      <div className="space-y-1">
        {SAFETY_ITEMS.map(({ key, label }) => (
          <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" className="size-5 shrink-0 accent-emerald-600" {...register(`safety_check.${key}`)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
