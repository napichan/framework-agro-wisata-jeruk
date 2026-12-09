import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Nama cookie harus sama dengan TOKEN_KEY di app/api/backend/[...path]/route.ts,
// lib/auth/session.ts, dan proxy.ts
const TOKEN_KEY = "agro_token";

// Dipakai layout dashboard saat token di cookie sudah tidak valid (401 dari
// backend). Cookie harus dihapus dulu, kalau tidak proxy akan menganggap
// pengguna masih login dan mengembalikannya ke /admin -> redirect berulang
// (ERR_TOO_MANY_REDIRECTS).
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(
    new URL("/admin/login", request.url)
  );
  response.cookies.delete(TOKEN_KEY);
  return response;
}
