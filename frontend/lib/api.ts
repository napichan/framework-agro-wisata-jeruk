// Semua permintaan API lewat route handler /api/backend (server Next), sehingga
// token admin tetap berada di cookie httpOnly dan tidak pernah dibaca JavaScript.

const API_BASE = "/api/backend";

function handleUnauthorized() {
  if (typeof window === "undefined") return null;

  // Cookie sudah dihapus oleh /api/backend saat backend menjawab 401.
  window.location.replace(`${window.location.origin}/admin/login`);
  return null;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);

    // Sesi admin habis: kembali ke halaman login agar tabel tidak tampak kosong
    // tanpa penjelasan.
    if (res.status === 401) {
      handleUnauthorized();
    }

    throw new Error(error?.message ?? "Terjadi kesalahan pada server");
  }

  return res.json() as Promise<T>;
}

/** Ambil berkas biner (mis. bukti transfer) dengan cookie admin yang sama. */
export async function apiFetchBlob(
  path: string,
  options: RequestInit = {}
): Promise<Blob> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...options.headers },
    cache: "no-store",
  });

  if (!res.ok) {
    const error = await res.json().catch(() => null);

    if (res.status === 401) {
      handleUnauthorized();
    }

    throw new Error(error?.message ?? "Terjadi kesalahan pada server");
  }

  return res.blob();
}
