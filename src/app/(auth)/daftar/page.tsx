/**
 * L2: Daftar
 * Tugas: F1.2 (docs/progress.md)
 * Spesifikasi: docs/04-prd-user-flow.md (daftar layar + user flow), docs/06-api-spec.md
 *
 * supabase.auth.signUp({ email, password, options: { data: { role, display_name, org_type } } }).
 * Trigger handle_new_user membuat baris profiles. Role hanya donor/receiver.
 */
// TODO(F1.2)
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-md p-4">
      <h1 className="text-xl font-semibold">Daftar</h1>
      <p className="mt-2 text-sm text-gray-500">Placeholder L2 · F1.2</p>
    </main>
  );
}
