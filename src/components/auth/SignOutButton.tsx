"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/** Keluar: hapus sesi Supabase di browser, lalu kembali ke beranda dan muat ulang data server. */
export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    await createClient().auth.signOut();
    // Navigasi penuh: sesi berubah, jadi header (layout) dan proxy harus membaca cookie baru.
    // replace()+refresh() berurutan bisa balapan dan menyisakan URL lama (ditemukan saat bug bash).
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload needed: session cookies changed, soft nav raced with refresh
    window.location.assign("/");
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      aria-label="Keluar"
      title="Keluar"
      className="flex size-11 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-50"
    >
      <LogOut className="size-5" aria-hidden />
    </button>
  );
}
