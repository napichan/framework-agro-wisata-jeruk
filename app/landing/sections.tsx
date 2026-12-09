"use client";

import { useState } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/ui/icons";

export function TopBar() {
  return (
    <div className="bg-grove-800 px-4 py-2 text-center">
      <p className="text-[10px] font-medium tracking-wide text-emerald-100/90 sm:text-[11px]">
        🌿 Kebun Buka Hari Ini • Pukul 08.00 - 16.00 WIB • 🍊 Panen Jeruk Baby
        Java Sedang Melimpah!
      </p>
    </div>
  );
}

const NAV_LINKS = [
  { href: "/landing", label: "Beranda", key: "beranda" },
  { href: "/tentang-wisata", label: "Tentang Wisata", key: "tentang" },
  { href: "/landing#katalog", label: "Katalog Paket", key: "katalog" },
  { href: "/landing#rute", label: "Rute & Aksesibilitas", key: "rute" },
] as const;

export function Navbar({ active }: { active?: "beranda" | "tentang" }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-100 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6">
        <Link href="/landing" className="flex min-w-0 items-center gap-2.5">
          <LogoMark className="h-9 w-9 shrink-0" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[13px] font-extrabold text-neutral-900">
              Agro Jeruk Selorejo
            </p>
            <p className="truncate text-[7px] font-semibold tracking-[0.18em] text-neutral-400">
              WISATA PETIK &amp; EDUKASI
            </p>
          </div>
        </Link>

        <div className="hidden items-center gap-9 text-[13px] font-semibold md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={
                active === item.key
                  ? "text-neutral-900"
                  : "text-neutral-500 transition-colors hover:text-grove-600"
              }
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/landing#katalog"
            className="rounded-md bg-brand-500 px-3 py-2 text-[11px] font-semibold text-white shadow-sm shadow-brand-500/30 transition hover:bg-brand-600 sm:px-4"
          >
            Download Sekarang
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition hover:bg-neutral-50 md:hidden"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {menuOpen ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </>
              )}
            </svg>
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <div className="border-t border-neutral-100 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col space-y-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  active === item.key
                    ? "bg-grove-50 text-grove-700"
                    : "text-neutral-600 hover:bg-neutral-50 hover:text-grove-600"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </header>
  );
}
