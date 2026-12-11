/**
 * Sync latest race results, qualifying, session details, and standings from Jolpica.
 *
 * Usage:
 *   CURRENT_SEASON=2025 tsx prisma/sync-latest.ts
 *   tsx prisma/sync-latest.ts 2025
 *
 * Intended to run after each race weekend (cron, GitHub Actions, or manual).
 */
import { prisma } from "../src/index";
import { seedRacesAndResults, seedQualifyingResults, seedSeasonCalendar } from "./seed";
import { seedSessionDetailsForYear } from "./seed-session-details";
import { seedStandingsForYear } from "./seed-standings";
import { seedConstructorLogos, syncDriverActiveFlags } from "./seed-enrichment";
import { refreshSeasonNews } from "../src/news-cache";
import { syncOpenF1Telemetry } from "./sync-telemetry";
import { syncSessionFacts } from "./sync-session-facts";

const year = parseInt(process.argv[2] ?? process.env.CURRENT_SEASON ?? String(new Date().getFullYear()), 10);

async function syncSeason(targetYear: number): Promise<void> {
  console.log(`\n=== UnderCut sync: ${targetYear} ===\n`);

  console.log("0/7 F1 news …");
  try {
    const news = await refreshSeasonNews();
    console.log(`News cache updated (${news.length} item(s)).`);
  } catch (error) {
    console.error("News refresh failed:", error);
  }

  console.log("1/7 Season calendar …");
  await seedSeasonCalendar(targetYear);

  console.log("2/7 Race results …");
  await seedRacesAndResults(targetYear);

  console.log("3/7 Qualifying results …");
  await seedQualifyingResults(targetYear);

  console.log("4/7 Session details (laps, pits, stints) …");
  await seedSessionDetailsForYear(targetYear);

  console.log("5/7 Standings …");
  await seedStandingsForYear(targetYear);

  console.log("6/7 Refreshing active driver & team flags …");
  await seedConstructorLogos();
  await syncDriverActiveFlags();

  const totalRaces = await prisma.f1_races.count({ where: { season_year: targetYear } });
  const futureRaces = await prisma.f1_races.count({
    where: { season_year: targetYear, race_date: { gt: new Date() } },
  });
  let championDriverId: number | null = null;
  let championConstructorId: number | null = null;

  if (totalRaces > 0 && futureRaces === 0) {
    const [topDriver, topConstructor] = await Promise.all([
      prisma.f1_driver_standings.findFirst({
        where: { season_year: targetYear, position: 1 },
        orderBy: { round: "desc" },
        select: { driver_id: true },
      }),
      prisma.f1_constructor_standings.findFirst({
        where: { season_year: targetYear, position: 1 },
        orderBy: { round: "desc" },
        select: { constructor_id: true },
      }),
    ]);
    championDriverId = topDriver?.driver_id ?? null;
    championConstructorId = topConstructor?.constructor_id ?? null;
  }

  await prisma.f1_seasons.upsert({
    where: { year: targetYear },
    update: {
      total_races: totalRaces || null,
      ...(championDriverId ? { champion_driver_id: championDriverId } : {}),
      ...(championConstructorId ? { champion_constructor_id: championConstructorId } : {}),
    },
    create: {
      year: targetYear,
      total_races: totalRaces || null,
      champion_driver_id: championDriverId,
      champion_constructor_id: championConstructorId,
    },
  });

  console.log("7/7 OpenF1 telemetry for the latest completed race …");
  try {
    await syncOpenF1Telemetry({ onlyIfMissing: true });
  } catch (error) {
    console.error("Telemetry sync failed:", error);
  }

  console.log("8/8 Session facts (tyres, pits, sprints, weather, sectors) …");
  try {
    await syncSessionFacts({ year: targetYear, onlyMissing: true });
  } catch (error) {
    console.error("Session facts sync failed:", error);
  }

  const completed = await prisma.f1_races.count({
    where: {
      season_year: targetYear,
      sessions: {
        some: {
          session_type: "R",
          results: { some: { finish_position: { not: null } } },
        },
      },
    },
  });

  console.log(`\nSync complete for ${targetYear}. ${completed} classified race(s) in DB.`);
}

syncSeason(year)
  .catch((err) => {
    console.error("Sync failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
