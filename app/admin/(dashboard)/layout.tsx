import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getBackendUrl } from "@/lib/backend-url";
import AdminShell from "./components/AdminShell";

type AdminProfile = {
  name: string;
  email: string;
};

// Profil admin diambil dari /api/admin/me memakai token di cookie.
async function getAdminProfile(
  token: string,
): Promise<AdminProfile | null> {
  const apiUrl = getBackendUrl();

  if (!apiUrl) {
    return { name: "Admin", email: "" };
  }

  try {
    const res = await fetch(`${apiUrl}/api/admin/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    // Token kedaluwarsa/dicabut atau akun nonaktif/diblokir: paksa login ulang.
    if (res.status === 401 || res.status === 403) return null;

    if (!res.ok) {
      return { name: "Admin", email: "" };
    }

    const data = (await res.json()) as {
      user?: { name?: string; email?: string };
    };

    return {
      name: data.user?.name ?? "Admin",
      email: data.user?.email ?? "",
    };
  } catch {
    return { name: "Admin", email: "" };
  }
}

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const token = (await cookies()).get("agro_token")?.value;

  if (!token) {
    redirect("/admin/login");
  }

  const profile = await getAdminProfile(token);

  if (!profile) {
    // Lewat route handler agar cookie token yang sudah tidak valid dihapus
    // lebih dulu; redirect langsung ke /admin/login akan dipantulkan balik
    // oleh proxy ke /admin dan berujung ERR_TOO_MANY_REDIRECTS.
    redirect("/admin/session-expired");
  }

  return (
    <AdminShell name={profile.name} email={profile.email}>
      {children}
    </AdminShell>
  );
}
