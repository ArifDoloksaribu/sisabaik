"use client";

import { useState } from "react";
import Link from "next/link";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HandHeart, Store } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SignUp, type SignUpInput } from "@/lib/schemas";
import { ORG_TYPE_LABEL, ORG_TYPES_BY_ROLE } from "@/lib/constants";
import { fieldErrorClass, inputClass, primaryButtonClass } from "./styles";

const ROLE_OPTIONS = [
  { value: "donor", label: "Donor", hint: "Warung, kantin, katering", icon: Store },
  { value: "receiver", label: "Penerima", hint: "Panti, komunitas", icon: HandHeart },
] as const;

/**
 * Form daftar: supabase.auth.signUp dengan metadata { role, display_name, org_type }.
 * Trigger handle_new_user membuat baris profiles otomatis.
 */
export function SignUpForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(SignUp),
    defaultValues: { role: "donor", org_type: "warung" },
  });
  const role = useWatch({ control, name: "role" });

  function pickRole(next: SignUpInput["role"]) {
    setValue("role", next, { shouldValidate: true });
    setValue("org_type", ORG_TYPES_BY_ROLE[next][0]);
  }

  async function onSubmit({ email, password, role, display_name, org_type }: SignUpInput) {
    setFormError(null);
    const { data, error } = await createClient().auth.signUp({
      email,
      password,
      options: { data: { role, display_name, org_type } },
    });
    if (error) {
      setFormError(
        error.code === "user_already_exists" || error.code === "email_exists"
          ? "Email sudah terdaftar. Silakan masuk."
          : error.code === "weak_password"
            ? "Password terlalu lemah. Pakai minimal 6 karakter."
            : "Gagal mendaftar. Coba lagi sebentar lagi.",
      );
      return;
    }
    if (!data.session) {
      // Konfirmasi email aktif di Supabase: sesi belum ada sampai link diklik.
      setCheckEmail(true);
      return;
    }
    // Navigasi penuh: sesi berubah, jadi header (layout) dan proxy harus membaca cookie baru.
    // replace()+refresh() berurutan bisa balapan dan menyisakan URL lama (ditemukan saat bug bash).
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload needed: session cookies changed, soft nav raced with refresh
    window.location.assign("/profil");
  }

  if (checkEmail) {
    return (
      <p role="status" className="mt-6 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
        Akun dibuat. Buka email Anda dan klik tautan konfirmasi, lalu{" "}
        <Link href="/masuk" className="font-medium underline">
          masuk
        </Link>
        .
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
      <fieldset>
        <legend className="text-sm font-medium">Saya mendaftar sebagai</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {ROLE_OPTIONS.map(({ value, label, hint, icon: Icon }) => {
            const selected = role === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => pickRole(value)}
                className={`flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg border-2 p-2 text-center ${
                  selected ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-gray-200 text-gray-700"
                }`}
              >
                <Icon className="size-6" aria-hidden />
                <span className="font-medium">{label}</span>
                <span className="text-xs text-gray-500">{hint}</span>
              </button>
            );
          })}
        </div>
        <input type="hidden" {...register("role")} />
      </fieldset>

      <label className="block text-sm font-medium">
        Nama usaha / lembaga
        <input autoComplete="organization" className={inputClass} {...register("display_name")} />
        {errors.display_name && <span className={fieldErrorClass}>{errors.display_name.message}</span>}
      </label>

      <label className="block text-sm font-medium">
        Tipe organisasi
        {/* Terkontrol: opsi berganti per peran, jadi nilai harus ikut state form, bukan DOM. */}
        <Controller
          control={control}
          name="org_type"
          render={({ field }) => (
            <select className={inputClass} {...field}>
              {ORG_TYPES_BY_ROLE[role].map((t) => (
                <option key={t} value={t}>
                  {ORG_TYPE_LABEL[t]}
                </option>
              ))}
            </select>
          )}
        />
        {errors.org_type && <span className={fieldErrorClass}>Pilih tipe organisasi</span>}
      </label>

      <label className="block text-sm font-medium">
        Email
        <input type="email" autoComplete="email" inputMode="email" className={inputClass} {...register("email")} />
        {errors.email && <span className={fieldErrorClass}>{errors.email.message}</span>}
      </label>

      <label className="block text-sm font-medium">
        Password
        <input type="password" autoComplete="new-password" className={inputClass} {...register("password")} />
        {errors.password && <span className={fieldErrorClass}>{errors.password.message}</span>}
      </label>

      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {formError}
        </p>
      )}
      <button type="submit" disabled={isSubmitting} className={primaryButtonClass}>
        {isSubmitting ? "Memproses…" : "Daftar"}
      </button>
      <p className="text-center text-sm text-gray-600">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-medium text-emerald-700 underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
