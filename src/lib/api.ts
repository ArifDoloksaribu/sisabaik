import { NextResponse } from "next/server";

/** Respons sukses JSON. */
export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

/** Respons error standar: { error: { code, message, details? } } (docs/06-api-spec.md). */
export function fail(status: number, code: string, message: string, details?: unknown) {
  return NextResponse.json({ error: { code, message, ...(details ? { details } : {}) } }, { status });
}

/** Placeholder untuk endpoint yang belum dibuat. Hapus pemakaiannya saat tugas selesai. */
export function notImplemented(taskId: string) {
  return fail(501, "not_implemented", `Belum diimplementasikan (${taskId}).`);
}
