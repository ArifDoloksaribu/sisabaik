import Link from "next/link";
import { Leaf, UserRound } from "lucide-react";
import { getSessionProfile } from "@/lib/supabase/server";
import { BottomNav } from "./BottomNav";
import { SignOutButton } from "@/components/auth/SignOutButton";

/**
 * AppShell: header + konten + BottomNav, lebar maks 430 px (mobile-first).
 * Server Component: membaca sesi Supabase untuk menentukan menu per peran.
 */
export async function AppShell({ children }: { children: React.ReactNode }) {
  const profile = await getSessionProfile();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-white text-gray-900 shadow-sm">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-semibold text-emerald-700">
          <Leaf className="size-5" aria-hidden />
          SisaBaik
        </Link>
        {profile ? (
          <div className="flex items-center gap-1">
            <Link
              href="/profil"
              className="flex min-h-11 max-w-[150px] items-center gap-1 rounded-lg px-2 text-sm text-gray-700 hover:bg-gray-100"
            >
              <UserRound className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{profile.display_name}</span>
            </Link>
            <SignOutButton />
          </div>
        ) : (
          <Link
            href="/masuk"
            className="flex min-h-11 items-center rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Masuk
          </Link>
        )}
      </header>

      <div className="flex flex-1 flex-col pb-20">{children}</div>

      <BottomNav role={profile?.role ?? null} />
    </div>
  );
}
