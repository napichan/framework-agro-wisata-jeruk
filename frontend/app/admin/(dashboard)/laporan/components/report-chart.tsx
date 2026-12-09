"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
  type ChartConfiguration,
} from "chart.js";
import { rupiah } from "@/hooks/useReports";
import type { ChartMode, ChartSeries } from "@/types/report.types";

Chart.register(
  CategoryScale,
  LinearScale,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
);

const MODES: Array<{ key: ChartMode; label: string }> = [
  { key: "harian", label: "Harian" },
  { key: "mingguan", label: "Mingguan" },
  { key: "bulanan", label: "Bulanan" },
];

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

export default function ReportChart({
  series: allSeries,
}: {
  series: Record<ChartMode, ChartSeries>;
}) {
  const [mode, setMode] = useState<ChartMode>("bulanan");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  const series = allSeries[mode];

  const { total, max, peakLabel } = useMemo(() => {
    const values = series.values;
    const sum = values.reduce((acc, v) => acc + v, 0);
    let maxVal = 0;
    let maxIdx = -1;
    values.forEach((v, idx) => {
      if (v > maxVal) {
        maxVal = v;
        maxIdx = idx;
      }
    });
    return {
      total: sum,
      max: maxVal,
      peakLabel: maxIdx >= 0 ? (series.labels[maxIdx] ?? "-") : "-",
    };
  }, [series]);

  const hasData = max > 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !hasData) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    chartRef.current?.destroy();

    const config: ChartConfiguration<"bar" | "line"> = {
      type: "bar",
      data: {
        labels: series.labels,
        datasets: [
          {
            type: "line",
            label: "Tren",
            data: series.values,
            borderColor: "#1d4726",
            borderWidth: 2,
            cubicInterpolationMode: "monotone",
            tension: 0.35,
            clip: false,
            pointRadius: 3.5,
            pointHoverRadius: 5,
            pointBackgroundColor: series.values.map((_, i) =>
              i === series.activeIndex ? "#f96b1c" : "#ffffff",
            ),
            pointBorderColor: "#1d4726",
            pointBorderWidth: 2,
            order: 1,
          },
          {
            type: "bar",
            label: "Pendapatan",
            data: series.values,
            backgroundColor: series.values.map((v, i) => {
              if (v <= 0) return "rgba(0,0,0,0)";
              return i === series.activeIndex
                ? "rgba(249, 107, 28, 0.85)"
                : "rgba(44, 111, 54, 0.22)";
            }),
            hoverBackgroundColor: "#25592e",
            borderRadius: 5,
            borderSkipped: false,
            maxBarThickness: 40,
            order: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 8, right: 4 } },
        animation: { duration: 220 },
        interaction: {
          mode: "index",
          intersect: false,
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
            filter: (item) => item.datasetIndex === 1,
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
              maxTicksLimit: 8,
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
            grid: { color: "#f0f0f0" },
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
  }, [series, hasData]);

  return (
    <section
      data-testid="report-chart-container"
      className="min-w-0 overflow-hidden rounded-xl border border-neutral-200 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-neutral-900">
            Grafik Pendapatan
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500 tabular-nums">
            Total periode ini: <span className="font-semibold text-neutral-800">{rupiah(total)}</span>
          </p>
        </div>

        <div
          className="flex shrink-0 items-center rounded-lg border border-neutral-200 bg-neutral-50 p-0.5"
          role="group"
          aria-label="Periode grafik laporan"
        >
          {MODES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setMode(item.key)}
              aria-pressed={mode === item.key}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                mode === item.key
                  ? "bg-white text-neutral-900 shadow-2xs ring-1 ring-neutral-200/80"
                  : "text-neutral-500 hover:text-neutral-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {hasData ? (
        <div className="relative mt-5 h-56 w-full min-w-0 sm:h-64">
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Grafik laporan pendapatan periode ${mode}, tertinggi ${rupiah(max)}`}
          />
        </div>
      ) : (
        <div className="mt-5 flex h-56 items-center justify-center rounded-lg border border-dashed border-neutral-200 bg-neutral-50/60 text-center text-xs text-neutral-400 sm:h-64">
          Belum ada pendapatan terverifikasi pada periode {mode}.
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-grove-600/30 ring-1 ring-grove-600/40" />
            Realisasi
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-brand-500" />
            Periode Aktif
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3.5 bg-grove-800" />
            Garis Tren
          </span>
        </div>

        {hasData ? (
          <span className="tabular-nums text-neutral-500">
            Puncak: <strong className="font-semibold text-neutral-800">{peakLabel}</strong> ({rupiah(max)})
          </span>
        ) : null}
      </div>
    </section>
  );
}
