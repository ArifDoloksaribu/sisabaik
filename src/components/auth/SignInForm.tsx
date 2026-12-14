"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createClient } from "@/lib/supabase/client";
import { SignIn, type SignInInput } from "@/lib/schemas";

const HOME_BY_ROLE: Record<string, string> = {
  donor: "/donor/listing",
  receiver: "/penerima/cari",
  admin: "/admin/verifikasi",
};

/** Form masuk email + password (supabase.auth.signInWithPassword). */
export function SignInForm() {
  const router = useRouter();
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
    router.replace(HOME_BY_ROLE[profile?.role ?? ""] ?? "/");
    router.refresh();
  }

  const input =
    "mt-1 block min-h-11 w-full rounded-lg border border-gray-300 px-3 text-base focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30";

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
      <label className="block text-sm font-medium">
        Email
        <input type="email" autoComplete="email" inputMode="email" className={input} {...register("email")} />
        {errors.email && <span className="mt-1 block text-sm text-red-600">{errors.email.message}</span>}
      </label>
      <label className="block text-sm font-medium">
        Password
        <input type="password" autoComplete="current-password" className={input} {...register("password")} />
        {errors.password && <span className="mt-1 block text-sm text-red-600">{errors.password.message}</span>}
      </label>
      {formError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {formError}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="min-h-11 w-full rounded-lg bg-emerald-600 font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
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
