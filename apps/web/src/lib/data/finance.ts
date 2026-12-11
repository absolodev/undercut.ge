import { prisma } from "@pitwall/db";
import { CURRENT_SEASON } from "@/lib/config";
import { getLatestStandings } from "@/lib/data/current/season";
import { resolveConstructorColor, resolveConstructorLogoUrl } from "@/lib/assets/constructors";
import { resolveDriverHeadshotUrl } from "@/lib/assets/drivers";
import regulationsJson from "@pitwall/data/finance/regulations.json";
import teamBudgetsJson from "@pitwall/data/finance/team-budgets.json";
import driverSalariesJson from "@pitwall/data/finance/driver-salaries.json";

export interface SalaryHistoryEntry {
  year: number;
  constructor_ref: string;
  team: string;
  salaryM: number;
  note?: string;
}

export interface RawDriverSalary {
  driver_ref: string;
  salary2026M: number | null;
  bonusNote: string;
  contractThrough: string;
  estimatedCareerEarningsM: number;
  crashDamage2026K: number;
  history: SalaryHistoryEntry[];
}

export interface RawTeamBudget {
  constructor_ref: string;
  chassis: string;
  powerUnit: string;
  isWorksTeam: boolean;
  headquarters: string;
  teamPrincipal: string;
  estimatedCapSpendM: number;
  estimatedTotalSpendM: number;
  valuationBillions: number;
  capExTier: string;
  capExAllowanceM: number;
  historicBonusM: number;
  historicBonusNote: string;
  estimatedCrashDamageM: number;
  upgradePhilosophy: string;
}

export type RegulationsConfig = typeof regulationsJson;

export interface ConstructorFinanceRow extends RawTeamBudget {
  name: string;
  position: number;
  points: number;
  wins: number;
  color: string;
  logoUrl: string | null;
  meritPayoutM: number;
  totalPayoutM: number;
  fiaEntryFeeM: number;
  netPrizeRevenueM: number;
  driverPayrollM: number;
  capUtilizationPct: number;
}

export interface DriverFinanceRow {
  driver_ref: string;
  full_name: string;
  headshotUrl: string | null;
  constructor_ref: string;
  teamName: string;
  teamColor: string;
  position: number | null;
  points: number;
  wins: number;
  salary2026M: number;
  bonusNote: string;
  contractThrough: string;
  estimatedCareerEarningsM: number;
  crashDamage2026K: number;
  costPerPointK: number | null;
  history: SalaryHistoryEntry[];
}

const teamBudgets = teamBudgetsJson as RawTeamBudget[];
const driverSalaries = driverSalariesJson as RawDriverSalary[];
const regulations = regulationsJson as RegulationsConfig;

export function computeFiaEntryFeeM(position: number, points: number): number {
  const perPt =
    position === 1
      ? regulations.fiaEntryFee.championPerPointUsd
      : regulations.fiaEntryFee.standardPerPointUsd;
  return Number(((regulations.fiaEntryFee.baseUsd + points * perPt) / 1_000_000).toFixed(2));
}

export function computeMeritPayoutM(position: number): number {
  const map = regulations.positionPayoutsM as Record<string, number>;
  return map[String(position)] ?? 51;
}

async function getLatestDriverTeamsForSeason(seasonYear: number) {
  const rows = await prisma.$queryRaw<
    Array<{
      driver_ref: string;
      constructor_ref: string;
      team_name: string;
      color_primary: string | null;
    }>
  >`
    SELECT DISTINCT ON (d.driver_ref)
      d.driver_ref,
      c.constructor_ref,
      c.name AS team_name,
      c.color_primary
    FROM f1_results res
    JOIN f1_sessions s ON res.session_id = s.id AND s.session_type = 'R'
    JOIN f1_races r ON s.race_id = r.id
    JOIN f1_drivers d ON res.driver_id = d.id
    JOIN f1_constructors c ON res.constructor_id = c.id
    WHERE r.season_year = ${seasonYear}
    ORDER BY d.driver_ref, r.round DESC
  `;

  return new Map(rows.map((r) => [r.driver_ref, r]));
}

export async function getFinanceOverview(seasonYear: number = CURRENT_SEASON) {
  const refs = teamBudgets.map((b) => b.constructor_ref);
  const salaryDriverRefs = driverSalaries.map((d) => d.driver_ref);

  const [standings, dbConstructors, dbDrivers, driverTeamMap] = await Promise.all([
    getLatestStandings(seasonYear),
    prisma.f1_constructors.findMany({
      where: { constructor_ref: { in: refs } },
      select: { constructor_ref: true, name: true, color_primary: true, logo_url: true },
    }),
    prisma.f1_drivers.findMany({
      where: { driver_ref: { in: salaryDriverRefs } },
      select: { driver_ref: true, full_name: true, headshot_url: true },
    }),
    getLatestDriverTeamsForSeason(seasonYear),
  ]);

  const constructorStandingByRef = new Map(
    standings.constructors.map((s) => [s.constructor.constructor_ref, s])
  );
  const driverStandingByRef = new Map(
    standings.drivers.map((s) => [s.driver.driver_ref, s])
  );
  const dbConstructorMap = new Map(dbConstructors.map((c) => [c.constructor_ref, c]));
  const dbDriverMap = new Map(dbDrivers.map((d) => [d.driver_ref, d]));

  const activeSalaries: DriverFinanceRow[] = driverSalaries
    .filter((entry): entry is RawDriverSalary & { salary2026M: number } => entry.salary2026M != null)
    .map((entry) => {
      const dbDriver = dbDriverMap.get(entry.driver_ref);
      const standing = driverStandingByRef.get(entry.driver_ref);
      const teamInfo = driverTeamMap.get(entry.driver_ref);
      const fallbackTeam = entry.history[entry.history.length - 1];
      const constructorRef = teamInfo?.constructor_ref ?? fallbackTeam?.constructor_ref ?? "unknown";
      const teamName = teamInfo?.team_name ?? fallbackTeam?.team ?? "Independent";
      const teamColor = resolveConstructorColor(constructorRef, teamInfo?.color_primary) ?? "#888888";
      const points = Number(standing?.points ?? 0);
      const salary = entry.salary2026M;
      const costPerPointK = salary > 0 && points > 0 ? Math.round((salary * 1000) / points) : null;

      return {
        driver_ref: entry.driver_ref,
        full_name: dbDriver?.full_name ?? entry.driver_ref,
        headshotUrl: resolveDriverHeadshotUrl(entry.driver_ref, dbDriver?.headshot_url),
        constructor_ref: constructorRef,
        teamName,
        teamColor,
        position: standing?.position ?? null,
        points,
        wins: Number("wins" in (standing ?? {}) ? (standing as { wins: number }).wins : 0),
        salary2026M: salary,
        bonusNote: entry.bonusNote,
        contractThrough: entry.contractThrough,
        estimatedCareerEarningsM: entry.estimatedCareerEarningsM,
        crashDamage2026K: entry.crashDamage2026K,
        costPerPointK,
        history: entry.history,
      };
    })
    .sort((a, b) => b.salary2026M - a.salary2026M || b.points - a.points);

  const payrollByConstructor = new Map<string, number>();
  for (const d of activeSalaries) {
    payrollByConstructor.set(
      d.constructor_ref,
      Number(((payrollByConstructor.get(d.constructor_ref) ?? 0) + d.salary2026M).toFixed(2))
    );
  }

  const constructorPayouts: ConstructorFinanceRow[] = teamBudgets
    .map((budget, idx) => {
      const dbTeam = dbConstructorMap.get(budget.constructor_ref);
      const standing = constructorStandingByRef.get(budget.constructor_ref);
      const position = standing?.position ?? idx + 1;
      const points = Number(standing?.points ?? 0);
      const wins = Number("wins" in (standing ?? {}) ? (standing as { wins: number }).wins : 0);
      const meritPayoutM = computeMeritPayoutM(position);
      const totalPayoutM = Number((meritPayoutM + budget.historicBonusM).toFixed(2));
      const fiaEntryFeeM = computeFiaEntryFeeM(position, points);
      const netPrizeRevenueM = Number((totalPayoutM - fiaEntryFeeM).toFixed(2));
      const color = resolveConstructorColor(budget.constructor_ref, dbTeam?.color_primary) ?? "#888888";
      const logoUrl = resolveConstructorLogoUrl(budget.constructor_ref, dbTeam?.logo_url);

      return {
        ...budget,
        name: dbTeam?.name ?? budget.constructor_ref,
        position,
        points,
        wins,
        color,
        logoUrl,
        meritPayoutM,
        totalPayoutM,
        fiaEntryFeeM,
        netPrizeRevenueM,
        driverPayrollM: payrollByConstructor.get(budget.constructor_ref) ?? 0,
        capUtilizationPct: Math.round((budget.estimatedCapSpendM / regulations.teamCostCapM) * 100),
      };
    })
    .sort((a, b) => a.position - b.position || b.points - a.points);

  const totals = {
    totalPrizePoolDistributedM: Number(
      constructorPayouts.reduce((sum, t) => sum + t.totalPayoutM, 0).toFixed(1)
    ),
    totalDriverPayrollM: Number(
      activeSalaries.reduce((sum, d) => sum + d.salary2026M, 0).toFixed(1)
    ),
    totalCrashDamageM: Number(
      constructorPayouts.reduce((sum, t) => sum + t.estimatedCrashDamageM, 0).toFixed(2)
    ),
    avgCapUtilizationPct: Math.round(
      constructorPayouts.reduce((sum, t) => sum + t.capUtilizationPct, 0) /
        Math.max(1, constructorPayouts.length)
    ),
    totalFiaEntryFeesM: Number(
      constructorPayouts.reduce((sum, t) => sum + t.fiaEntryFeeM, 0).toFixed(2)
    ),
  };

  return {
    seasonYear,
    standingsRound: standings.round,
    regulations,
    constructorPayouts,
    driverSalaries: activeSalaries,
    totals,
  };
}

export async function getDriverFinanceProfile(
  driverRef: string,
  seasonYear: number = CURRENT_SEASON
) {
  const entry = driverSalaries.find((d) => d.driver_ref === driverRef);
  if (!entry) return null;

  const [standings, dbDriver] = await Promise.all([
    getLatestStandings(seasonYear),
    prisma.f1_drivers.findUnique({
      where: { driver_ref: driverRef },
      select: { full_name: true },
    }),
  ]);

  const standing = standings.drivers.find((s) => s.driver.driver_ref === driverRef);
  const points = Number(standing?.points ?? 0);
  const salary2026M = entry.salary2026M;
  const costPerPointK =
    salary2026M != null && salary2026M > 0 && points > 0
      ? Math.round((salary2026M * 1000) / points)
      : null;

  return {
    driverRef: entry.driver_ref,
    fullName: dbDriver?.full_name ?? entry.driver_ref,
    salary2026M,
    bonusNote: entry.bonusNote,
    contractThrough: entry.contractThrough,
    estimatedCareerEarningsM: entry.estimatedCareerEarningsM,
    crashDamage2026K: entry.crashDamage2026K,
    seasonYear,
    seasonPosition: standing?.position ?? null,
    seasonPoints: points,
    costPerPointK,
    history: [...entry.history]
      .sort((a, b) => a.year - b.year)
      .map((item) => ({
        ...item,
        color: resolveConstructorColor(item.constructor_ref, null) ?? "#E10600",
      })),
  };
}

export async function getConstructorFinanceProfile(
  constructorRef: string,
  seasonYear: number = CURRENT_SEASON
) {
  const budget = teamBudgets.find((b) => b.constructor_ref === constructorRef);
  if (!budget) return null;

  const overview = await getFinanceOverview(seasonYear);
  const row = overview.constructorPayouts.find((c) => c.constructor_ref === constructorRef);
  if (!row) return null;

  const drivers = overview.driverSalaries.filter((d) => d.constructor_ref === constructorRef);

  return {
    ...row,
    teamCostCapM: overview.regulations.teamCostCapM,
    powerUnitCostCapM: overview.regulations.powerUnitCostCapM,
    drivers,
  };
}
