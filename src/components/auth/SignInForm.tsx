"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { SignIn, type SignInInput } from "@/lib/schemas";
import { HOME_BY_ROLE } from "@/lib/constants";
import { fieldErrorClass, inputClass, primaryButtonClass } from "./styles";

/** Form masuk email + password (supabase.auth.signInWithPassword). */
export function SignInForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({ resolver: zodResolver(SignIn) });

  async function onSubmit(values: SignInInput) {
    setFormError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signInWithPassword(values);
    if (error || !data.user) {
      setFormError(
        error?.code === "invalid_credentials" ? "Email atau password salah." : "Gagal masuk. Coba lagi sebentar lagi.",
      );
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle<{ role: string }>();
    const role = profile?.role as keyof typeof HOME_BY_ROLE | undefined;
    // Navigasi penuh: sesi berubah, jadi header (layout) dan proxy harus membaca cookie baru.
    // replace()+refresh() berurutan bisa balapan dan menyisakan URL lama (ditemukan saat bug bash).
    window.location.assign(role ? HOME_BY_ROLE[role] : "/");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
      <label className="block text-sm font-medium">
        Email
        <input type="email" autoComplete="email" inputMode="email" className={inputClass} {...register("email")} />
        {errors.email && <span className={fieldErrorClass}>{errors.email.message}</span>}
      </label>
      <label className="block text-sm font-medium">
        Password
        <input type="password" autoComplete="current-password" className={inputClass} {...register("password")} />
        {errors.password && <span className={fieldErrorClass}>{errors.password.message}</span>}
      </label>
      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {formError}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className={primaryButtonClass}
      >
        {isSubmitting ? "Memproses…" : "Masuk"}
      </button>
      <p className="text-center text-sm text-gray-600">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-medium text-emerald-700 underline">
          Daftar
        </Link>
      </p>
    </form>
  );
}
