"use client";

import { useState } from "react";
import imageCompression from "browser-image-compression";
import { Camera, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PHOTO_BUCKET } from "@/lib/constants";

type Props = {
  userId: string;
  value: string | undefined;
  onChange: (path: string | undefined) => void;
  onBusyChange: (busy: boolean) => void;
};

/**
 * PhotoUpload: browser-image-compression (≤ 1 MB, JPEG) → Storage `listing-photos/{userId}/{uuid}.jpg`
 * → kembalikan photo_path lewat onChange. Foto opsional.
 */
export function PhotoUpload({ userId, value, onChange, onBusyChange }: Props) {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function setBusyBoth(b: boolean) {
    setBusy(b);
    onBusyChange(b);
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar.");
      return;
    }
    setBusyBoth(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1600,
        fileType: "image/jpeg",
        initialQuality: 0.8,
        useWebWorker: true,
      });
      if (compressed.size > 1024 * 1024) throw new Error("too_large");
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await createClient()
        .storage.from(PHOTO_BUCKET)
        .upload(path, compressed, { contentType: "image/jpeg", upsert: false });
      if (upErr) throw upErr;
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(compressed);
      });
      onChange(path);
    } catch (e) {
      console.error("[photo]", e);
      setError("Foto gagal diunggah. Coba foto lain atau lanjut tanpa foto.");
    } finally {
      setBusyBoth(false);
    }
  }

  function clear() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    // Hapus file yang batal dipakai (RLS photos_delete_own: hanya folder sendiri).
    if (value) void createClient().storage.from(PHOTO_BUCKET).remove([value]);
    onChange(undefined);
  }

  return (
    <div>
      <p className="text-sm font-medium">
        Foto makanan <span className="font-normal text-gray-500">(opsional, dikompres otomatis)</span>
      </p>
      {value && preview ? (
        <div className="relative mt-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau blob lokal */}
          <img src={preview} alt="Pratinjau foto makanan" className="h-48 w-full rounded-lg object-cover" />
          <button
            type="button"
            onClick={clear}
            aria-label="Hapus foto"
            className="absolute right-2 top-2 flex size-11 items-center justify-center rounded-full bg-black/60 text-white"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
      ) : (
        <label
          className={`mt-1 flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-sm text-gray-600 ${
            busy ? "opacity-60" : "hover:border-emerald-500"
          }`}
        >
          <Camera className="size-6" aria-hidden />
          {busy ? "Mengompres & mengunggah…" : "Ambil atau pilih foto"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              void handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      )}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}
