"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/ui/icons";

type MenuItem = {
  label: string;
  href: string;
  icon: string;
};

type MenuGroup = {
  heading: string;
  items: MenuItem[];
};

const MENU_GROUPS: MenuGroup[] = [
  {
    heading: "Utama",
    items: [
      {
        label: "Ringkasan",
        href: "/admin",
        icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
      },
    ],
  },
  {
    heading: "Operasional",
    items: [
      {
        label: "Pembayaran",
        href: "/admin/pembayaran",
        icon: "M9 12l2 2 4-4m5-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-4",
      },
      {
        label: "Pemesanan",
        href: "/admin/pemesanan",
        icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2",
      },
      {
        label: "Tiket & Scan",
        href: "/admin/tiket",
        icon: "M15 5v2m0 4v2m0 4v2M5 5h14a2 2 0 012 2v3a2 2 0 000 4v3a2 2 0 01-2 2H5a2 2 0 01-2-2v-3a2 2 0 000-4V7a2 2 0 012-2z",
      },
    ],
  },
  {
    heading: "Katalog & Data",
    items: [
      {
        label: "Produk Paket",
        href: "/admin/produk",
        icon: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
      },
      {
        label: "Pengguna",
        href: "/admin/users",
        icon: "M17 20h5v-1a4 4 0 00-5.356-3.77M9 20H2v-1a6 6 0 0112 0v1zm6-13a4 4 0 11-8 0 4 4 0 018 0zm6 3a3 3 0 11-6 0 3 3 0 016 0z",
      },
      {
        label: "Laporan",
        href: "/admin/laporan",
        icon: "M9 17v-6m4 6V7m4 10v-3M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z",
      },
    ],
  },
];

type SidebarProps = {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onClose?: () => void;
};

function BrandHeader({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <LogoMark className="h-8 w-8 shrink-0" />
      {!compact ? (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13px] font-bold tracking-tight text-neutral-900">
            Agro Jeruk Selorejo
          </p>
          <p className="truncate text-[10px] font-medium tracking-wider text-neutral-400 uppercase">
            Panel Pengelola
          </p>
        </div>
      ) : null}
    </div>
  );
}

function SidebarNav({
  pathname,
  collapsed = false,
  onNavigate,
}: {
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav
      aria-label="Navigasi utama admin"
      className={`flex-1 overflow-y-auto py-4 ${
        collapsed ? "space-y-3 px-2" : "space-y-5 px-3"
      }`}
    >
      {MENU_GROUPS.map((group, groupIndex) => (
        <div key={group.heading}>
          {collapsed ? (
            groupIndex > 0 ? (
              <div
                aria-hidden="true"
                className="mx-2 mb-2.5 h-px bg-neutral-200/80"
              />
            ) : null
          ) : (
            <p className="mb-1.5 px-3 text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
              {group.heading}
            </p>
          )}

          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  aria-label={collapsed ? item.label : undefined}
                  title={collapsed ? item.label : undefined}
                  className={`group flex items-center rounded-lg text-[13px] transition ${
                    collapsed
                      ? "mx-auto h-10 w-10 justify-center"
                      : "gap-2.5 px-3 py-2"
                  } ${
                    active
                      ? "bg-grove-50 font-semibold text-grove-800 ring-1 ring-grove-200/70"
                      : "font-medium text-neutral-600 hover:bg-neutral-100/80 hover:text-neutral-900"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? "text-grove-700"
                        : "text-neutral-400 group-hover:text-neutral-600"
                    }`}
                  >
                    <path d={item.icon} />
                  </svg>
                  {!collapsed ? (
                    <span className="truncate">{item.label}</span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export default function Sidebar({
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      <aside
        data-collapsed={collapsed ? "true" : "false"}
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-neutral-200 bg-white transition-[width] duration-200 md:flex ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        {/* Exact h-14 (56px) header matching Header.tsx sub-pixel border-b */}
        <div
          className={`flex h-14 shrink-0 items-center border-b border-neutral-200 ${
            collapsed ? "justify-center px-2" : "justify-between gap-2 px-4"
          }`}
        >
          <BrandHeader compact={collapsed} />

          {!collapsed && onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Kecilkan sidebar"
              title="Kecilkan sidebar"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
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
                <polyline points="15 10 13 12 15 14" />
              </svg>
            </button>
          ) : null}
        </div>

        <SidebarNav pathname={pathname} collapsed={collapsed} />

        {collapsed && onToggleCollapse ? (
          <div className="border-t border-neutral-200 p-2">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Perluas sidebar"
              title="Perluas sidebar"
              className="mx-auto flex h-9 w-10 items-center justify-center rounded-lg text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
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
          </div>
        ) : null}
      </aside>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi admin"
        >
          <button
            type="button"
            aria-label="Tutup menu admin"
            onClick={onClose}
            className="fixed inset-0 bg-neutral-900/40 backdrop-blur-[1px]"
          />

          <aside className="relative z-10 flex h-full w-64 max-w-[82vw] flex-col border-r border-neutral-200 bg-white shadow-xl">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 px-4">
              <BrandHeader />
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup sidebar"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 text-neutral-500 hover:bg-neutral-50"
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
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="flex flex-1 flex-col overflow-hidden">
              <SidebarNav pathname={pathname} onNavigate={onClose} />
            </div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
