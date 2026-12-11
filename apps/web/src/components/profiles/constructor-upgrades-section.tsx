import { Link } from "@/i18n/navigation";
import type { EnrichedUpgrade } from "@/lib/data/upgrades";

export function ConstructorUpgradesSection({
  upgrades,
  constructorName,
}: {
  upgrades: EnrichedUpgrade[];
  constructorName: string;
}) {
  if (!upgrades.length) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-bold">2026 Technical Upgrades</h2>
          <p className="text-white/50 font-mono text-xs mt-0.5">
            What {constructorName} changed across active aero, floor, cooling &amp; mechanical packages and measured race impact.
          </p>
        </div>
        <Link href="/f1/upgrades" className="text-xs font-mono text-[#E10600] hover:underline">
          ALL 2026 UPGRADES →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {upgrades.map((u) => {
          const positive = (u.paceDeltaPos ?? 0) > 0 || (u.pointsDeltaPerRace ?? 0) > 0;
          return (
            <article
              key={u.id}
              className="bg-[#111] border border-white/10 rounded-lg p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-white/10 text-white/80 uppercase">
                      {u.category}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#E10600]/20 text-[#ff6b66] uppercase">
                      {u.primaryGoal}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/5 text-white/50 uppercase">
                      {u.packageSize}
                    </span>
                  </div>
                  <Link
                    href={`/f1/seasons/2026/${u.round}`}
                    className="text-white/50 hover:text-[#E10600] shrink-0"
                  >
                    R{u.round} · {u.raceName} →
                  </Link>
                </div>
                <h3 className="font-display text-lg font-bold">{u.title}</h3>
                <p className="text-xs text-white/70 leading-relaxed">{u.whatItDoes}</p>
              </div>
              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono">
                <span className="text-white/40">
                  {u.avgFinishBefore != null && u.avgFinishAfter != null
                    ? `Avg Finish: P${u.avgFinishBefore} → P${u.avgFinishAfter}`
                    : "Baseline package"}
                </span>
                <span
                  className={`font-bold ${
                    u.round === 1
                      ? "text-white/50"
                      : positive
                        ? "text-emerald-400"
                        : "text-white/70"
                  }`}
                >
                  {u.paceDeltaLabel}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
