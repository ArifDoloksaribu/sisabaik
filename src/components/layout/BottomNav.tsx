"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Home, type LucideIcon, LogIn, PlusCircle, Search, ShieldCheck, Ticket } from "lucide-react";
import type { UserRole } from "@/lib/supabase/server";

type NavItem = { href: string; label: string; icon: LucideIcon };

const NAV: Record<UserRole | "guest", NavItem[]> = {
  donor: [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/donor/listing/baru", label: "Posting", icon: PlusCircle },
    { href: "/donor/listing", label: "Listing", icon: ClipboardList },
  ],
  receiver: [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/penerima/cari", label: "Cari", icon: Search },
    { href: "/penerima/klaim", label: "Klaim", icon: Ticket },
  ],
  admin: [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/admin/verifikasi", label: "Verifikasi", icon: ShieldCheck },
  ],
  guest: [
    { href: "/", label: "Beranda", icon: Home },
    { href: "/masuk", label: "Masuk", icon: LogIn },
  ],
};

/** Rute paling spesifik yang cocok dengan pathname dianggap aktif. */
function activeHref(items: NavItem[], pathname: string) {
  return items
    .filter((i) => (i.href === "/" ? pathname === "/" : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

/**
 * BottomNav: navigasi bawah per peran (donor: Beranda, Posting, Listing; penerima: Beranda, Cari, Klaim).
 */
export function BottomNav({ role }: { role: UserRole | null }) {
  const pathname = usePathname();
  const items = NAV[role ?? "guest"];
  const active = activeHref(items, pathname);

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[430px] border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex">
        {items.map(({ href, label, icon: Icon }) => {
          const isActive = href === active;
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs ${
                  isActive ? "font-semibold text-emerald-700" : "text-gray-500 hover:text-gray-800"
                }`}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
