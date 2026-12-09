"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartConfiguration,
} from "chart.js";
import type { RevenuePoint } from "@/types/dashboard.types";
import type { RevenueRange } from "@/hooks/useDashboard";

Chart.register(
  CategoryScale,
  LinearScale,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  Filler,
  Tooltip,
);

const RANGE_OPTIONS: Array<{ value: RevenueRange; label: string }> = [
  { value: "7d", label: "7 hari" },
  { value: "30d", label: "30 hari" },
  { value: "6m", label: "6 bulan" },
];

const rupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

function compactRupiah(value: number): string {
  if (value <= 0) return "Rp0";
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `Rp${Number.isInteger(jt) ? jt : jt.toFixed(1).replace(".", ",")}jt`;
  }
  if (value >= 1_000) {
    return `Rp${Math.round(value / 1_000)}rb`;
  }
  return rupiah(value);
}

export default function DashboardChart({
  data,
  range,
  onRangeChange,
}: {
  data: RevenuePoint[];
  range: RevenueRange;
  onRangeChange: (range: RevenueRange) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const total = useMemo(
    () => data.reduce((sum, item) => sum + item.nilai, 0),
    [data],
  );
  const max = useMemo(
    () => Math.max(...data.map((item) => item.nilai), 0),
    [data],
  );
  const hasData = max > 0;

  const activePoint =
    activeIndex !== null && data[activeIndex] ? data[activeIndex] : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasData) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    chartRef.current?.destroy();

    const labels = data.map((item) => item.label);
    const values = data.map((item) => item.nilai);
    const isDense = data.length > 12;

    const config: ChartConfiguration<"bar"> = {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Pendapatan",
            data: values,
            backgroundColor: values.map((v) =>
              v > 0 ? "#25592e" : "rgba(0,0,0,0)",
            ),
            hoverBackgroundColor: "#f96b1c",
            borderRadius: isDense ? 3 : 5,
            borderSkipped: false,
            maxBarThickness: isDense ? 14 : 36,
            categoryPercentage: isDense ? 0.78 : 0.65,
            barPercentage: 0.9,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 220 },
        interaction: {
          mode: "index",
          intersect: false,
        },
        onHover: (_event, elements) => {
          if (elements.length > 0) {
            setActiveIndex(elements[0]!.index);
          } else {
            setActiveIndex(null);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#171717",
            titleColor: "#a3a3a3",
            bodyColor: "#ffffff",
            titleFont: {
              family: "'Plus Jakarta Sans', system-ui, sans-serif",
              size: 11,
              weight: 500,
            },
            bodyFont: {
              family: "'Plus Jakarta Sans', system-ui, sans-serif",
              size: 12,
              weight: 700,
            },
            padding: 10,
            cornerRadius: 8,
            displayColors: false,
            callbacks: {
              title: (items) => items[0]?.label ?? "",
              label: (ctx) => rupiah(Number(ctx.parsed.y ?? 0)),
            },
          },
        },
        scales: {
          x: {
            border: { display: true, color: "#e5e5e5" },
            grid: { display: false },
            ticks: {
              color: "#737373",
              autoSkip: true,
              maxTicksLimit: isDense ? 6 : 8,
              maxRotation: 0,
              minRotation: 0,
              font: {
                family: "'Plus Jakarta Sans', system-ui, sans-serif",
                size: 11,
              },
            },
          },
          y: {
            beginAtZero: true,
            border: { display: false, dash: [4, 4] },
            grid: {
              color: "#f0f0f0",
            },
            ticks: {
              color: "#737373",
              maxTicksLimit: 4,
              padding: 8,
              font: {
                family: "'Plus Jakarta Sans', system-ui, sans-serif",
                size: 11,
              },
              callback: (val) => compactRupiah(Number(val)),
            },
          },
        },
      },
    };

    chartRef.current = new Chart(canvas, config);

    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, [data, hasData]);

  return (
    <section
      data-testid="dashboard-chart-container"
      className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-neutral-500">
            {activePoint
              ? `Pendapatan (${activePoint.label})`
              : "Pendapatan Terverifikasi"}
          </p>
          <p className="mt-1 text-xl font-bold tracking-tight text-neutral-950 tabular-nums sm:text-2xl">
            {activePoint ? rupiah(activePoint.nilai) : rupiah(total)}
          </p>
        </div>

        <div
          className="flex shrink-0 rounded-lg border border-neutral-200 bg-neutral-50 p-0.5"
          role="group"
          aria-label="Rentang grafik pendapatan"
        >
          {RANGE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setActiveIndex(null);
                onRangeChange(option.value);
              }}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                range === option.value
                  ? "bg-white text-neutral-900 shadow-2xs ring-1 ring-neutral-200/80"
                  : "text-neutral-500 hover:text-neutral-800"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {hasData ? (
        <div
          onMouseLeave={() => setActiveIndex(null)}
          className="relative mt-7 min-h-56 w-full min-w-0 flex-1 sm:mt-8 sm:min-h-60"
        >
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Grafik pendapatan terverifikasi rentang ${range}, total ${rupiah(total)}`}
          />
        </div>
      ) : (
        <div className="mt-7 flex min-h-56 flex-1 items-center justify-center rounded-lg border border-dashed border-neutral-200 bg-neutral-50/60 text-center text-xs text-neutral-400 sm:mt-8 sm:min-h-60">
          Belum ada pembayaran terverifikasi pada rentang ini.
        </div>
      )}
    </section>
  );
}
