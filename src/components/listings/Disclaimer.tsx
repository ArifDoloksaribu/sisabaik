import { Info } from "lucide-react";

/**
 * F6.3 Disclaimer & syarat penggunaan. Dipakai di form posting (L4) dan detail listing (L8).
 * Indonesia tidak punya Good Samaritan law untuk donasi makanan, jadi tanggung jawab dijelaskan terbuka.
 */
export function Disclaimer({ variant }: { variant: "donor" | "detail" }) {
  return (
    <aside className="flex gap-2 rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
      <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        {variant === "donor"
          ? "Dengan memposting, Anda menyatakan makanan ini layak konsumsi dan bertanggung jawab atas kelayakannya. "
          : "Makanan ini disumbangkan oleh donor yang bertanggung jawab atas kelayakannya. Periksa kondisi makanan saat menjemput dan jangan konsumsi jika ragu. "}
        SisaBaik hanya mempertemukan donor dan penerima, tidak memeriksa makanan, dan tidak menjamin keamanannya.
      </p>
    </aside>
  );
}
