import Link from "next/link";
import type { DashboardStat } from "@/types/dashboard.types";

export default function StartCard({
  stat,
  href,
  highlight = false,
}: {
  stat: DashboardStat;
  href?: string;
  highlight?: boolean;
}) {
  const inner = (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {highlight ? (
            <span
              className="h-2 w-2 shrink-0 rounded-full bg-amber-500"
              aria-hidden="true"
            />
          ) : null}
          <p className="line-clamp-2 text-xs font-medium leading-tight text-neutral-500">
            {stat.label}
          </p>
        </div>

        {href ? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-neutral-700"
          >
            <path d="M7 17L17 7M9 7h8v8" />
          </svg>
        ) : null}
      </div>

      <div className="mt-3">
        <p className="truncate text-xl font-bold tracking-tight text-neutral-950 tabular-nums sm:text-2xl">
          {stat.value}
        </p>

        {stat.hint ? (
          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-neutral-500 tabular-nums">
            {stat.hint}
          </p>
        ) : null}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group block p-4 transition hover:bg-neutral-50/80 sm:p-5"
      >
        {inner}
      </Link>
    );
  }

  return <div className="p-4 sm:p-5">{inner}</div>;
}
