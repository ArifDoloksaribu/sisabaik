"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ProfileForm as ProfileFormSchema, type ProfileFormInput, type ProfileUpdateInput } from "@/lib/schemas";
import { HOME_BY_ROLE, ORG_TYPE_LABEL } from "@/lib/constants";
import { fieldErrorClass, inputClass, primaryButtonClass } from "@/components/auth/styles";
import { LocationPicker } from "./LocationPicker";

type Role = keyof typeof HOME_BY_ROLE;

type Props = {
  role: Role;
  initial: Partial<ProfileFormInput>;
  /** Profil belum lengkap → setelah simpan, arahkan ke beranda peran. */
  firstSetup: boolean;
};

/** Form profil (L3): simpan lewat PUT /api/me. */
export function ProfileForm({ role, initial, firstSetup }: Props) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormInput>({
    resolver: zodResolver(ProfileFormSchema),
    defaultValues: { phone: "", address: "", ...initial },
  });

  async function onSubmit({ phone, address, ...rest }: ProfileFormInput) {
    setFormError(null);
    setSaved(false);
    const body: ProfileUpdateInput = { ...rest, ...(phone ? { phone } : {}), ...(address ? { address } : {}) };
    const res = await fetch("/api/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const { error } = await res.json().catch(() => ({ error: null }));
      if (error?.code === "validation_error" && error.details) {
        for (const [field, msgs] of Object.entries(error.details as Record<string, string[]>)) {
          setError(field as keyof ProfileFormInput, { message: msgs[0] });
        }
      }
      setFormError(error?.message ?? "Gagal menyimpan profil. Coba lagi.");
      return;
    }
    if (firstSetup) {
      // Navigasi penuh: proxy perlu membaca profil yang baru lengkap; replace()+refresh() bisa balapan.
      window.location.assign(HOME_BY_ROLE[role]);
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
      <label className="block text-sm font-medium">
        Nama usaha / lembaga
        <input autoComplete="organization" className={inputClass} {...register("display_name")} />
        {errors.display_name && <span className={fieldErrorClass}>{errors.display_name.message}</span>}
      </label>

      <label className="block text-sm font-medium">
        Tipe organisasi
        <select className={inputClass} {...register("org_type")}>
          {Object.entries(ORG_TYPE_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-sm font-medium">
        Nomor HP / WhatsApp <span className="font-normal text-gray-500">(opsional)</span>
        <input type="tel" autoComplete="tel" inputMode="tel" placeholder="08xxxxxxxxxx" className={inputClass} {...register("phone")} />
        {errors.phone && <span className={fieldErrorClass}>{errors.phone.message}</span>}
      </label>

      <label className="block text-sm font-medium">
        Alamat <span className="font-normal text-gray-500">(opsional)</span>
        <input autoComplete="street-address" className={inputClass} {...register("address")} />
        {errors.address && <span className={fieldErrorClass}>{errors.address.message}</span>}
      </label>

      <label className="block text-sm font-medium">
        Kota
        <input autoComplete="address-level2" className={inputClass} {...register("city")} />
        {errors.city && <span className={fieldErrorClass}>{errors.city.message}</span>}
      </label>

      <div>
        <p className="text-sm font-medium">Lokasi penjemputan</p>
        <div className="mt-1">
          <Controller
            control={control}
            name="lat"
            render={({ field: latField }) => (
              <Controller
                control={control}
                name="lng"
                render={({ field: lngField }) => (
                  <LocationPicker
                    value={latField.value != null && lngField.value != null ? { lat: latField.value, lng: lngField.value } : null}
                    onChange={({ lat, lng }) => {
                      latField.onChange(lat);
                      lngField.onChange(lng);
                    }}
                  />
                )}
              />
            )}
          />
        </div>
        {(errors.lat || errors.lng) && <span className={fieldErrorClass}>{(errors.lat ?? errors.lng)?.message}</span>}
      </div>

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {formError}
        </p>
      )}
      {saved && (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          Profil tersimpan.
        </p>
      )}
      <button type="submit" disabled={isSubmitting} className={primaryButtonClass}>
        {isSubmitting ? "Menyimpan…" : "Simpan profil"}
      </button>
    </form>
  );
}
