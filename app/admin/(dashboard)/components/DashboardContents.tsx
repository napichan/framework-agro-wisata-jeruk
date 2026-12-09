"use client";

import Link from "next/link";
import { useDashboard } from "@/hooks/useDashboard";
import DashboardChart from "./DashboardChart";
import StartCard from "./StartCard";
import type { DashboardStat, TransactionStatus } from "@/types/dashboard.types";

const STATUS_STYLE: Record<
  TransactionStatus,
  { dot: string; badge: string }
> = {
  Lunas: {
    dot: "bg-grove-600",
    badge: "border-grove-200 bg-grove-50 text-grove-800",
  },
  Pending: {
    dot: "bg-amber-500",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  Ditolak: {
    dot: "bg-red-500",
    badge: "border-red-200 bg-red-50 text-red-700",
  },
};

function getStatHref(stat: DashboardStat): string {
  const label = stat.label.toLowerCase();
  if (label.includes("verifikasi") || label.includes("pendapatan")) {
    return "/admin/pembayaran";
  }
  if (label.includes("tiket")) return "/admin/tiket";
  if (label.includes("pengunjung") || label.includes("user")) {
    return "/admin/users";
  }
  return "/admin/pemesanan";
}

export default function DashboardContent() {
  const {
    loading,
    error,
    stats,
    transactions,
    pendingPayments,
    pendingCount,
    revenue,
    range,
    setRange,
    formatRupiah,
    reload,
  } = useDashboard();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      {/* Operational Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-neutral-950 sm:text-xl">
            Ringkasan Operasional
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Pantau arus tiket, kunjungan kebun, dan antrean verifikasi pembayaran.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void reload()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              className={`h-3.5 w-3.5 text-neutral-500 ${loading ? "animate-spin" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="23 4 23 10 17 10" />
              <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
            </svg>
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>

          <Link
            href="/admin/tiket"
            className="inline-flex items-center gap-1.5 rounded-lg bg-grove-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-grove-900"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M7 12h10" />
            </svg>
            Validasi Tiket
          </Link>
        </div>
      </div>

      {/* Error banner with retry */}
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          <p className="font-medium">
            {error} (pastikan backend &amp; MySQL berjalan)
          </p>
          <button
            type="button"
            onClick={() => void reload()}
            className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white transition hover:bg-red-700"
          >
            Coba Lagi
          </button>
        </div>
      ) : null}

      {/* Unified KPI Metric Ledger (no floating rainbow cards) */}
      <section
        aria-label="Metrik operasional utama"
        className="overflow-hidden rounded-xl border border-neutral-200 bg-white"
      >
        <div className="grid grid-cols-2 divide-x divide-y divide-neutral-200 lg:grid-cols-4 lg:divide-y-0">
          {loading && stats.length === 0
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse p-4 sm:p-5">
                  <div className="h-3 w-24 rounded bg-neutral-100" />
                  <div className="mt-4 h-6 w-20 rounded bg-neutral-100" />
                </div>
              ))
            : stats.map((stat) => (
                <StartCard
                  key={stat.label}
                  stat={stat}
                  href={getStatHref(stat)}
                  highlight={
                    stat.label.toLowerCase().includes("verifikasi") &&
                    pendingCount > 0
                  }
                />
              ))}
        </div>
      </section>

      {/* Revenue Chart + Verification Queue */}
      <div className="grid gap-5 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <DashboardChart
            data={revenue}
            range={range}
            onRangeChange={setRange}
          />
        </div>

        <section className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white xl:col-span-2">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold tracking-wide text-neutral-900 uppercase">
                Antrean Verifikasi
              </h2>
              {pendingCount > 0 ? (
                <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800 tabular-nums">
                  {pendingCount}
                </span>
              ) : null}
            </div>

            <Link
              href="/admin/pembayaran"
              className="text-xs font-semibold text-grove-700 transition hover:text-grove-900"
            >
              Semua →
            </Link>
          </div>

          <div className="flex-1">
            {pendingPayments.length === 0 ? (
              <div className="flex h-full min-h-40 items-center justify-center px-5 text-center text-xs text-neutral-400">
                Tidak ada bukti pembayaran yang menunggu verifikasi.
              </div>
            ) : (
              <ul className="divide-y divide-neutral-200/70">
                {pendingPayments.map((payment) => (
                  <li key={payment.id}>
                    <Link
                      href="/admin/pembayaran"
                      className="flex items-start justify-between gap-3 px-4 py-3 transition hover:bg-neutral-50 sm:px-5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-neutral-900">
                          {payment.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-neutral-500">
                          {payment.paket} • {payment.date}
                        </p>
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="text-[13px] font-semibold text-neutral-950 tabular-nums">
                          {formatRupiah(payment.total)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-amber-700">
                          {payment.age}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Recent Transactions Ledger (single semantic <table> with @container stacked layout) */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3.5 sm:px-5">
          <h2
            id="recent-tx-heading"
            className="text-xs font-semibold tracking-wide text-neutral-900 uppercase"
          >
            Transaksi Terbaru
          </h2>
          <Link
            href="/admin/pemesanan"
            className="text-xs font-semibold text-grove-700 transition hover:text-grove-900"
          >
            Semua pemesanan →
          </Link>
        </div>

        {transactions.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-neutral-400">
            Belum ada transaksi tercatat.
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="recent-tx-heading"
            className="tx-table-wrapper focus:outline-none focus-visible:ring-2 focus-visible:ring-grove-600/40"
          >
            <table className="tx-table text-left">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50/95 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Kode Booking
                  </th>
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Pemesan
                  </th>
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Paket
                  </th>
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Jadwal
                  </th>
                  <th
                    scope="col"
                    className="border-b border-neutral-200 px-5 py-2.5 text-right"
                  >
                    Nominal
                  </th>
                  <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                    Status
                  </th>
                  <th
                    scope="col"
                    className="border-b border-neutral-200 px-5 py-2.5 text-right"
                  >
                    Tindakan
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-200/70">
                {transactions.map((tx) => {
                  const actionHref =
                    tx.status === "Pending"
                      ? "/admin/pembayaran"
                      : "/admin/pemesanan";
                  const st = STATUS_STYLE[tx.status];
                  return (
                    <tr
                      key={tx.id}
                      className="text-[13px] text-neutral-600 transition hover:bg-neutral-50/60"
                    >
                      <th
                        scope="row"
                        className="px-5 py-3 text-left font-mono text-xs font-medium text-neutral-800"
                      >
                        {tx.id}
                      </th>
                      <td className="px-5 py-3 font-medium text-neutral-900">
                        {tx.name}
                      </td>
                      <td className="px-5 py-3">{tx.paket}</td>
                      <td className="whitespace-nowrap px-5 py-3 tabular-nums">
                        {tx.date}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-semibold text-neutral-950 tabular-nums">
                        {formatRupiah(tx.total)}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${st.badge}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                          />
                          {tx.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Link
                          href={actionHref}
                          className="inline-block rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-white hover:text-neutral-950"
                        >
                          {tx.status === "Pending" ? "Verifikasi" : "Rincian"}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
