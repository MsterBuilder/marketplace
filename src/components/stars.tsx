import type { RatingSummary } from "@/lib/ratings";

export function Stars({ value, className = "" }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span className={`text-amber-500 ${className}`} aria-label={`${value} out of 5 stars`}>
      {"★".repeat(full)}
      <span className="text-zinc-300 dark:text-zinc-600">{"★".repeat(5 - full)}</span>
    </span>
  );
}

export function RatingLine({ label, summary }: { label: string; summary?: RatingSummary }) {
  if (!summary?.count)
    return <span className="text-zinc-500">No {label.toLowerCase()} ratings yet</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <Stars value={summary.average} />
      <span className="font-medium">{summary.average.toFixed(1)}</span>
      <span className="text-zinc-500">
        as {label.toLowerCase()} ({summary.count} rating{summary.count === 1 ? "" : "s"})
      </span>
    </span>
  );
}
