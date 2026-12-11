import { prisma } from "@pitwall/db";
import { resolveConstructorColor } from "@/lib/assets/constructors";

export interface ProgressionSeriesMeta {
  key: string;
  label: string;
  color: string;
}

export interface SeasonProgressionData {
  driverSeries: ProgressionSeriesMeta[];
  driverChart: Array<Record<string, number | string>>;
  constructorSeries: ProgressionSeriesMeta[];
  constructorChart: Array<Record<string, number | string>>;
}

export interface ConstructorReliabilityPitRow {
  constructor_ref: string;
  name: string;
  color: string;
  starts: number;
  classified: number;
  dnfs: number;
  finishRatePct: number;
  wins: number;
  podiums: number;
  totalStops: number;
  fastestStopMs: number | null;
  avgStopMs: number | null;
  isStationary: boolean;
}

export async function getSeasonPointsProgression(year: number): Promise<SeasonProgressionData> {
  const [driverRows, constructorRows] = await Promise.all([
    prisma.$queryRaw<
      Array<{
        round: number;
        driver_ref: string;
        label: string;
        points: number;
        position: number;
        constructor_ref: string | null;
        color_primary: string | null;
      }>
    >`
      WITH driver_team AS (
        SELECT DISTINCT ON (res.driver_id)
          res.driver_id,
          c.constructor_ref,
          c.color_primary
        FROM f1_results res
        JOIN f1_sessions s ON res.session_id = s.id AND s.session_type = 'R'
        JOIN f1_races r ON s.race_id = r.id
        JOIN f1_constructors c ON res.constructor_id = c.id
        WHERE r.season_year = ${year}
        ORDER BY res.driver_id, r.round DESC
      ),
      max_round AS (
        SELECT COALESCE(MAX(round), 0) AS r FROM f1_driver_standings WHERE season_year = ${year}
      ),
      top_drivers AS (
        SELECT ds.driver_id
        FROM f1_driver_standings ds
        CROSS JOIN max_round mr
        WHERE ds.season_year = ${year} AND ds.round = mr.r
        ORDER BY ds.position ASC
        LIMIT 6
      )
      SELECT
        ds.round::int AS round,
        d.driver_ref,
        COALESCE(d.code, d.last_name) AS label,
        ds.points::float AS points,
        ds.position::int AS position,
        dt.constructor_ref,
        dt.color_primary
      FROM f1_driver_standings ds
      JOIN top_drivers td ON td.driver_id = ds.driver_id
      JOIN f1_drivers d ON d.id = ds.driver_id
      LEFT JOIN driver_team dt ON dt.driver_id = ds.driver_id
      WHERE ds.season_year = ${year}
      ORDER BY ds.round ASC, ds.position ASC
    `,
    prisma.$queryRaw<
      Array<{
        round: number;
        constructor_ref: string;
        name: string;
        color_primary: string | null;
        points: number;
        position: number;
      }>
    >`
      WITH max_round AS (
        SELECT COALESCE(MAX(round), 0) AS r FROM f1_constructor_standings WHERE season_year = ${year}
      ),
      top_teams AS (
        SELECT cs.constructor_id
        FROM f1_constructor_standings cs
        CROSS JOIN max_round mr
        WHERE cs.season_year = ${year} AND cs.round = mr.r
        ORDER BY cs.position ASC
        LIMIT 6
      )
      SELECT
        cs.round::int AS round,
        c.constructor_ref,
        c.name,
        c.color_primary,
        cs.points::float AS points,
        cs.position::int AS position
      FROM f1_constructor_standings cs
      JOIN top_teams tt ON tt.constructor_id = cs.constructor_id
      JOIN f1_constructors c ON c.id = cs.constructor_id
      WHERE cs.season_year = ${year}
      ORDER BY cs.round ASC, cs.position ASC
    `,
  ]);

  const driverSeriesMap = new Map<string, ProgressionSeriesMeta>();
  const driverRoundMap = new Map<number, Record<string, number | string>>();
  const seenColorCount = new Map<string, number>();
  const teammatePalette = ["#FFFFFF", "#FFD166", "#A78BFA", "#38BDF8"];

  for (const row of driverRows) {
    if (!driverSeriesMap.has(row.driver_ref)) {
      const baseColor = resolveConstructorColor(row.constructor_ref, row.color_primary) ?? "#888888";
      const count = seenColorCount.get(baseColor) ?? 0;
      seenColorCount.set(baseColor, count + 1);
      const color = count === 0 ? baseColor : teammatePalette[(count - 1) % teammatePalette.length];
      driverSeriesMap.set(row.driver_ref, {
        key: row.driver_ref,
        label: row.label,
        color,
      });
    }
    const point = driverRoundMap.get(Number(row.round)) ?? { round: `R${row.round}` };
    point[row.driver_ref] = Number(row.points);
    driverRoundMap.set(Number(row.round), point);
  }

  const constructorSeriesMap = new Map<string, ProgressionSeriesMeta>();
  const constructorRoundMap = new Map<number, Record<string, number | string>>();

  for (const row of constructorRows) {
    if (!constructorSeriesMap.has(row.constructor_ref)) {
      constructorSeriesMap.set(row.constructor_ref, {
        key: row.constructor_ref,
        label: row.name,
        color: resolveConstructorColor(row.constructor_ref, row.color_primary) ?? "#888888",
      });
    }
    const point = constructorRoundMap.get(Number(row.round)) ?? { round: `R${row.round}` };
    point[row.constructor_ref] = Number(row.points);
    constructorRoundMap.set(Number(row.round), point);
  }

  return {
    driverSeries: [...driverSeriesMap.values()],
    driverChart: [...driverRoundMap.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([, val]) => val),
    constructorSeries: [...constructorSeriesMap.values()],
    constructorChart: [...constructorRoundMap.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([, val]) => val),
  };
}

export async function getSeasonReliabilityAndPits(
  year: number
): Promise<ConstructorReliabilityPitRow[]> {
  const [reliabilityRows, pitRows] = await Promise.all([
    prisma.$queryRaw<
      Array<{
        constructor_ref: string;
        name: string;
        color_primary: string | null;
        starts: number;
        classified: number;
        dnfs: number;
        wins: number;
        podiums: number;
        points: number;
      }>
    >`
      SELECT
        c.constructor_ref,
        c.name,
        c.color_primary,
        COUNT(*)::int AS starts,
        COUNT(*) FILTER (WHERE res.finish_position IS NOT NULL)::int AS classified,
        COUNT(*) FILTER (WHERE res.finish_position IS NULL)::int AS dnfs,
        COUNT(*) FILTER (WHERE res.finish_position = 1)::int AS wins,
        COUNT(*) FILTER (WHERE res.finish_position <= 3)::int AS podiums,
        COALESCE(SUM(res.points), 0)::float AS points
      FROM f1_results res
      JOIN f1_sessions s ON res.session_id = s.id AND s.session_type = 'R'
      JOIN f1_races r ON s.race_id = r.id
      JOIN f1_constructors c ON res.constructor_id = c.id
      WHERE r.season_year = ${year}
      GROUP BY c.constructor_ref, c.name, c.color_primary
      ORDER BY points DESC, wins DESC, c.name ASC
    `,
    prisma.$queryRaw<
      Array<{
        constructor_ref: string;
        total_stops: number;
        fastest_stationary_ms: number | null;
        avg_stationary_ms: number | null;
        fastest_any_ms: number | null;
        avg_any_ms: number | null;
      }>
    >`
      SELECT
        c.constructor_ref,
        COUNT(*)::int AS total_stops,
        MIN(ps.duration_ms) FILTER (WHERE ps.duration_ms BETWEEN 1800 AND 10000)::int AS fastest_stationary_ms,
        ROUND(AVG(ps.duration_ms) FILTER (WHERE ps.duration_ms BETWEEN 1800 AND 10000))::int AS avg_stationary_ms,
        MIN(ps.duration_ms) FILTER (WHERE ps.duration_ms BETWEEN 1800 AND 45000)::int AS fastest_any_ms,
        ROUND(AVG(ps.duration_ms) FILTER (WHERE ps.duration_ms BETWEEN 1800 AND 45000))::int AS avg_any_ms
      FROM f1_pit_stops ps
      JOIN f1_sessions s ON ps.session_id = s.id AND s.session_type = 'R'
      JOIN f1_races r ON s.race_id = r.id
      JOIN f1_results res ON res.session_id = ps.session_id AND res.driver_id = ps.driver_id
      JOIN f1_constructors c ON res.constructor_id = c.id
      WHERE r.season_year = ${year}
      GROUP BY c.constructor_ref
    `,
  ]);

  const pitMap = new Map(pitRows.map((p) => [p.constructor_ref, p]));

  return reliabilityRows.map((row) => {
    const starts = Number(row.starts);
    const classified = Number(row.classified);
    const dnfs = Number(row.dnfs);
    const pit = pitMap.get(row.constructor_ref);
    const hasStationary = pit?.fastest_stationary_ms != null;

    return {
      constructor_ref: row.constructor_ref,
      name: row.name,
      color: resolveConstructorColor(row.constructor_ref, row.color_primary) ?? "#888888",
      starts,
      classified,
      dnfs,
      finishRatePct: starts > 0 ? Math.round((classified / starts) * 100) : 0,
      wins: Number(row.wins),
      podiums: Number(row.podiums),
      totalStops: pit ? Number(pit.total_stops) : 0,
      fastestStopMs: hasStationary
        ? Number(pit!.fastest_stationary_ms)
        : pit?.fastest_any_ms != null
          ? Number(pit.fastest_any_ms)
          : null,
      avgStopMs:
        pit?.avg_stationary_ms != null
          ? Number(pit.avg_stationary_ms)
          : pit?.avg_any_ms != null
            ? Number(pit.avg_any_ms)
            : null,
      isStationary: hasStationary,
    };
  });
}
