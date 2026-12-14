import { formatDistanceStrict } from "date-fns";
import { id } from "date-fns/locale";
import { TIMEZONE } from "./constants";

/** 3.2 → "3,2 kg" */
export function formatKg(kg: number) {
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(kg)} kg`;
}

/** 1.57 → "1,6 km", 0.4 → "400 m" */
export function formatDistance(km: number) {
  return km < 1
    ? `${Math.round(km * 1000)} m`
    : `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(km)} km`;
}

/** ISO UTC → "16 Des, 21.00 WIB" */
export function formatWib(iso: string) {
  const s = new Intl.DateTimeFormat("id-ID", {
    timeZone: TIMEZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  }).format(new Date(iso));
  return `${s} WIB`;
}

/** Sisa waktu sampai batas: "sisa 2 jam", "sisa 45 menit", atau "lewat batas". */
export function formatTimeLeft(iso: string, now: Date = new Date()) {
  const end = new Date(iso);
  if (end.getTime() <= now.getTime()) return "lewat batas";
  return `sisa ${formatDistanceStrict(end, now, { locale: id, roundingMethod: "floor" })}`;
}

const WIB_OFFSET_MS = 7 * 3600 * 1000;

/** ISO UTC → nilai <input type="datetime-local"> dalam WIB ("2026-12-16T18:00"). */
export function toWibInput(iso: string) {
  return new Date(Date.parse(iso) + WIB_OFFSET_MS).toISOString().slice(0, 16);
}

/** Nilai datetime-local yang diisi dalam WIB → ISO UTC. String kosong/tidak valid → "". */
export function fromWibInput(local: string) {
  const ms = Date.parse(`${local}:00+07:00`);
  return Number.isNaN(ms) ? "" : new Date(ms).toISOString();
}

/** "0812…" / "+62812…" → "https://wa.me/62812…" (null jika kosong). */
export function waLink(phone: string | null | undefined, text?: string) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
