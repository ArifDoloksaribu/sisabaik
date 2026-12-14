"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

/** Keluar: hapus sesi Supabase di browser, lalu kembali ke beranda dan muat ulang data server. */
export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
    setPending(false);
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
