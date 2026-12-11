import { prisma } from "@pitwall/db";
import { resolveConstructorColor, resolveConstructorLogoUrl } from "@/lib/assets/constructors";
import upgradesJson from "@pitwall/data/technical/upgrades-2026.json";

export interface RawUpgradeEntry {
  id: string;
  constructor_ref: string;
  round: number;
  raceName: string;
  category: string;
  title: string;
  whatItDoes: string;
  primaryGoal: string;
  packageSize: "Major" | "Medium" | "Circuit-Specific";
}

export interface EnrichedUpgrade extends RawUpgradeEntry {
  constructorName: string;
  teamColor: string;
  logoUrl: string | null;
  avgFinishBefore: number | null;
  avgFinishAfter: number | null;
  pointsPerRaceBefore: number | null;
  pointsPerRaceAfter: number | null;
  paceDeltaPos: number | null;
  pointsDeltaPerRace: number | null;
  paceDeltaLabel: string;
}

interface TeamRoundMetric {
  round: number;
  race_name: string;
  constructor_ref: string;
  constructor_name: string;
  color_primary: string | null;
  avg_finish: number | null;
  points: number;
  avg_quali: number | null;
}

const rawUpgrades = upgradesJson as RawUpgradeEntry[];

async function getTeamRoundMetrics(seasonYear: number = 2026): Promise<TeamRoundMetric[]> {
  const rows = await prisma.$queryRaw<TeamRoundMetric[]>`
    WITH quali AS (
      SELECT r.round, c.constructor_ref, AVG(qr.position)::float AS avg_quali
      FROM f1_qualifying_results qr
      JOIN f1_sessions s ON qr.session_id = s.id AND s.session_type = 'Q'
      JOIN f1_races r ON s.race_id = r.id
      JOIN f1_constructors c ON qr.constructor_id = c.id
      WHERE r.season_year = ${seasonYear} AND qr.position IS NOT NULL
      GROUP BY r.round, c.constructor_ref
    )
    SELECT
      r.round::int AS round,
      r.race_name,
      c.constructor_ref,
      c.name AS constructor_name,
      c.color_primary,
      AVG(NULLIF(res.finish_position, 0))::float AS avg_finish,
      COALESCE(SUM(res.points), 0)::float AS points,
      MAX(q.avg_quali)::float AS avg_quali
    FROM f1_results res
    JOIN f1_sessions s ON res.session_id = s.id AND s.session_type = 'R'
    JOIN f1_races r ON s.race_id = r.id
    JOIN f1_constructors c ON res.constructor_id = c.id
    LEFT JOIN quali q ON q.round = r.round AND q.constructor_ref = c.constructor_ref
    WHERE r.season_year = ${seasonYear}
    GROUP BY r.round, r.race_name, c.constructor_ref, c.name, c.color_primary
    ORDER BY r.round ASC
  `;

  return rows.map((row) => ({
    ...row,
    round: Number(row.round),
    avg_finish: row.avg_finish != null ? Number(row.avg_finish) : null,
    points: Number(row.points),
    avg_quali: row.avg_quali != null ? Number(row.avg_quali) : null,
  }));
}

function avg(values: Array<number | null>): number | null {
  const clean = values.filter((v): v is number => v != null && Number.isFinite(v));
  if (!clean.length) return null;
  return clean.reduce((sum, val) => sum + val, 0) / clean.length;
}

function enrichList(
  entries: RawUpgradeEntry[],
  metrics: TeamRoundMetric[],
  dbLogos: Map<string, { name: string; color_primary: string | null; logo_url: string | null }>
): EnrichedUpgrade[] {
  const byTeam = new Map<string, TeamRoundMetric[]>();
  for (const m of metrics) {
    const arr = byTeam.get(m.constructor_ref) ?? [];
    arr.push(m);
    byTeam.set(m.constructor_ref, arr);
  }

  return entries.map((u) => {
    const teamMetrics = byTeam.get(u.constructor_ref) ?? [];
    const dbTeam = dbLogos.get(u.constructor_ref);
    const teamColor =
      resolveConstructorColor(u.constructor_ref, dbTeam?.color_primary ?? teamMetrics[0]?.color_primary) ??
      "#888888";
    const logoUrl = resolveConstructorLogoUrl(u.constructor_ref, dbTeam?.logo_url);
    const constructorName = dbTeam?.name ?? teamMetrics[0]?.constructor_name ?? u.constructor_ref;

    const before = teamMetrics.filter((m) => m.round >= u.round - 3 && m.round < u.round);
    const after = teamMetrics.filter((m) => m.round >= u.round && m.round <= u.round + 2);

    const avgFinishBefore = avg(before.map((m) => m.avg_finish));
    const avgFinishAfter = avg(after.map((m) => m.avg_finish));
    const pointsPerRaceBefore = avg(before.map((m) => m.points));
    const pointsPerRaceAfter = avg(after.map((m) => m.points));

    const paceDeltaPos =
      avgFinishBefore != null && avgFinishAfter != null
        ? Number((avgFinishBefore - avgFinishAfter).toFixed(1))
        : null;
    const pointsDeltaPerRace =
      pointsPerRaceBefore != null && pointsPerRaceAfter != null
        ? Number((pointsPerRaceAfter - pointsPerRaceBefore).toFixed(1))
        : null;

    let paceDeltaLabel = "Season Launch Baseline";
    if (u.round > 1 && paceDeltaPos !== null && pointsDeltaPerRace !== null) {
      const posSign = paceDeltaPos > 0 ? "+" : "";
      const ptsSign = pointsDeltaPerRace > 0 ? "+" : "";
      paceDeltaLabel = `${posSign}${paceDeltaPos} pos · ${ptsSign}${pointsDeltaPerRace} pts/race`;
    } else if (u.round > 1 && paceDeltaPos !== null) {
      const posSign = paceDeltaPos > 0 ? "+" : "";
      paceDeltaLabel = `${posSign}${paceDeltaPos} avg finish`;
    }

    return {
      ...u,
      constructorName,
      teamColor,
      logoUrl,
      avgFinishBefore: avgFinishBefore != null ? Number(avgFinishBefore.toFixed(1)) : null,
      avgFinishAfter: avgFinishAfter != null ? Number(avgFinishAfter.toFixed(1)) : null,
      pointsPerRaceBefore: pointsPerRaceBefore != null ? Number(pointsPerRaceBefore.toFixed(1)) : null,
      pointsPerRaceAfter: pointsPerRaceAfter != null ? Number(pointsPerRaceAfter.toFixed(1)) : null,
      paceDeltaPos,
      pointsDeltaPerRace,
      paceDeltaLabel,
    };
  });
}

async function getConstructorLogoMap() {
  const refs = [...new Set(rawUpgrades.map((u) => u.constructor_ref))];
  const rows = await prisma.f1_constructors.findMany({
    where: { constructor_ref: { in: refs } },
    select: { constructor_ref: true, name: true, color_primary: true, logo_url: true },
  });
  return new Map(rows.map((r) => [r.constructor_ref, r]));
}

export async function getUpgradesOverview(seasonYear: number = 2026) {
  const [metrics, dbLogos] = await Promise.all([
    getTeamRoundMetrics(seasonYear),
    getConstructorLogoMap(),
  ]);

  const upgrades = enrichList(rawUpgrades, metrics, dbLogos).sort(
    (a, b) => b.round - a.round || a.constructorName.localeCompare(b.constructorName)
  );

  const summaryByTeamMap = new Map<
    string,
    {
      constructor_ref: string;
      name: string;
      color: string;
      total: number;
      major: number;
      medium: number;
      circuitSpecific: number;
    }
  >();

  for (const u of upgrades) {
    const existing = summaryByTeamMap.get(u.constructor_ref) ?? {
      constructor_ref: u.constructor_ref,
      name: u.constructorName,
      color: u.teamColor,
      total: 0,
      major: 0,
      medium: 0,
      circuitSpecific: 0,
    };
    existing.total += 1;
    if (u.packageSize === "Major") existing.major += 1;
    else if (u.packageSize === "Medium") existing.medium += 1;
    else existing.circuitSpecific += 1;
    summaryByTeamMap.set(u.constructor_ref, existing);
  }

  return {
    seasonYear,
    upgrades,
    teamCounts: [...summaryByTeamMap.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
    categories: [...new Set(rawUpgrades.map((u) => u.category))].sort(),
    goals: [...new Set(rawUpgrades.map((u) => u.primaryGoal))].sort(),
  };
}

export async function getConstructorUpgrades(
  constructorRef: string,
  seasonYear: number = 2026
): Promise<EnrichedUpgrade[]> {
  const filtered = rawUpgrades.filter((u) => u.constructor_ref === constructorRef);
  if (!filtered.length) return [];

  const [metrics, dbLogos] = await Promise.all([
    getTeamRoundMetrics(seasonYear),
    getConstructorLogoMap(),
  ]);

  return enrichList(filtered, metrics, dbLogos).sort((a, b) => a.round - b.round);
}

export async function getRaceUpgrades(
  year: number,
  round: number
): Promise<EnrichedUpgrade[]> {
  if (year !== 2026) return [];
  const filtered = rawUpgrades.filter((u) => u.round === round);
  if (!filtered.length) return [];

  const [metrics, dbLogos] = await Promise.all([
    getTeamRoundMetrics(year),
    getConstructorLogoMap(),
  ]);

  return enrichList(filtered, metrics, dbLogos).sort((a, b) =>
    a.constructorName.localeCompare(b.constructorName)
  );
}
