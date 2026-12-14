"use client";

import { useState, type ReactNode } from "react";
import { List, Map as MapIcon } from "lucide-react";

/** Tab Daftar / Peta di L7. Konten dirender di server lalu dioper sebagai slot. */
export function SearchTabs({ list, map }: { list: ReactNode; map: ReactNode }) {
  const [tab, setTab] = useState<"list" | "map">("list");
  const tabs = [
    { key: "list", label: "Daftar", icon: List },
    { key: "map", label: "Peta", icon: MapIcon },
  ] as const;
  return (
    <div>
      <div role="tablist" className="grid grid-cols-2 rounded-lg bg-gray-100 p-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-md text-sm font-medium ${
              tab === key ? "bg-white text-emerald-700 shadow-sm" : "text-gray-600"
            }`}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mt-3">
        {tab === "list" ? list : <div className="isolate">{map}</div>}
      </div>
    </div>
  );
}
