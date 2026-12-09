import { cookies } from "next/headers";
import { getBackendUrl } from "@/lib/backend-url";

// Nama cookie harus sama dengan TOKEN_KEY di app/api/backend/[...path]/route.ts
const TOKEN_KEY = "agro_token";

// Logout server-side: cabut token di backend (hapus admin_sessions),
// lalu hapus cookie di sisi browser. Best-effort: kalau backend sedang
// mati, cookie tetap dihapus agar pengguna bisa keluar.
export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(TOKEN_KEY)?.value;
  const apiUrl = getBackendUrl();

  if (token && apiUrl) {
    try {
      await fetch(`${apiUrl}/api/admin/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
    } catch {
      // Backend tidak terjangkau, tetap lanjut hapus cookie di bawah.
    }
  }

  // Hapus cookie httpOnly (path harus sama dengan saat cookie dibuat).
  store.delete({ name: TOKEN_KEY, path: "/" });
}
