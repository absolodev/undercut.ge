import { Link } from "@/i18n/navigation";
import { TeamLogo } from "@/components/ui/team-logo";
import type { EnrichedUpgrade } from "@/lib/data/upgrades";

export function RaceUpgradesSection({ upgrades }: { upgrades: EnrichedUpgrade[] }) {
  if (!upgrades.length) return null;

  return (
    <section className="space-y-4 mt-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-bold">Upgrades Introduced at This Grand Prix</h2>
          <p className="text-white/50 font-mono text-xs mt-0.5">
            Constructor technical packages brought to this weekend and subsequent performance change.
          </p>
        </div>
        <Link href="/f1/upgrades" className="text-xs font-mono text-[#E10600] hover:underline">
          ALL 2026 UPGRADES →
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {upgrades.map((u) => (
          <article key={u.id} className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Link
                href={`/f1/constructors/${u.constructor_ref}`}
                className="flex items-center gap-2 font-bold text-sm hover:text-[#E10600]"
              >
                <TeamLogo
                  constructorRef={u.constructor_ref}
                  name={u.constructorName}
                  logoUrl={u.logoUrl}
                  color={u.teamColor}
                  size={18}
                />
                <span>{u.constructorName}</span>
              </Link>
              <div className="flex gap-1.5 font-mono text-[10px]">
                <span className="px-2 py-0.5 rounded bg-white/10 text-white/80 uppercase">
                  {u.category}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#E10600]/20 text-[#ff6b66] uppercase">
                  {u.primaryGoal}
                </span>
              </div>
            </div>
            <h3 className="font-display text-lg font-bold">{u.title}</h3>
            <p className="text-xs text-white/70 leading-relaxed">{u.whatItDoes}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
