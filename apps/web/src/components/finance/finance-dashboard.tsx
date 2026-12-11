"use client";

import { useMemo, useState } from "react";
import { Link } from "@/i18n/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TeamLogo } from "@/components/ui/team-logo";
import { DriverAvatar } from "@/components/ui/driver-avatar";
import type {
  ConstructorFinanceRow,
  DriverFinanceRow,
  RegulationsConfig,
} from "@/lib/data/finance";

interface FinanceDashboardProps {
  seasonYear: number;
  standingsRound: number;
  regulations: RegulationsConfig;
  constructorPayouts: ConstructorFinanceRow[];
  driverSalaries: DriverFinanceRow[];
  totals: {
    totalPrizePoolDistributedM: number;
    totalDriverPayrollM: number;
    totalCrashDamageM: number;
    avgCapUtilizationPct: number;
    totalFiaEntryFeesM: number;
  };
}

const tabClass =
  "rounded-none data-[state=active]:bg-[#222] data-[state=active]:border-t-2 data-[state=active]:border-t-[#E10600] h-full px-4 font-mono text-xs shrink-0";

function computeSimFiaFeeM(rank: number, points: number, reg: RegulationsConfig): number {
  const perPt =
    rank === 1 ? reg.fiaEntryFee.championPerPointUsd : reg.fiaEntryFee.standardPerPointUsd;
  return Number(((reg.fiaEntryFee.baseUsd + points * perPt) / 1_000_000).toFixed(2));
}

export function FinanceDashboard({
  seasonYear,
  standingsRound,
  regulations,
  constructorPayouts,
  driverSalaries,
  totals,
}: FinanceDashboardProps) {
  const [simTeamRef, setSimTeamRef] = useState(constructorPayouts[0]?.constructor_ref ?? "mercedes");
  const [simTargetRank, setSimTargetRank] = useState<number>(1);
  const [salarySort, setSalarySort] = useState<"salary" | "career" | "points" | "value">("salary");
  const [expandedDriverRef, setExpandedDriverRef] = useState<string | null>(
    driverSalaries[0]?.driver_ref ?? null
  );

  const selectedTeam = useMemo(
    () =>
      constructorPayouts.find((c) => c.constructor_ref === simTeamRef) ?? constructorPayouts[0],
    [constructorPayouts, simTeamRef]
  );

  const simulated = useMemo(() => {
    if (!selectedTeam) return null;
    const payoutMap = regulations.positionPayoutsM as Record<string, number>;
    const targetMeritM = payoutMap[String(simTargetRank)] ?? 51;
    const targetTotalM = Number((targetMeritM + selectedTeam.historicBonusM).toFixed(2));
    const currentFeeM = selectedTeam.fiaEntryFeeM;
    const targetFeeM = computeSimFiaFeeM(simTargetRank, selectedTeam.points, regulations);
    const deltaM = Number((targetTotalM - selectedTeam.totalPayoutM).toFixed(2));
    const netTargetM = Number((targetTotalM - targetFeeM).toFixed(2));
    return {
      targetMeritM,
      targetTotalM,
      currentFeeM,
      targetFeeM,
      deltaM,
      netTargetM,
    };
  }, [selectedTeam, simTargetRank, regulations]);

  const sortedDrivers = useMemo(() => {
    const copy = [...driverSalaries];
    if (salarySort === "career") {
      return copy.sort((a, b) => b.estimatedCareerEarningsM - a.estimatedCareerEarningsM);
    }
    if (salarySort === "points") {
      return copy.sort((a, b) => b.points - a.points || b.salary2026M - a.salary2026M);
    }
    if (salarySort === "value") {
      return copy.sort((a, b) => {
        if (a.costPerPointK == null && b.costPerPointK == null) return a.salary2026M - b.salary2026M;
        if (a.costPerPointK == null) return 1;
        if (b.costPerPointK == null) return -1;
        return a.costPerPointK - b.costPerPointK;
      });
    }
    return copy.sort((a, b) => b.salary2026M - a.salary2026M || b.points - a.points);
  }, [driverSalaries, salarySort]);

  const driversByDamage = useMemo(
    () => [...driverSalaries].sort((a, b) => b.crashDamage2026K - a.crashDamage2026K),
    [driverSalaries]
  );

  const teamsByDamage = useMemo(
    () => [...constructorPayouts].sort((a, b) => b.estimatedCrashDamageM - a.estimatedCrashDamageM),
    [constructorPayouts]
  );

  return (
    <div className="space-y-8">
      <div className="bg-[#111] border border-white/10 rounded-lg px-4 py-3 text-xs font-mono text-white/60">
        Figures combine live {seasonYear} WCC/WDC standings (through Round {standingsRound}) with publicly
        reported paddock estimates (Forbes, RacingNews365, and {regulations.concordeAgreement} FIA Financial
        Regulations). Contracts and exact FOM commercial payouts remain confidential.
      </div>

      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          {
            label: "2026 Team Cost Cap",
            value: `$${regulations.teamCostCapM}M`,
            sub: `+$${regulations.extraRaceAllowanceM}M/race > 24`,
          },
          {
            label: "Power Unit Cap",
            value: `$${regulations.powerUnitCostCapM}M`,
            sub: "Separate PU manufacturer limit",
          },
          {
            label: "Est. Prize Distribution",
            value: `$${totals.totalPrizePoolDistributedM.toFixed(0)}M`,
            sub: `Across ${constructorPayouts.length} constructors`,
          },
          {
            label: "Grid Driver Payroll",
            value: `$${totals.totalDriverPayrollM.toFixed(1)}M`,
            sub: "Base retainers (excl. bonuses)",
          },
          {
            label: "Est. Crash Damage",
            value: `$${totals.totalCrashDamageM.toFixed(1)}M`,
            sub: "2026 Destructors' repair bill",
          },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#111] border border-white/10 rounded-lg p-4">
            <p className="text-[10px] font-mono text-white/40 uppercase">{kpi.label}</p>
            <p className="font-display text-2xl font-bold mt-1 text-white">{kpi.value}</p>
            <p className="text-[11px] font-mono text-white/45 mt-1">{kpi.sub}</p>
          </div>
        ))}
      </section>

      <Tabs defaultValue="prize" className="space-y-6">
        <TabsList className="bg-[#111] border border-white/10 p-0 h-11 rounded-md w-full justify-start overflow-x-auto">
          <TabsTrigger value="prize" className={tabClass}>
            PRIZE MONEY & RANK PAYOUTS
          </TabsTrigger>
          <TabsTrigger value="budgets" className={tabClass}>
            TEAM BUDGETS & COST CAP
          </TabsTrigger>
          <TabsTrigger value="salaries" className={tabClass}>
            DRIVER SALARIES & VALUE
          </TabsTrigger>
          <TabsTrigger value="damage" className={tabClass}>
            CRASH DAMAGE (DESTRUCTORS&apos;)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="prize" className="space-y-6">
          <div className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold">
                  Constructor Payouts by Championship Rank
                </h2>
                <p className="text-xs font-mono text-white/50 mt-0.5">
                  Every WCC rank shifts ~${9}M in merit revenue. Cadillac paid a ${regulations.cadillacAntiDilutionM}M anti-dilution fee split among the 10 incumbent teams.
                </p>
              </div>
              <span className="text-xs font-mono text-[#E10600]">
                Est. Total F1 Prize Fund: ${regulations.prizePoolEstimatedB}B
              </span>
            </div>

            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={constructorPayouts} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke="#ffffff50"
                    tick={{ fontSize: 10, fill: "#ffffff80" }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={55}
                  />
                  <YAxis stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} unit="M" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#181818",
                      border: "1px solid rgba(255,255,255,0.12)",
                      fontSize: "12px",
                    }}
                    formatter={(val) => `$${val}M`}
                  />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="meritPayoutM" name="WCC Merit Payout ($M)" stackId="a" fill="#E10600" />
                  <Bar
                    dataKey="historicBonusM"
                    name="Heritage / CCB Bonus ($M)"
                    stackId="a"
                    fill="#D4AF37"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-4">
            <h3 className="font-mono text-xs text-white/40 uppercase tracking-wider">
              Interactive Rank Payout Simulator
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-[11px] font-mono text-white/50 mb-1.5">
                  SELECT CONSTRUCTOR
                </label>
                <select
                  value={simTeamRef}
                  onChange={(e) => {
                    const nextRef = e.target.value;
                    setSimTeamRef(nextRef);
                    const found = constructorPayouts.find((c) => c.constructor_ref === nextRef);
                    if (found) setSimTargetRank(found.position);
                  }}
                  className="w-full bg-[#1a1a1a] border border-white/15 rounded px-3 py-2 text-sm text-white font-mono"
                >
                  {constructorPayouts.map((c) => (
                    <option key={c.constructor_ref} value={c.constructor_ref}>
                      P{c.position} · {c.name} ({c.points} pts)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono text-white/50 mb-1.5">
                  SIMULATED WCC FINISH: <span className="text-[#E10600] font-bold">P{simTargetRank}</span>
                </label>
                <input
                  type="range"
                  min={1}
                  max={11}
                  value={simTargetRank}
                  onChange={(e) => setSimTargetRank(Number(e.target.value))}
                  className="w-full accent-[#E10600]"
                />
              </div>
              {selectedTeam && simulated && (
                <div className="bg-black/40 border border-white/10 rounded p-3 font-mono text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-white/50">Simulated Total Payout:</span>
                    <span className="font-bold text-white">${simulated.targetTotalM}M</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/50">Change vs P{selectedTeam.position}:</span>
                    <span
                      className={`font-bold ${
                        simulated.deltaM > 0
                          ? "text-emerald-400"
                          : simulated.deltaM < 0
                            ? "text-[#E10600]"
                            : "text-white/70"
                      }`}
                    >
                      {simulated.deltaM > 0 ? "+" : ""}
                      {simulated.deltaM}M
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white/50">Net After FIA Entry Fee:</span>
                    <span className="text-white/80">${simulated.netTargetM}M</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#111] border border-white/10 rounded-lg overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[780px]">
              <thead className="bg-white/5 font-mono text-[11px] text-white/50 uppercase border-b border-white/10">
                <tr>
                  <th className="p-3.5">WCC</th>
                  <th className="p-3.5">Constructor</th>
                  <th className="p-3.5 text-right">Pts</th>
                  <th className="p-3.5 text-right">Merit ($M)</th>
                  <th className="p-3.5 text-right">Legacy Bonus</th>
                  <th className="p-3.5 text-right">Est. Total</th>
                  <th className="p-3.5 text-right">FIA Entry Fee</th>
                  <th className="p-3.5 text-right">Net Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono text-xs">
                {constructorPayouts.map((team) => (
                  <tr key={team.constructor_ref} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-bold text-white/70">P{team.position}</td>
                    <td className="p-3.5 font-sans">
                      <Link
                        href={`/f1/constructors/${team.constructor_ref}`}
                        className="flex items-center gap-2.5 font-semibold hover:text-[#E10600]"
                      >
                        <TeamLogo
                          constructorRef={team.constructor_ref}
                          name={team.name}
                          logoUrl={team.logoUrl}
                          color={team.color}
                          size={20}
                        />
                        <span>{team.name}</span>
                      </Link>
                    </td>
                    <td className="p-3.5 text-right">{team.points}</td>
                    <td className="p-3.5 text-right">${team.meritPayoutM}M</td>
                    <td className="p-3.5 text-right text-amber-300">
                      {team.historicBonusM > 0 ? `$${team.historicBonusM}M` : "—"}
                    </td>
                    <td className="p-3.5 text-right font-bold text-emerald-400">
                      ${team.totalPayoutM}M
                    </td>
                    <td className="p-3.5 text-right text-white/60">-${team.fiaEntryFeeM}M</td>
                    <td className="p-3.5 text-right font-bold text-white">${team.netPrizeRevenueM}M</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="budgets" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-4">
              <h2 className="font-display text-xl font-bold">
                Cap-Regulated vs. Total Team Spending ($M)
              </h2>
              <p className="text-xs font-mono text-white/50">
                Total spending exceeds the ${regulations.teamCostCapM}M chassis cap via excluded driver retainers, top-3 exec pay, marketing, and FIA entry fees.
              </p>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={constructorPayouts} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis
                      dataKey="name"
                      stroke="#ffffff50"
                      tick={{ fontSize: 10, fill: "#ffffff80" }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={55}
                    />
                    <YAxis stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} unit="M" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid rgba(255,255,255,0.12)",
                        fontSize: "12px",
                      }}
                      formatter={(val) => `$${val}M`}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar dataKey="estimatedCapSpendM" name="Cost Cap Spend ($M)" fill="#38BDF8" />
                    <Bar dataKey="estimatedTotalSpendM" name="Est. Total Spend ($M)" fill="#E10600" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-4">
              <h2 className="font-display text-xl font-bold">
                Cost Cap Evolution (2021–2026) & Exclusions
              </h2>
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height={190}>
                  <BarChart data={regulations.costCapHistory} margin={{ top: 5, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis dataKey="year" stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} />
                    <YAxis stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} unit="M" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid rgba(255,255,255,0.12)",
                        fontSize: "12px",
                      }}
                      formatter={(val) => `$${val}M`}
                    />
                    <Bar dataKey="capM" name="FIA Cost Cap ($M)">
                      {regulations.costCapHistory.map((item) => (
                        <Cell
                          key={item.year}
                          fill={item.year === 2026 ? "#E10600" : "#52525B"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs font-mono text-white/60 pt-2 border-t border-white/10">
                {regulations.exclusions.map((ex) => (
                  <li key={ex} className="truncate">
                    • {ex}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-[#111] border border-white/10 rounded-lg overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[820px]">
              <thead className="bg-white/5 font-mono text-[11px] text-white/50 uppercase border-b border-white/10">
                <tr>
                  <th className="p-3.5">Constructor</th>
                  <th className="p-3.5">Chassis / PU</th>
                  <th className="p-3.5 text-right">Cap Spend</th>
                  <th className="p-3.5 text-right">Total Spend</th>
                  <th className="p-3.5 text-right">Driver Payroll</th>
                  <th className="p-3.5 text-right">CapEx (4yr)</th>
                  <th className="p-3.5 text-right">Forbes Val.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono text-xs">
                {constructorPayouts.map((team) => (
                  <tr key={team.constructor_ref} className="hover:bg-white/[0.02]">
                    <td className="p-3.5 font-sans">
                      <Link
                        href={`/f1/constructors/${team.constructor_ref}`}
                        className="flex items-center gap-2.5 font-semibold hover:text-[#E10600]"
                      >
                        <TeamLogo
                          constructorRef={team.constructor_ref}
                          name={team.name}
                          logoUrl={team.logoUrl}
                          color={team.color}
                          size={20}
                        />
                        <div>
                          <div>{team.name}</div>
                          <div className="text-[10px] font-mono text-white/40">
                            {team.isWorksTeam ? "WORKS" : "CUSTOMER"}
                          </div>
                        </div>
                      </Link>
                    </td>
                    <td className="p-3.5">
                      <div className="text-white/90">{team.chassis}</div>
                      <div className="text-[11px] text-white/45">{team.powerUnit}</div>
                    </td>
                    <td className="p-3.5 text-right">
                      <div>${team.estimatedCapSpendM}M</div>
                      <div className="w-20 ml-auto bg-white/10 h-1.5 rounded-full overflow-hidden mt-1">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${Math.min(100, team.capUtilizationPct)}%` }}
                        />
                      </div>
                    </td>
                    <td className="p-3.5 text-right font-bold">${team.estimatedTotalSpendM}M</td>
                    <td className="p-3.5 text-right text-white/80">${team.driverPayrollM.toFixed(1)}M</td>
                    <td className="p-3.5 text-right text-white/60">
                      ${team.capExAllowanceM}M ({team.capExTier})
                    </td>
                    <td className="p-3.5 text-right font-bold text-emerald-400">
                      ${team.valuationBillions.toFixed(1)}B
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="salaries" className="space-y-6">
          <div className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold">
                  {seasonYear} Driver Salaries & Constructor Payroll History
                </h2>
                <p className="text-xs font-mono text-white/50 mt-0.5">
                  Click any driver row to preview year-by-year pay across constructors, or open their profile for complete history.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                {(
                  [
                    ["salary", "2026 Salary"],
                    ["career", "Career Total"],
                    ["points", "Points"],
                    ["value", "Best $/Point"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSalarySort(key)}
                    className={`px-2.5 py-1.5 rounded border transition-colors ${
                      salarySort === key
                        ? "bg-[#E10600] border-[#E10600] text-white font-bold"
                        : "bg-white/5 border-white/10 text-white/70 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={sortedDrivers.slice(0, 12)} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                  <XAxis
                    dataKey="full_name"
                    stroke="#ffffff50"
                    tick={{ fontSize: 10, fill: "#ffffff80" }}
                    interval={0}
                    angle={-20}
                    textAnchor="end"
                    height={55}
                  />
                  <YAxis stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} unit="M" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#181818",
                      border: "1px solid rgba(255,255,255,0.12)",
                      fontSize: "12px",
                    }}
                    formatter={(val) => `$${val}M`}
                  />
                  <Bar dataKey="salary2026M" name="2026 Base Salary ($M)" radius={[4, 4, 0, 0]}>
                    {sortedDrivers.slice(0, 12).map((d) => (
                      <Cell key={d.driver_ref} fill={d.teamColor} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[#111] border border-white/10 rounded-lg overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[780px]">
              <thead className="bg-white/5 font-mono text-[11px] text-white/50 uppercase border-b border-white/10">
                <tr>
                  <th className="p-3.5">Driver</th>
                  <th className="p-3.5">Team</th>
                  <th className="p-3.5 text-right">Base Salary</th>
                  <th className="p-3.5 text-right">Contract</th>
                  <th className="p-3.5 text-right">2026 Pts</th>
                  <th className="p-3.5 text-right">Cost / Pt</th>
                  <th className="p-3.5 text-right">Career Est.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono text-xs">
                {sortedDrivers.map((d) => {
                  const isOpen = expandedDriverRef === d.driver_ref;
                  return (
                    <>
                      <tr
                        key={d.driver_ref}
                        onClick={() => setExpandedDriverRef(isOpen ? null : d.driver_ref)}
                        className="hover:bg-white/[0.03] cursor-pointer"
                      >
                        <td className="p-3.5 font-sans">
                          <div className="flex items-center gap-2.5">
                            <DriverAvatar
                              driverRef={d.driver_ref}
                              name={d.full_name}
                              headshotUrl={d.headshotUrl}
                              size={26}
                            />
                            <div>
                              <Link
                                href={`/f1/drivers/${d.driver_ref}`}
                                onClick={(e) => e.stopPropagation()}
                                className="font-bold hover:text-[#E10600]"
                              >
                                {d.full_name}
                              </Link>
                              <div className="text-[10px] font-mono text-white/40">{d.bonusNote}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: d.teamColor }}
                            />
                            <span className="font-sans text-white/80">{d.teamName}</span>
                          </span>
                        </td>
                        <td className="p-3.5 text-right font-bold text-emerald-400">
                          ${d.salary2026M}M
                        </td>
                        <td className="p-3.5 text-right text-white/70">{d.contractThrough}</td>
                        <td className="p-3.5 text-right">{d.points}</td>
                        <td className="p-3.5 text-right text-white/75">
                          {d.costPerPointK != null ? `$${d.costPerPointK.toLocaleString()}K` : "—"}
                        </td>
                        <td className="p-3.5 text-right font-bold">${d.estimatedCareerEarningsM}M</td>
                      </tr>
                      {isOpen && (
                        <tr key={`${d.driver_ref}-history`} className="bg-black/40">
                          <td colSpan={7} className="px-5 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[10px] text-white/40 uppercase mr-2">
                                Constructor Salary Timeline:
                              </span>
                              {d.history.map((h) => (
                                <span
                                  key={`${h.year}-${h.team}`}
                                  className="px-2 py-1 rounded bg-white/5 border border-white/10 text-[11px]"
                                >
                                  <span className="text-white/50">{h.year}</span> ·{" "}
                                  <span className="text-white/90">{h.team}</span>:{" "}
                                  <span className="text-emerald-400 font-bold">${h.salaryM}M</span>
                                </span>
                              ))}
                              <Link
                                href={`/f1/drivers/${d.driver_ref}`}
                                className="ml-auto text-[11px] text-[#E10600] hover:underline"
                              >
                                FULL PROFILE →
                              </Link>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="damage" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-4">
              <h2 className="font-display text-xl font-bold">
                Team Crash Damage vs. Cost Cap ($M)
              </h2>
              <p className="text-xs font-mono text-white/50">
                Unlike driver salaries, crash repairs count inside the ${regulations.teamCostCapM}M FIA cost cap — directly draining upgrade budgets.
              </p>
              <div className="h-[280px] w-full">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={teamsByDamage} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                    <XAxis
                      dataKey="name"
                      stroke="#ffffff50"
                      tick={{ fontSize: 10, fill: "#ffffff80" }}
                      interval={0}
                      angle={-20}
                      textAnchor="end"
                      height={55}
                    />
                    <YAxis stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} unit="M" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#181818",
                        border: "1px solid rgba(255,255,255,0.12)",
                        fontSize: "12px",
                      }}
                      formatter={(val) => `$${val}M`}
                    />
                    <Bar dataKey="estimatedCrashDamageM" name="Est. 2026 Damage ($M)" radius={[4, 4, 0, 0]}>
                      {teamsByDamage.map((t) => (
                        <Cell key={t.constructor_ref} fill={t.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-3">
              <h2 className="font-display text-xl font-bold">
                2026 Destructors&apos; Driver Standings
              </h2>
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {driversByDamage.map((d, idx) => (
                  <div
                    key={d.driver_ref}
                    className="flex items-center justify-between py-2 px-3 rounded bg-white/[0.03] border border-white/5 text-xs font-mono"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-white/40 w-5">{idx + 1}.</span>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: d.teamColor }}
                      />
                      <Link
                        href={`/f1/drivers/${d.driver_ref}`}
                        className="font-sans font-semibold truncate hover:text-[#E10600]"
                      >
                        {d.full_name}
                      </Link>
                      <span className="text-white/40 hidden sm:inline">({d.teamName})</span>
                    </div>
                    <span className="font-bold text-[#E10600] shrink-0">
                      ${d.crashDamage2026K.toLocaleString()}K
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
