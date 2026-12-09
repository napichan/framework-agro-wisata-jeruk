import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getBackendUrl } from "@/lib/backend-url";

// Nama cookie harus sama dengan TOKEN_KEY di app/admin/login/actions.ts,
// lib/auth/session.ts, proxy.ts, dan app/admin/session-expired/route.ts
const TOKEN_KEY = "agro_token";

// Hanya endpoint backend yang memang dipakai frontend yang boleh diteruskan.
// Mencegah route ini berubah menjadi proxy terbuka ke seluruh backend.
const ALLOWED_PATH = /^\/api\/(admin|user|chatbot|packages|health)(\/|$)/;

type RouteContext = { params: Promise<{ path: string[] }> };

/**
 * Meneruskan permintaan admin ke backend dengan token dari cookie httpOnly.
 * Token tidak pernah bisa dibaca JavaScript di browser.
 */
async function forward(request: NextRequest, context: RouteContext) {
  const apiUrl = getBackendUrl();
  if (!apiUrl) {
    return NextResponse.json(
      { message: "NEXT_PUBLIC_API_URL belum dikonfigurasi." },
      { status: 500 }
    );
  }

  const { path } = await context.params;
  const targetPath = `/${path.join("/")}`;

  if (!ALLOWED_PATH.test(targetPath)) {
    return NextResponse.json(
      { message: "Endpoint tidak diizinkan." },
      { status: 404 }
    );
  }

  const target = new URL(`${apiUrl}${targetPath}`);
  target.search = request.nextUrl.search;

  const token = request.cookies.get(TOKEN_KEY)?.value;

  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const accept = request.headers.get("accept");
  if (accept) headers.set("accept", accept);
  if (token) headers.set("authorization", `Bearer ${token}`);

  const method = request.method;
  const body =
    method === "GET" || method === "HEAD"
      ? undefined
      : await request.arrayBuffer();

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return NextResponse.json(
      { message: "Tidak dapat terhubung ke server." },
      { status: 502 }
    );
  }

  const responseHeaders = new Headers();
  for (const name of ["content-type", "content-disposition"]) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  responseHeaders.set("cache-control", "private, no-store, max-age=0");
  responseHeaders.set("x-content-type-options", "nosniff");

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });

  // Token kedaluwarsa/dicabut: hapus cookie di sini juga, supaya permintaan
  // berikutnya tidak terus dipantulkan proxy antara /admin dan /admin/login.
  if (upstream.status === 401) {
    response.cookies.delete(TOKEN_KEY);
  }

  return response;
}

export const GET = forward;
export const POST = forward;
export const PUT = forward;
export const PATCH = forward;
export const DELETE = forward;
