/**
 * Mengambil URL dasar backend dan menghapus garis miring di akhir (`/`)
 * agar penggabungan path seperti `${apiUrl}/api/admin/login` tidak pernah
 * menghasilkan double-slash (`//api/...`) di Vercel.
 */
export function getBackendUrl(): string | null {
  const raw = (
    process.env.BACKEND_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    ""
  )
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\/+$/, "");

  return raw || null;
}
