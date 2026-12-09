"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  IconChevronLeft,
  IconChevronRight,
  IconSearch,
} from "@/components/ui/icons";
import {
  ticketsService,
  type ScanHistory,
  type ScanOutcome,
  type Ticket,
  type TicketStats,
  type TicketStatus,
} from "@/services/tickets.service";
import QrScannerDialog from "./QrScannerDialog";

const PAGE_SIZE = 10;

const MONTH_ABBR = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const [year, month, day] = iso.slice(0, 10).split("-");
  return `${Number(day)} ${MONTH_ABBR[Number(month) - 1]} ${year}`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return `${formatDate(iso)} • ${iso.slice(11, 16).replace(":", ".")}`;
}

const STATUS_STYLE: Record<
  TicketStatus,
  { label: string; dot: string; badge: string }
> = {
  active: {
    label: "Aktif",
    dot: "bg-grove-600",
    badge: "border-grove-200 bg-grove-50 text-grove-800",
  },
  used: {
    label: "Dipakai",
    dot: "bg-neutral-400",
    badge: "border-neutral-200 bg-neutral-100 text-neutral-600",
  },
  cancelled: {
    label: "Dibatalkan",
    dot: "bg-red-500",
    badge: "border-red-200 bg-red-50 text-red-700",
  },
};

function getOutcomeDisplay(outcome: ScanOutcome): {
  title: string;
  note: string;
  tone: "success" | "warning" | "danger";
  boxClass: string;
} {
  if (outcome.reason === "wrong_date") {
    return {
      title: "Jadwal Kunjungan Tidak Sesuai",
      note:
        outcome.message ??
        "Tiket ini hanya berlaku pada tanggal kunjungan yang tertera.",
      tone: "warning",
      boxClass: "border-amber-300 bg-amber-50/90 text-amber-900",
    };
  }

  switch (outcome.result) {
    case "valid":
      return {
        title: "Check-in Berhasil — Tiket Valid",
        note: "Silakan persilakan pengunjung masuk ke area kebun.",
        tone: "success",
        boxClass: "border-grove-300 bg-grove-50/90 text-grove-900",
      };
    case "already_used":
      return {
        title: "Tiket Sudah Pernah Check-in",
        note: "Tiket ini sudah divalidasi sebelumnya dan tidak dapat dipakai ulang.",
        tone: "warning",
        boxClass: "border-amber-300 bg-amber-50/90 text-amber-900",
      };
    case "cancelled":
      return {
        title: "Tiket Dibatalkan",
        note: "Pemesanan ini telah dibatalkan. Jangan izinkan masuk.",
        tone: "danger",
        boxClass: "border-red-300 bg-red-50/90 text-red-900",
      };
    default:
      return {
        title: "Tiket Tidak Dikenali",
        note:
          outcome.message ??
          "Kode QR / tiket tidak terdaftar di sistem. Periksa kembali.",
        tone: "danger",
        boxClass: "border-red-300 bg-red-50/90 text-red-900",
      };
  }
}

const SCAN_BADGE: Record<
  ScanOutcome["result"],
  { label: string; dot: string; badge: string }
> = {
  valid: {
    label: "Valid",
    dot: "bg-grove-600",
    badge: "border-grove-200 bg-grove-50 text-grove-800",
  },
  already_used: {
    label: "Sudah Dipakai",
    dot: "bg-amber-500",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  cancelled: {
    label: "Dibatalkan",
    dot: "bg-red-500",
    badge: "border-red-200 bg-red-50 text-red-700",
  },
  invalid: {
    label: "Tidak Dikenali",
    dot: "bg-red-500",
    badge: "border-red-200 bg-red-50 text-red-700",
  },
};

const FILTERS: Array<{ key: string; label: string }> = [
  { key: "", label: "Semua" },
  { key: "active", label: "Aktif" },
  { key: "used", label: "Dipakai" },
  { key: "cancelled", label: "Dibatalkan" },
];

function OutcomeIcon({ tone }: { tone: "success" | "warning" | "danger" }) {
  if (tone === "success") {
    return (
      <svg
        className="h-5 w-5 shrink-0 text-grove-700"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M8.5 12.5l2.3 2.3 4.7-5" />
      </svg>
    );
  }
  if (tone === "warning") {
    return (
      <svg
        className="h-5 w-5 shrink-0 text-amber-600"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3l9.5 16.5H2.5L12 3z" />
        <line x1="12" y1="9" x2="12" y2="13.5" />
        <circle cx="12" cy="16.8" r="0.6" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg
      className="h-5 w-5 shrink-0 text-red-600"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

export default function TicketsContents() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [scans, setScans] = useState<ScanHistory[]>([]);
  const [stats, setStats] = useState<TicketStats>({
    active: 0,
    used: 0,
    cancelled: 0,
    total: 0,
    scansToday: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"tickets" | "history">("tickets");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const [code, setCode] = useState("");
  const [scanningCode, setScanningCode] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ScanOutcome | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const [ticketToCancel, setTicketToCancel] = useState<Ticket | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const cancelDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [list, summary, history] = await Promise.all([
        ticketsService.list({
          page,
          limit: PAGE_SIZE,
          status,
          search: debouncedSearch,
        }),
        ticketsService.stats(),
        ticketsService.scans(15),
      ]);

      setTickets(list.tickets);
      setTotalPages(Math.max(1, list.totalPages));
      setTotal(list.total);
      setStats(summary);
      setScans(history);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data tiket.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, status, debouncedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  const validateCode = useCallback(
    async (rawValue: string) => {
      const value = rawValue.trim();
      if (!value) {
        setScanError("Masukkan kode tiket terlebih dahulu.");
        return;
      }

      setScanningCode(value);
      setOutcome(null);
      setScanError(null);

      try {
        const result = await ticketsService.scan(value);
        setOutcome(result);
        setCode("");
        await load();
      } catch (err) {
        setScanError(
          err instanceof Error ? err.message : "Gagal memvalidasi tiket.",
        );
      } finally {
        setScanningCode(null);
      }
    },
    [load],
  );

  async function submitManualScan(event: React.FormEvent) {
    event.preventDefault();
    await validateCode(code);
  }

  function promptCancelTicket(ticket: Ticket) {
    setTicketToCancel(ticket);
    const dialog = cancelDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  function closeCancelDialog() {
    const dialog = cancelDialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
    setTicketToCancel(null);
  }

  async function confirmCancelTicket() {
    if (!ticketToCancel) return;
    const target = ticketToCancel;

    setCancellingId(target.id);
    setError(null);

    try {
      await ticketsService.cancel(target.id);
      closeCancelDialog();
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal membatalkan tiket.",
      );
    } finally {
      setCancellingId(null);
    }
  }

  const start = (page - 1) * PAGE_SIZE;
  const outcomeDisplay = outcome ? getOutcomeDisplay(outcome) : null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      {/* Header + Primary Scan CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-neutral-950 sm:text-xl">
            Tiket &amp; Validasi Pintu Masuk
          </h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Scan QR e-tiket pengunjung dengan kamera atau check-in langsung dari daftar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowManualInput((prev) => !prev)}
            aria-expanded={showManualInput}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50"
          >
            Input Kode / USB
          </button>

          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-grove-800 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-grove-900"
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
              <path d="M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M7 12h10" />
            </svg>
            Scan QR / Barcode
          </button>
        </div>
      </div>

      {/* Optional Manual / USB Hardware Barcode Input */}
      {showManualInput ? (
        <form
          onSubmit={submitManualScan}
          className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-3.5 sm:flex-row sm:items-center"
        >
          <input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="Arahkan scanner USB ke sini atau ketik kode TKT-..."
            aria-label="Kode tiket manual"
            autoFocus
            className="w-full rounded-lg border border-neutral-200 px-3 py-2 font-mono text-xs text-neutral-900 outline-none transition placeholder:font-sans placeholder:text-neutral-400 focus:border-grove-600 focus:ring-2 focus:ring-grove-600/15"
          />
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="submit"
              disabled={scanningCode !== null}
              className="rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
            >
              {scanningCode !== null ? "Memeriksa..." : "Validasi Kode"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowManualInput(false);
                setScanError(null);
              }}
              className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-50"
            >
              Tutup
            </button>
          </div>
        </form>
      ) : null}

      {scanError ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          <span>{scanError}</span>
          <button
            type="button"
            onClick={() => setScanError(null)}
            className="font-semibold underline"
          >
            Tutup
          </button>
        </div>
      ) : null}

      {/* Contextual Scan / Check-in Result Banner */}
      {outcome && outcomeDisplay ? (
        <section
          role="status"
          aria-live="polite"
          className={`rounded-xl border p-4 ${outcomeDisplay.boxClass}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <OutcomeIcon tone={outcomeDisplay.tone} />
              <div>
                <p className="text-sm font-bold">{outcomeDisplay.title}</p>
                <p className="mt-0.5 text-xs opacity-85">
                  {outcomeDisplay.note}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOutcome(null)}
              aria-label="Tutup hasil validasi"
              className="rounded-md px-2 py-1 text-xs font-semibold opacity-75 transition hover:bg-black/5 hover:opacity-100"
            >
              Tutup
            </button>
          </div>

          {outcome.ticket ? (
            <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-current/15 pt-3 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[11px] opacity-70">Pemesan</dt>
                <dd className="mt-0.5 truncate font-semibold">
                  {outcome.ticket.customer_name}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] opacity-70">Paket &amp; Pengunjung</dt>
                <dd className="mt-0.5 truncate font-semibold tabular-nums">
                  {outcome.ticket.package_name} ({outcome.ticket.visitor_count}{" "}
                  org)
                </dd>
              </div>
              <div>
                <dt className="text-[11px] opacity-70">Jadwal Kunjungan</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {formatDate(outcome.ticket.visit_date)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] opacity-70">Kode Tiket</dt>
                <dd className="mt-0.5 truncate font-mono text-[11px] font-semibold">
                  {outcome.ticket.ticket_code}
                </dd>
              </div>
            </dl>
          ) : null}
        </section>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void load()}
            className="rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white"
          >
            Muat Ulang
          </button>
        </div>
      ) : null}

      {/* Unified KPI Metric Ledger */}
      <section
        aria-label="Ringkasan statistik tiket"
        className="overflow-hidden rounded-xl border border-neutral-200 bg-white"
      >
        <div className="grid grid-cols-2 divide-x divide-y divide-neutral-200 lg:grid-cols-4 lg:divide-y-0">
          {[
            {
              label: "Tiket Aktif",
              value: stats.active,
              sub: "Siap check-in",
            },
            {
              label: "Check-in Hari Ini",
              value: stats.scansToday,
              sub: "Tervalidasi di loket",
            },
            {
              label: "Sudah Dipakai",
              value: stats.used,
              sub: "Total riwayat masuk",
            },
            {
              label: "Dibatalkan",
              value: stats.cancelled,
              sub: "Tidak berlaku",
            },
          ].map((item) => (
            <div key={item.label} className="p-4 sm:p-5">
              <p className="text-xs font-medium text-neutral-500">
                {item.label}
              </p>
              <p className="mt-2 text-xl font-bold tracking-tight text-neutral-950 tabular-nums sm:text-2xl">
                {item.value}
              </p>
              <p className="mt-1 text-[11px] text-neutral-400">{item.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Unified Ledger Card (Tabs: Daftar Tiket | Riwayat Scan) */}
      <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-neutral-200 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div
            className="inline-flex self-start rounded-lg border border-neutral-200 bg-neutral-50 p-0.5"
            role="tablist"
            aria-label="Tampilan data tiket"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "tickets"}
              onClick={() => setActiveTab("tickets")}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "tickets"
                  ? "bg-white text-neutral-900 shadow-2xs ring-1 ring-neutral-200/80"
                  : "text-neutral-500 hover:text-neutral-800"
              }`}
            >
              Daftar Tiket{" "}
              <span className="ml-1 text-[11px] text-neutral-400 tabular-nums">
                ({total})
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "history"}
              onClick={() => setActiveTab("history")}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === "history"
                  ? "bg-white text-neutral-900 shadow-2xs ring-1 ring-neutral-200/80"
                  : "text-neutral-500 hover:text-neutral-800"
              }`}
            >
              Riwayat Scan{" "}
              <span className="ml-1 text-[11px] text-neutral-400 tabular-nums">
                ({scans.length})
              </span>
            </button>
          </div>

          {activeTab === "tickets" ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative min-w-0 sm:w-64">
                <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari nama, kode tiket, atau booking..."
                  aria-label="Cari tiket"
                  className="w-full rounded-lg border border-neutral-200 py-1.5 pl-8 pr-3 text-xs text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-grove-600 focus:ring-2 focus:ring-grove-600/15"
                />
              </div>

              <div className="flex flex-wrap gap-1">
                {FILTERS.map((filter) => (
                  <button
                    key={filter.key || "all"}
                    type="button"
                    onClick={() => {
                      setStatus(filter.key);
                      setPage(1);
                    }}
                    aria-pressed={status === filter.key}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      status === filter.key
                        ? "border-neutral-900 bg-neutral-900 text-white"
                        : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50"
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Tab 1: Daftar Tiket */}
        {activeTab === "tickets" ? (
          <>
            {loading && tickets.length === 0 ? (
              <div className="px-5 py-12 text-center text-xs text-neutral-400">
                Memuat daftar tiket...
              </div>
            ) : tickets.length === 0 ? (
              <div className="px-5 py-12 text-center text-xs text-neutral-400">
                Tidak ada tiket ditemukan. Tiket terbit otomatis setelah pembayaran diverifikasi.
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel daftar tiket pengunjung"
                className="data-table-wrapper focus:outline-none focus-visible:ring-2 focus-visible:ring-grove-600/40"
              >
                <table className="data-table text-left">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/95 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Kode Tiket
                      </th>
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Pengunjung
                      </th>
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Paket &amp; Rombongan
                      </th>
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Jadwal Kunjungan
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
                    {tickets.map((ticket) => {
                      const st = STATUS_STYLE[ticket.status];
                      const isCheckingIn = scanningCode === ticket.code;

                      return (
                        <tr
                          key={ticket.id}
                          className="text-[13px] text-neutral-600 transition hover:bg-neutral-50/60"
                        >
                          <th
                            scope="row"
                            className="px-5 py-3 text-left font-mono text-xs font-medium text-neutral-800"
                          >
                            <div>{ticket.code}</div>
                            <div className="mt-0.5 font-mono text-[11px] font-normal text-neutral-400">
                              {ticket.bookingCode}
                            </div>
                          </th>

                          <td
                            data-label="Pengunjung"
                            className="px-5 py-3 font-medium text-neutral-900"
                          >
                            {ticket.customer}
                          </td>

                          <td
                            data-label="Paket"
                            className="px-5 py-3 tabular-nums"
                          >
                            <span>
                              {ticket.paket}{" "}
                              <span className="text-neutral-400">
                                ({ticket.visitorCount} org)
                              </span>
                            </span>
                          </td>

                          <td
                            data-label="Jadwal"
                            className="whitespace-nowrap px-5 py-3 tabular-nums"
                          >
                            <span>
                              {formatDate(ticket.visitDate)}
                              {ticket.scannedAt ? (
                                <span className="block text-[11px] text-neutral-400">
                                  Masuk {ticket.scannedAt.slice(11, 16).replace(":", ".")}
                                </span>
                              ) : null}
                            </span>
                          </td>

                          <td data-label="Status" className="px-5 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${st.badge}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${st.dot}`}
                              />
                              {st.label}
                            </span>
                          </td>

                          <td
                            data-actions="true"
                            className="whitespace-nowrap px-5 py-3 text-right"
                          >
                            {ticket.status === "active" ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void validateCode(ticket.code)}
                                  disabled={scanningCode !== null}
                                  className="whitespace-nowrap rounded-lg bg-grove-800 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-grove-900 disabled:opacity-50"
                                >
                                  {isCheckingIn ? "Proses..." : "Check-in"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => promptCancelTicket(ticket)}
                                  disabled={cancellingId === ticket.id}
                                  className="whitespace-nowrap rounded-lg border border-neutral-200 px-2.5 py-1 text-xs font-semibold text-neutral-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                >
                                  Batalkan
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-neutral-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {total > PAGE_SIZE ? (
              <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-3 text-xs text-neutral-500 sm:px-5">
                <span className="tabular-nums">
                  {start + 1}–{Math.min(start + PAGE_SIZE, total)} dari {total} tiket
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Halaman sebelumnya"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-40"
                  >
                    <IconChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Halaman berikutnya"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-40"
                  >
                    <IconChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : null}
          </>
        ) : (
          /* Tab 2: Riwayat Scan */
          <>
            {scans.length === 0 ? (
              <div className="px-5 py-12 text-center text-xs text-neutral-400">
                Belum ada riwayat pemindaian tiket.
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel riwayat scan tiket"
                className="data-table-wrapper focus:outline-none focus-visible:ring-2 focus-visible:ring-grove-600/40"
              >
                <table className="data-table text-left">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50/95 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase">
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Kode Tiket
                      </th>
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Pengunjung
                      </th>
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Waktu Scan
                      </th>
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Petugas
                      </th>
                      <th scope="col" className="border-b border-neutral-200 px-5 py-2.5">
                        Hasil
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-neutral-200/70">
                    {scans.map((scan) => {
                      const badge = SCAN_BADGE[scan.result];
                      return (
                        <tr
                          key={scan.id}
                          className="text-[13px] text-neutral-600 transition hover:bg-neutral-50/60"
                        >
                          <th
                            scope="row"
                            className="px-5 py-3 text-left font-mono text-xs font-medium text-neutral-800"
                          >
                            {scan.ticketCode}
                          </th>
                          <td
                            data-label="Pengunjung"
                            className="px-5 py-3 font-medium text-neutral-900"
                          >
                            {scan.customer}
                          </td>
                          <td
                            data-label="Waktu Scan"
                            className="whitespace-nowrap px-5 py-3 tabular-nums"
                          >
                            {formatDateTime(scan.scannedAt)}
                          </td>
                          <td data-label="Petugas" className="px-5 py-3">
                            {scan.admin ?? "Admin"}
                          </td>
                          <td data-label="Hasil" className="px-5 py-3">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.badge}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                              />
                              {badge.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {/* Camera / Image QR & Barcode Scanner Modal */}
      <QrScannerDialog
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(scannedCode) => {
          void validateCode(scannedCode);
        }}
      />

      {/* Native <dialog> Confirmation for Ticket Cancellation */}
      <dialog
        ref={cancelDialogRef}
        onClose={() => setTicketToCancel(null)}
        aria-labelledby="cancel-ticket-dialog-title"
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-neutral-200 bg-white p-5 text-left shadow-xl"
      >
        <h1
          id="cancel-ticket-dialog-title"
          className="text-sm font-bold text-neutral-900"
        >
          Batalkan Tiket?
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
          Tiket{" "}
          <span className="font-mono font-semibold text-neutral-800">
            {ticketToCancel?.code}
          </span>{" "}
          milik <strong>{ticketToCancel?.customer}</strong> akan dinonaktifkan dan tidak dapat dipakai masuk.
        </p>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={closeCancelDialog}
            disabled={cancellingId !== null}
            className="rounded-lg border border-neutral-200 px-3.5 py-1.5 text-xs font-semibold text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-60"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={() => void confirmCancelTicket()}
            disabled={cancellingId !== null}
            className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {cancellingId !== null ? "Membatalkan..." : "Ya, Batalkan"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
