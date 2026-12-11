import { Link } from "@/i18n/navigation";
import type { ConstructorReliabilityPitRow } from "@/lib/data/season-analytics";

function formatStopSec(ms: number | null): string {
  if (ms == null) return "—";
  return `${(ms / 1000).toFixed(2)}s`;
}

export function SeasonReliabilityAndPits({
  rows,
  year,
}: {
  rows: ConstructorReliabilityPitRow[];
  year: number;
}) {
  if (!rows.length) return null;

  const hasPits = rows.some((r) => r.fastestStopMs != null);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-bold">{year} Reliability & Pit Crew Performance</h2>
        <p className="text-xs font-mono text-white/50 mt-0.5">
          Classified finish rate, DNFs, and box-stop speed computed from official race classifications &amp; pit telemetry.
        </p>
      </div>

      <div className="bg-[#111] border border-white/10 rounded-lg overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[760px]">
          <thead className="bg-white/5 font-mono text-[11px] text-white/50 uppercase border-b border-white/10">
            <tr>
              <th className="p-3.5">Constructor</th>
              <th className="p-3.5 text-right">Starts</th>
              <th className="p-3.5 text-right">Classified</th>
              <th className="p-3.5 text-right">DNFs</th>
              <th className="p-3.5 text-right">Finish Rate</th>
              <th className="p-3.5 text-right">Podiums</th>
              {hasPits && (
                <>
                  <th className="p-3.5 text-right">Pit Stops</th>
                  <th className="p-3.5 text-right">Fastest Stop</th>
                  <th className="p-3.5 text-right">Avg Stop</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 font-mono text-xs">
            {rows.map((row) => (
              <tr key={row.constructor_ref} className="hover:bg-white/[0.02]">
                <td className="p-3.5 font-sans">
                  <Link
                    href={`/f1/constructors/${row.constructor_ref}`}
                    className="inline-flex items-center gap-2 font-semibold hover:text-[#E10600]"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: row.color }}
                    />
                    <span>{row.name}</span>
                  </Link>
                </td>
                <td className="p-3.5 text-right text-white/70">{row.starts}</td>
                <td className="p-3.5 text-right text-white/90">{row.classified}</td>
                <td className="p-3.5 text-right text-[#E10600]">{row.dnfs}</td>
                <td className="p-3.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <div className="w-16 bg-white/10 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${row.finishRatePct}%` }}
                      />
                    </div>
                    <span className="font-bold text-white">{row.finishRatePct}%</span>
                  </div>
                </td>
                <td className="p-3.5 text-right text-white/80">{row.podiums}</td>
                {hasPits && (
                  <>
                    <td className="p-3.5 text-right text-white/60">{row.totalStops}</td>
                    <td className="p-3.5 text-right font-bold text-emerald-400">
                      {formatStopSec(row.fastestStopMs)}
                    </td>
                    <td className="p-3.5 text-right text-white/80">
                      {formatStopSec(row.avgStopMs)}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
