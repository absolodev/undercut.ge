import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { TeamLogo } from "@/components/ui/team-logo";
import { DriverAvatar } from "@/components/ui/driver-avatar";
import { StaticTrackMap } from "@/components/circuits/static-track-map";
import { getCircuitData } from "@/lib/track-maps";

interface StandingRow {
  position: number;
  label: string;
  sublabel?: string;
  points: number;
  wins?: number;
  color?: string;
  logoUrl?: string | null;
  constructorRef?: string | null;
  driverRef?: string | null;
  headshotUrl?: string | null;
}

interface SeasonDashboardProps {
  seasonYear: number;
  standingsRound: number;
  standingsSource?: "official" | "computed";
  nextRace: {
    race_name: string;
    round: number;
    race_date: Date;
    circuit: { name: string; country: string | null; location?: string | null; circuit_ref?: string };
    sessions?: Array<{ session_type: string; date_start: Date }>;
  } | null;
  countdownSeconds: number | null;
  driverStandings: StandingRow[];
  constructorStandings: StandingRow[];
  recentResults: Array<{
    round: number;
    race_name: string;
    race_date: Date;
    circuit: { name: string; country: string | null };
    podium: Array<{ position: number; driver: string }>;
    results: Array<{ position: number; driver: string; points: number }>;
  }>;
  seasonStats: {
    raceCount: number;
    completedRaces: number;
    pointsAwarded: number;
    calendarPartial?: boolean;
  };
}

function formatCountdown(seconds: number | null): string {
  if (seconds === null) return "—";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function StandingsTable({
  title,
  rows,
  emptyHint,
  viewAllHref,
  viewAllLabel,
  winsLabel,
}: {
  title: string;
  rows: StandingRow[];
  emptyHint: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  winsLabel: (count: number) => string;
}) {
  return (
    <article className="bg-[#111] border border-white/10 rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-mono text-xs text-white/40 uppercase tracking-wider">{title}</h2>
        {viewAllHref && rows.length > 0 && viewAllLabel && (
          <Link href={viewAllHref} className="text-xs font-mono text-[#E10600] hover:underline">
            {viewAllLabel}
          </Link>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-white/40 font-mono">{emptyHint}</p>
      ) : (
        <div className="space-y-1 max-h-[420px] overflow-y-auto">
          {rows.map((row) => (
            <div key={row.position} className="flex items-center gap-3 py-1.5 text-sm">
              <span className="font-mono text-white/30 w-5 text-right">{row.position}</span>
              {row.driverRef ? (
                <DriverAvatar
                  driverRef={row.driverRef}
                  name={row.label}
                  headshotUrl={row.headshotUrl}
                  size={24}
                />
              ) : (
                <TeamLogo
                  constructorRef={row.constructorRef}
                  name={row.label}
                  logoUrl={row.logoUrl}
                  color={row.color}
                  size={20}
                />
              )}
              <div className="flex-1 min-w-0">
                <span className="truncate font-medium block">{row.label}</span>
                {row.sublabel && (
                  <span className="text-xs font-mono text-white/40">{row.sublabel}</span>
                )}
              </div>
              <span className="font-mono text-white/50 text-xs shrink-0 text-right">
                {row.points} pts
                {row.wins != null && row.wins > 0 ? (
                  <span className="block text-white/35">{winsLabel(row.wins)}</span>
                ) : null}
              </span>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export async function SeasonDashboard({
  seasonYear,
  standingsRound,
  standingsSource,
  nextRace,
  countdownSeconds,
  driverStandings,
  constructorStandings,
  recentResults,
  seasonStats,
}: SeasonDashboardProps) {
  const t = await getTranslations("Home");
  const standingsHint =
    standingsRound === 0
      ? t("standingsBeforeFirst")
      : standingsSource === "computed"
        ? t("standingsComputed", { round: standingsRound })
        : t("standingsOfficial", { round: standingsRound });

  return (
    <div className="space-y-8">
      <header className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
        <div>
          <p className="text-[#E10600] font-mono text-xs font-bold mb-1">{t("seasonLabel", { year: seasonYear })}</p>
          <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold">{t("title")}</h1>
          <p className="text-white/50 font-mono text-sm mt-1">{t("subtitle")}</p>
        </div>
        {nextRace ? (
          <NextRaceCard
            seasonYear={seasonYear}
            race={nextRace}
            countdown={formatCountdown(countdownSeconds)}
            detailsLabel={t("raceDetails")}
            nextLabel={t("nextRace")}
          />
        ) : driverStandings.length > 0 && constructorStandings.length > 0 ? (
          <SeasonChampionsCard
            seasonYear={seasonYear}
            driver={driverStandings[0]}
            constructor={constructorStandings[0]}
          />
        ) : null}
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4" aria-label="Season statistics">
        {[
          {
            label: t("racesScheduled"),
            value: seasonStats.raceCount,
          },
          {
            label: t("completed"),
            value:
              seasonStats.calendarPartial && seasonStats.raceCount > seasonStats.completedRaces
                ? t("completedOfTotal", {
                    completed: seasonStats.completedRaces,
                    total: seasonStats.raceCount,
                  })
                : seasonStats.completedRaces,
          },
          { label: t("pointsAwarded"), value: Math.round(seasonStats.pointsAwarded) },
          { label: t("standingsRound"), value: standingsRound || "—" },
        ].map((stat) => (
          <div key={stat.label} className="bg-[#111] border border-white/10 rounded-lg p-4 text-center">
            <p className="text-[10px] font-mono text-white/40 uppercase">{stat.label}</p>
            <p className="font-display text-2xl font-bold mt-1">{stat.value}</p>
          </div>
        ))}
      </section>

      <p className="text-xs font-mono text-white/30 -mt-4">{standingsHint}</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StandingsTable
          title={t("driversChampionship")}
          rows={driverStandings}
          emptyHint={t("noDriverStandings")}
          viewAllHref={`/f1/drivers?season=${seasonYear}`}
          viewAllLabel={t("viewAll")}
          winsLabel={(count) => t("standingWins", { count })}
        />
        <StandingsTable
          title={t("constructorsChampionship")}
          rows={constructorStandings}
          emptyHint={t("noConstructorStandings")}
          viewAllHref={`/f1/constructors?season=${seasonYear}`}
          viewAllLabel={t("viewAll")}
          winsLabel={(count) => t("standingWins", { count })}
        />
      </div>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="F1 Finance and Technical Hub">
        <Link
          href="/f1/finance"
          className="bg-[#111] border border-white/10 hover:border-[#E10600]/60 rounded-lg p-5 transition-colors flex flex-col justify-between gap-3"
        >
          <div>
            <p className="text-[10px] font-mono text-[#E10600] font-bold uppercase tracking-wider">
              {seasonYear} ECONOMICS &amp; CONTRACTS
            </p>
            <h2 className="font-display text-xl font-bold mt-1">{t("financeCardTitle")}</h2>
            <p className="text-xs font-mono text-white/55 mt-1.5 leading-relaxed">
              {t("financeCardDesc")}
            </p>
          </div>
          <span className="text-xs font-mono text-[#E10600] font-bold">{t("financeCardCta")}</span>
        </Link>

        <Link
          href="/f1/upgrades"
          className="bg-[#111] border border-white/10 hover:border-[#E10600]/60 rounded-lg p-5 transition-colors flex flex-col justify-between gap-3"
        >
          <div>
            <p className="text-[10px] font-mono text-[#E10600] font-bold uppercase tracking-wider">
              {seasonYear} AERO &amp; POWER UNITS
            </p>
            <h2 className="font-display text-xl font-bold mt-1">{t("upgradesCardTitle")}</h2>
            <p className="text-xs font-mono text-white/55 mt-1.5 leading-relaxed">
              {t("upgradesCardDesc")}
            </p>
          </div>
          <span className="text-xs font-mono text-[#E10600] font-bold">{t("upgradesCardCta")}</span>
        </Link>
      </section>

      <article className="bg-[#111] border border-white/10 rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-mono text-xs text-white/40 uppercase tracking-wider">{t("recentResults")}</h2>
          <Link href={`/f1/seasons/${seasonYear}`} className="text-xs font-mono text-[#E10600] hover:underline">
            {t("fullSeason")}
          </Link>
        </div>
        {recentResults.length === 0 ? (
          <p className="text-sm text-white/40 font-mono">{t("noRecentResults")}</p>
        ) : (
          <div className="space-y-4">
            {recentResults.map((race) => (
              <Link
                key={race.round}
                href={`/f1/seasons/${seasonYear}/${race.round}`}
                className="block hover:bg-white/5 rounded-lg p-3 -mx-3 transition-colors"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <span className="text-[#E10600] font-mono text-xs">R{race.round}</span>
                    <p className="font-medium">{race.race_name}</p>
                    <p className="text-xs text-white/40">{race.circuit.name}</p>
                  </div>
                  <span className="text-xs font-mono text-white/40">
                    {new Date(race.race_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono text-white/60">
                  {race.results.slice(0, 5).map((r) => (
                    <span key={r.position}>
                      P{r.position} {r.driver}
                      {r.points > 0 ? ` (${r.points})` : ""}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}

function NextRaceCard({
  seasonYear,
  race,
  countdown,
  detailsLabel,
  nextLabel,
}: {
  seasonYear: number;
  race: NonNullable<SeasonDashboardProps["nextRace"]>;
  countdown: string;
  detailsLabel: string;
  nextLabel: string;
}) {
  const map = race.circuit.circuit_ref ? getCircuitData(race.circuit.circuit_ref) : undefined;

  return (
    <article className="bg-[#111] border border-white/10 rounded-lg overflow-hidden min-w-[280px] max-w-md">
      {map && (
        <Link href={`/f1/circuits/${race.circuit.circuit_ref}`} className="block border-b border-white/10">
          <StaticTrackMap
            svgPath={map.svgPath}
            corners={map.corners}
            drsZones={map.drsZones}
            viewBox={map.viewBox}
            startFinishLine={map.startFinishLine}
            variant="card"
          />
        </Link>
      )}
      <div className="px-5 py-4">
        <p className="text-[10px] font-mono text-white/40 uppercase">{nextLabel}</p>
        <p className="font-display text-lg font-bold mt-1">{race.race_name}</p>
        <p className="text-xs font-mono text-white/50 mt-1">
          R{race.round} · {race.circuit.name}
        </p>
        <p className="text-xs font-mono text-[#E10600] mt-2">{countdown}</p>
        {race.sessions && race.sessions.length > 0 ? (
          <ul className="mt-3 space-y-1">
            {[...race.sessions]
              .sort((a, b) => new Date(a.date_start).getTime() - new Date(b.date_start).getTime())
              .map((session) => (
                <li key={`${session.session_type}-${new Date(session.date_start).toISOString()}`} className="text-[10px] font-mono text-white/50">
                  {session.session_type}{" "}
                  {new Date(session.date_start).toISOString().slice(0, 16).replace("T", " ")}Z
                </li>
              ))}
          </ul>
        ) : (
          <p className="text-xs font-mono text-white/50 mt-2">
            {new Date(race.race_date).toLocaleDateString()}
          </p>
        )}
        <Link
          href={`/f1/seasons/${seasonYear}/${race.round}`}
          className="inline-block mt-3 text-xs font-mono text-[#E10600] hover:underline"
        >
          {detailsLabel}
        </Link>
      </div>
    </article>
  );
}

function SeasonChampionsCard({
  seasonYear,
  driver,
  constructor,
}: {
  seasonYear: number;
  driver: StandingRow;
  constructor: StandingRow;
}) {
  return (
    <article className="bg-[#111] border border-white/10 rounded-lg p-5 min-w-[280px] max-w-md space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-mono text-[#E10600] font-bold uppercase tracking-wider">
          {seasonYear} World Champions
        </p>
        <Link href={`/f1/seasons/${seasonYear}`} className="text-[10px] font-mono text-white/50 hover:text-white">
          ARCHIVE →
        </Link>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded p-3">
          <DriverAvatar
            driverRef={driver.driverRef}
            name={driver.label}
            headshotUrl={driver.headshotUrl}
            size={40}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-mono text-white/40 uppercase">Drivers&apos; Champion</p>
            <Link
              href={driver.driverRef ? `/f1/drivers/${driver.driverRef}` : `/f1/drivers?season=${seasonYear}`}
              className="font-display font-bold text-base hover:text-[#E10600] truncate block"
            >
              {driver.label}
            </Link>
            <p className="text-xs font-mono text-white/50">
              {driver.points} pts{driver.wins ? ` · ${driver.wins} wins` : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded p-3">
          <TeamLogo
            constructorRef={constructor.constructorRef}
            name={constructor.label}
            logoUrl={constructor.logoUrl}
            color={constructor.color}
            size={32}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-mono text-white/40 uppercase">Constructors&apos; Champion</p>
            <Link
              href={
                constructor.constructorRef
                  ? `/f1/constructors/${constructor.constructorRef}`
                  : `/f1/constructors?season=${seasonYear}`
              }
              className="font-display font-bold text-base hover:text-[#E10600] truncate block"
            >
              {constructor.label}
            </Link>
            <p className="text-xs font-mono text-white/50">
              {constructor.points} pts{constructor.wins ? ` · ${constructor.wins} wins` : ""}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
