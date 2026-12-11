import { formatElevationM, formatTimes } from "@/features/wrapped/format";
import type { PeakEquivalent, WrappedSummary } from "@/lib/types/wrapped";

export function ClimbingStory({ summary }: { summary: WrappedSummary }) {
  const comparisons = summary.comparisons;
  const total = comparisons.totalElevationGainMeters;
  const peakMax = Math.max(
    0,
    ...comparisons.peakEquivalents.map((peak) => peak.times),
  );

  return (
    <article className="flex h-full min-h-0 flex-col gap-3 overflow-hidden px-5 pb-5 pt-3 sm:gap-5 sm:px-8 sm:pb-10 sm:pt-4">
      <p className="text-xs font-semibold uppercase tracking-[0.32em] text-lime">
        Climbing legacy
      </p>
      <div>
        <p className="text-sm font-semibold text-muted">All-time elevation</p>
        <h2 className="mt-1 text-5xl font-extrabold leading-none tracking-tight text-foreground sm:text-7xl">
          {total === undefined ? "—" : formatElevationM(total)}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl border border-line bg-surface/70 px-3 py-2">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
            Biggest outing
          </p>
          <p className="mt-1 text-lg font-extrabold text-foreground">
            {comparisons.biggestClimb
              ? formatElevationM(comparisons.biggestClimb.value)
              : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface/70 px-3 py-2">
          <p className="text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted">
            Average climb
          </p>
          <p className="mt-1 text-lg font-extrabold text-foreground">
            {comparisons.averageElevationGainMeters === undefined
              ? "—"
              : formatElevationM(comparisons.averageElevationGainMeters)}
          </p>
        </div>
      </div>
      <ul className="flex min-h-0 flex-1 flex-col justify-end gap-2">
        {comparisons.peakEquivalents.length === 0 ? (
          <li className="text-sm text-muted">No elevation to stack against the peaks.</li>
        ) : (
          comparisons.peakEquivalents.map((peak) => (
            <PeakRow key={peak.name} peak={peak} peakMax={peakMax} />
          ))
        )}
      </ul>
    </article>
  );
}

function PeakRow({ peak, peakMax }: { peak: PeakEquivalent; peakMax: number }) {
  const width = peakMax === 0 ? 0 : Math.min((peak.times / peakMax) * 100, 100);
  return (
    <li className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="truncate text-sm font-bold text-foreground">{peak.name}</p>
        <p className="shrink-0 text-sm font-extrabold text-lime">{formatTimes(peak.times)}</p>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-lime" style={{ width: `${width}%` }} />
      </div>
    </li>
  );
}
