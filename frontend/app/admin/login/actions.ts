"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authService } from "@/services/auth.service";
import type { LoginResponse } from "@/types/auth.types";

export type LoginState = { error?: string; email?: string };

// Nama cookie harus sama dengan TOKEN_KEY di lib/auth/session.ts, proxy.ts, dan layout.tsx
const TOKEN_KEY = "agro_token";

// Jalankan request login ke backend, termasuk memetakan pesan
// error dari backend (network gagal / API down / kredensial salah).
async function authenticate(
  email: string,
  password: string,
  remember: boolean
): Promise<LoginResponse> {
  try {
    return await authService.login({ email, password, remember });
  } catch (error) {
    // fetch gagal total (backend mati / ECONNREFUSED)
    if (error instanceof TypeError) {
      throw new Error(
        "Tidak dapat terhubung ke server. Pastikan backend berjalan."
      );
    }

    // Pesan error sudah rapi dari authService
    throw error instanceof Error
      ? error
      : new Error("Login gagal. Coba lagi nanti.");
  }
}

export async function login(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";

  if (!email || !password) {
    return { error: "Email dan password wajib diisi", email };
  }

  try {
    const data = await authenticate(email, password, remember);

    if (data.user.role !== "admin") {
      return { error: "Akun ini tidak memiliki akses admin", email };
    }

    const store = await cookies();
    store.set(TOKEN_KEY, data.token, {
      // httpOnly: token tidak bisa dibaca JavaScript (XSS tidak bisa mencurinya).
      httpOnly: true,
      // secure: cookie hanya dikirim lewat HTTPS. Di localhost (http) harus mati
      // agar login saat development tetap berfungsi.
      secure: process.env.NODE_ENV === "production",
      path: "/",
      sameSite: "lax",
      // dicentang "ingat saya" = 7 hari, kalau nggak = hilang saat browser ditutup
      maxAge: remember ? 60 * 60 * 24 * 7 : undefined,
    });

    redirect("/admin");
  } catch (error) {
    // redirect() melempar error khusus NEXT_REDIRECT, harus di-rethrow
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      typeof (error as { digest?: string }).digest === "string" &&
      (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw error;
    }

    return {
      error:
        error instanceof Error
          ? error.message
          : "Login gagal. Coba lagi nanti.",
      email,
    };
  }
}