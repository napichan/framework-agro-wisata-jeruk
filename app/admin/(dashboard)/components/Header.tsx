"use client";

import { useRef, useTransition } from "react";
import { usePathname } from "next/navigation";
import { logout } from "@/app/admin/actions";

type HeaderProps = {
  name: string;
  email: string;
  sidebarCollapsed?: boolean;
  onToggleSidebarCollapse?: () => void;
  mobileMenuOpen?: boolean;
  onMenuToggle?: () => void;
};

const ROUTE_TITLES: Array<{
  match: (p: string) => boolean;
  section: string;
  page: string;
}> = [
  { match: (p) => p === "/admin", section: "Operasional", page: "Ringkasan" },
  {
    match: (p) => p.startsWith("/admin/pembayaran"),
    section: "Operasional",
    page: "Verifikasi Pembayaran",
  },
  {
    match: (p) => p.startsWith("/admin/pemesanan"),
    section: "Operasional",
    page: "Daftar Pemesanan",
  },
  {
    match: (p) => p.startsWith("/admin/tiket"),
    section: "Operasional",
    page: "Tiket & Validasi QR",
  },
  {
    match: (p) => p.startsWith("/admin/produk"),
    section: "Katalog",
    page: "Produk Paket",
  },
  {
    match: (p) => p.startsWith("/admin/users"),
    section: "Katalog",
    page: "Manajemen Pengguna",
  },
  {
    match: (p) => p.startsWith("/admin/laporan"),
    section: "Analitik",
    page: "Laporan Penjualan",
  },
];

export default function Header({
  name,
  email,
  sidebarCollapsed = false,
  onToggleSidebarCollapse,
  mobileMenuOpen = false,
  onMenuToggle,
}: HeaderProps) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();

  const current =
    ROUTE_TITLES.find((item) => item.match(pathname)) ?? ROUTE_TITLES[0]!;

  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "AD";

  const openConfirmDialog = () => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeConfirmDialog = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  };

  const handleConfirmLogout = () => {
    startTransition(async () => {
      await logout();
    });
  };

  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-neutral-200 bg-white px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Mobile drawer trigger */}
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label={mobileMenuOpen ? "Tutup menu admin" : "Buka menu admin"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition hover:bg-neutral-50 md:hidden"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>

          {/* Desktop sidebar toggle (shown in topbar when sidebar is minimized for instant access) */}
          {sidebarCollapsed && onToggleSidebarCollapse ? (
            <button
              type="button"
              onClick={onToggleSidebarCollapse}
              aria-label="Perluas sidebar"
              title="Perluas sidebar"
              className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md border border-neutral-200 text-neutral-500 transition hover:bg-neutral-50 hover:text-neutral-900 md:inline-flex"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <line x1="9" y1="4" x2="9" y2="20" />
                <polyline points="13 10 15 12 13 14" />
              </svg>
            </button>
          ) : null}

          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-xs leading-none"
          >
            <span className="hidden font-medium text-neutral-400 sm:inline">
              {current.section}
            </span>
            <span className="hidden text-neutral-300 sm:inline">/</span>
            <span className="truncate font-semibold text-neutral-900">
              {current.page}
            </span>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
          <div className="flex items-center gap-2.5">
            <div className="text-right leading-tight">
              <p className="max-w-[110px] truncate text-xs font-semibold text-neutral-800 sm:max-w-none">
                {name}
              </p>
              {email ? (
                <p className="hidden text-[11px] text-neutral-400 sm:block">
                  {email}
                </p>
              ) : null}
            </div>
            <span
              aria-hidden="true"
              className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-grove-50 text-[11px] font-bold text-grove-800 ring-1 ring-grove-200/80 sm:inline-flex"
            >
              {initials}
            </span>
          </div>

          <div className="h-4 w-px bg-neutral-200" aria-hidden="true" />

          <button
            type="button"
            onClick={openConfirmDialog}
            disabled={pending}
            className="rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-semibold text-neutral-600 transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Keluar..." : "Keluar"}
          </button>
        </div>
      </header>

      <dialog
        ref={dialogRef}
        aria-labelledby="logout-dialog-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-neutral-200 bg-white p-5 text-left shadow-xl"
      >
        <h1
          id="logout-dialog-title"
          className="text-sm font-bold text-neutral-900"
        >
          Keluar Akun?
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
          Apakah Anda yakin ingin keluar dari sesi pengelola?
        </p>

        <form
          method="dialog"
          onSubmit={(e) => {
            const submitter = (e.nativeEvent as SubmitEvent)
              .submitter as HTMLButtonElement | null;
            if (submitter?.value === "logout") {
              e.preventDefault();
              handleConfirmLogout();
            }
          }}
          className="mt-5 flex items-center justify-end gap-2"
        >
          <button
            type="submit"
            value="cancel"
            autoFocus
            onClick={closeConfirmDialog}
            disabled={pending}
            className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-60"
          >
            Batal
          </button>
          <button
            type="submit"
            value="logout"
            disabled={pending}
            className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "Keluar..." : "Ya, Keluar"}
          </button>
        </form>
      </dialog>
    </>
  );
}
