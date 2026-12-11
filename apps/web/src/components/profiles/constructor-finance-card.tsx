import { Link } from "@/i18n/navigation";
import type { getConstructorFinanceProfile } from "@/lib/data/finance";

type ConstructorFinanceData = NonNullable<Awaited<ReturnType<typeof getConstructorFinanceProfile>>>;

export function ConstructorFinanceCard({ data }: { data: ConstructorFinanceData | null }) {
  if (!data) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-bold">2026 Economics & Prize Money</h2>
          <p className="text-white/50 font-mono text-xs mt-0.5">
            {data.chassis} · {data.powerUnit} ({data.isWorksTeam ? "Works Team" : "Customer Supply"}) ·{" "}
            {data.headquarters}
          </p>
        </div>
        <Link href="/f1/finance" className="text-xs font-mono text-[#E10600] hover:underline">
          FULL F1 FINANCE HUB →
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">Live WCC Rank</p>
          <p className="font-display text-2xl font-bold mt-1">P{data.position}</p>
          <p className="text-[11px] font-mono text-white/45 mt-0.5">{data.points} pts</p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">Est. Prize Payout</p>
          <p className="font-display text-2xl font-bold mt-1 text-emerald-400">
            ${data.totalPayoutM}M
          </p>
          <p className="text-[11px] font-mono text-white/45 mt-0.5">
            Merit ${data.meritPayoutM}M
            {data.historicBonusM > 0 ? ` + $${data.historicBonusM}M` : ""}
          </p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">Cost Cap Spend</p>
          <p className="font-display text-2xl font-bold mt-1">${data.estimatedCapSpendM}M</p>
          <p className="text-[11px] font-mono text-white/45 mt-0.5">
            {data.capUtilizationPct}% of ${data.teamCostCapM}M cap
          </p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">Est. Total Budget</p>
          <p className="font-display text-2xl font-bold mt-1">${data.estimatedTotalSpendM}M</p>
          <p className="text-[11px] font-mono text-white/45 mt-0.5">
            Incl. ${data.driverPayrollM.toFixed(1)}M driver pay
          </p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">FIA Entry Fee</p>
          <p className="font-display text-2xl font-bold mt-1">-${data.fiaEntryFeeM}M</p>
          <p className="text-[11px] font-mono text-white/45 mt-0.5">
            Net ${data.netPrizeRevenueM}M
          </p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">Valuation / Damage</p>
          <p className="font-display text-2xl font-bold mt-1">${data.valuationBillions.toFixed(1)}B</p>
          <p className="text-[11px] font-mono text-[#E10600] mt-0.5">
            -${data.estimatedCrashDamageM.toFixed(2)}M crashes
          </p>
        </div>
      </div>

      {data.drivers.length > 0 && (
        <div className="bg-[#111] border border-white/10 rounded-lg p-4 flex flex-wrap items-center gap-3 text-xs font-mono">
          <span className="text-white/40 uppercase">2026 Driver Salaries:</span>
          {data.drivers.map((d) => (
            <Link
              key={d.driver_ref}
              href={`/f1/drivers/${d.driver_ref}`}
              className="px-2.5 py-1 rounded bg-white/5 border border-white/10 hover:border-[#E10600] transition-colors"
            >
              <span className="text-white font-semibold">{d.full_name}</span>:{" "}
              <span className="text-emerald-400 font-bold">${d.salary2026M}M</span>{" "}
              <span className="text-white/40">(thru {d.contractThrough})</span>
            </Link>
          ))}
          <span className="ml-auto text-white/40 font-sans">{data.historicBonusNote}</span>
        </div>
      )}
    </section>
  );
}
