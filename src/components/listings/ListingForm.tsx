"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ListingCreate, type ListingCreateInput } from "@/lib/schemas";
import { CATEGORY_LABEL } from "@/lib/constants";
import { fromWibInput, toWibInput } from "@/lib/format";
import { fieldErrorClass, inputClass, primaryButtonClass } from "@/components/auth/styles";
import { SafetyChecklist } from "./SafetyChecklist";
import { PhotoUpload } from "./PhotoUpload";
import { Disclaimer } from "./Disclaimer";

export type ListingFormProfile = {
  id: string;
  address: string | null;
  city: string;
  lat: number;
  lng: number;
};

const HOUR = 3600 * 1000;

function defaultTimes() {
  const now = new Date();
  now.setSeconds(0, 0);
  return { ready_at: now.toISOString(), expires_at: new Date(now.getTime() + 3 * HOUR).toISOString() };
}

/**
 * ListingForm (L4): react-hook-form + zodResolver(ListingCreate).
 * Alamat/lokasi default dari profil; jam siap default sekarang, batas default +3 jam (input dalam WIB).
 * Kirim ke POST /api/listings → /donor/listing.
 */
export function ListingForm({ profile }: { profile: ListingFormProfile }) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ListingCreateInput>({
    resolver: zodResolver(ListingCreate),
    defaultValues: {
      category: "nasi_lauk",
      address: profile.address ?? "",
      city: profile.city,
      lat: profile.lat,
      lng: profile.lng,
      ...defaultTimes(),
    },
  });
  const safety = useWatch({ control, name: "safety_check" });
  const allChecked = !!safety && Object.values(safety).length === 4 && Object.values(safety).every(Boolean);

  async function onSubmit(values: ListingCreateInput) {
    setFormError(null);
    const body: ListingCreateInput = { ...values, description: values.description || undefined };
    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: null }));
      if (error?.code === "validation_error" && error.details) {
        for (const [field, msgs] of Object.entries(error.details as Record<string, string[]>)) {
          setError(field as FieldPath<ListingCreateInput>, { message: msgs[0] });
        }
      }
      setFormError(error?.message ?? "Gagal memposting. Coba lagi.");
      return;
    }
    router.push("/donor/listing?baru=1");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 space-y-4">
      <Controller
        control={control}
        name="photo_path"
        render={({ field }) => (
          <PhotoUpload userId={profile.id} value={field.value} onChange={field.onChange} onBusyChange={setUploading} />
        )}
      />

      <label className="block text-sm font-medium">
        Judul
        <input placeholder="Nasi bungkus ayam" className={inputClass} {...register("title")} />
        {errors.title && <span className={fieldErrorClass}>{errors.title.message}</span>}
      </label>

      <label className="block text-sm font-medium">
        Kategori
        <select className={inputClass} {...register("category")}>
          {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">
          Porsi
          <input type="number" inputMode="numeric" min={1} step={1} className={inputClass} {...register("portions", { valueAsNumber: true })} />
          {errors.portions && <span className={fieldErrorClass}>{errors.portions.message}</span>}
        </label>
        <label className="block text-sm font-medium">
          Perkiraan kg
          <input
            type="number"
            inputMode="decimal"
            min={0.1}
            step={0.1}
            className={inputClass}
            {...register("est_kg", { valueAsNumber: true })}
          />
          {errors.est_kg && <span className={fieldErrorClass}>{errors.est_kg.message}</span>}
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(["ready_at", "expires_at"] as const).map((name) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <label className="block text-sm font-medium">
                {name === "ready_at" ? "Siap diambil" : "Batas ambil"} <span className="font-normal text-gray-500">(WIB)</span>
                <input
                  type="datetime-local"
                  className={`${inputClass} px-2 text-sm`}
                  value={field.value ? toWibInput(field.value) : ""}
                  onChange={(e) => field.onChange(fromWibInput(e.target.value))}
                  onBlur={field.onBlur}
                />
                {errors[name] && <span className={fieldErrorClass}>{errors[name]?.message}</span>}
              </label>
            )}
          />
        ))}
      </div>

      <label className="block text-sm font-medium">
        Deskripsi <span className="font-normal text-gray-500">(opsional: lauk, alergen, catatan)</span>
        <textarea rows={3} className={`${inputClass} py-2`} {...register("description")} />
        {errors.description && <span className={fieldErrorClass}>{errors.description.message}</span>}
      </label>

      <div className="grid grid-cols-[2fr_1fr] gap-3">
        <label className="block text-sm font-medium">
          Alamat ambil
          <input className={inputClass} {...register("address")} />
          {errors.address && <span className={fieldErrorClass}>{errors.address.message}</span>}
        </label>
        <label className="block text-sm font-medium">
          Kota
          <input className={inputClass} {...register("city")} />
          {errors.city && <span className={fieldErrorClass}>{errors.city.message}</span>}
        </label>
      </div>
      <p className="-mt-2 text-xs text-gray-500">
        Titik peta memakai lokasi profil.{" "}
        <Link href="/profil" className="underline">
          Ubah di profil
        </Link>
      </p>

      <SafetyChecklist register={register} />
      <Disclaimer variant="donor" />

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {formError}
        </p>
      )}
      <button type="submit" disabled={!allChecked || uploading || isSubmitting} className={primaryButtonClass}>
        {isSubmitting ? "Memposting…" : uploading ? "Menunggu foto…" : "Posting"}
      </button>
      {!allChecked && <p className="-mt-2 text-center text-xs text-gray-500">Centang keempat poin keamanan untuk memposting.</p>}
    </form>
  );
}
