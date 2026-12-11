import { Link } from "@/i18n/navigation";
import type { LiveStanding } from "@pitwall/types";
import type { WeatherData } from "@pitwall/types";
import type { LiveSessionStatus } from "@/lib/live-status-types";
import { LiveStandingsPreview } from "./live-standings-preview";
import { WeatherPreviewCard } from "./weather-preview-card";
import { StaticTrackMap } from "@/components/circuits/static-track-map";
import { getCircuitData } from "@/lib/track-maps";

interface WeekendPreviewProps {
  status: LiveSessionStatus;
  seasonYear?: number;
  isCompletedRecap?: boolean;
  liveStandings?: LiveStanding[] | null;
  liveLap?: { current: number; total: number } | null;
  weather?: (WeatherData & { source?: string }) | null;
  race: {
    id?: number;
    season_year?: number;
    race_name: string;
    round: number;
    race_date: Date;
    circuit: {
      name: string;
      location: string | null;
      country: string | null;
      circuit_ref: string;
      length_meters: number | null;
      turns: number | null;
    };
    sessions: Array<{
      session_type: string;
      session_name: string | null;
      date_start: Date;
      results?: Array<{ finish_position: number | null; driver: { broadcast_name: string } }>;
    }>;
  };
}

function formatCountdown(seconds: number | null): string {
  if (seconds === null) return "—";
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export function WeekendPreview({ status, race, seasonYear, isCompletedRecap, liveStandings, liveLap, weather }: WeekendPreviewProps) {
  const raceYear = seasonYear ?? race.season_year ?? new Date(race.race_date).getUTCFullYear();
  const sortedSessions = [...(race.sessions ?? [])].sort(
    (a, b) => new Date(a.date_start).getTime() - new Date(b.date_start).getTime()
  );

  const nowTime = Date.now();
  const nextSessionIndex = sortedSessions.findIndex(
    (s) => new Date(s.date_start).getTime() > nowTime
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[#E10600] font-mono text-xs font-bold">
              {isCompletedRecap ? "SEASON COMPLETE · LATEST RACE WEEKEND" : "RACE WEEKEND"}
            </span>
            <span className="text-[10px] font-mono bg-white/10 text-white/70 px-2 py-0.5 rounded">
              ROUND {race.round}
            </span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">{race.race_name}</h1>
          <p className="text-white/50 font-mono text-sm mt-1">
            {race.circuit.name}
            {race.circuit.country ? `, ${race.circuit.country}` : ""}
          </p>
        </div>
        {isCompletedRecap ? (
          <Link
            href={`/f1/seasons/${raceYear}/${race.round}`}
            className="bg-[#111] border border-[#E10600]/40 hover:border-[#E10600] rounded-lg px-5 py-3 text-center transition-colors"
          >
            <p className="text-[10px] font-mono text-white/40 uppercase">Season Finale Recap</p>
            <p className="font-mono text-sm font-bold text-[#E10600] mt-1">
              VIEW FULL RACE RESULTS →
            </p>
          </Link>
        ) : status.countdownSeconds !== null ? (
          <div className="bg-[#111] border border-white/10 rounded-lg px-5 py-3 text-center min-w-[200px]">
            <p className="text-[10px] font-mono text-white/40 uppercase">Next session</p>
            <p className="font-display text-2xl font-bold text-[#E10600]">
              {formatCountdown(status.countdownSeconds)}
            </p>
            {status.sessionName && (
              <p className="text-xs font-mono text-white/50 mt-1">{status.sessionName}</p>
            )}
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#111] border border-white/10 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-mono text-xs text-white/40 uppercase tracking-wider">
              Weekend Schedule
            </h2>
            <span className="text-[11px] font-mono text-white/30">Local time</span>
          </div>
          <div className="space-y-2.5">
            {sortedSessions.length === 0 ? (
              <p className="text-sm font-mono text-white/50">
                {new Date(race.race_date).toLocaleDateString()} · {race.circuit.name}
              </p>
            ) : sortedSessions.map((session, idx) => {
              const sessionTime = new Date(session.date_start).getTime();
              const isPast = sessionTime < nowTime;
              const isNext = idx === nextSessionIndex;
              const topThree = isPast ? (session.results ?? []).filter((result) => result.finish_position != null) : [];

              return (
                <div
                  key={`${session.session_type}-${idx}`}
                  className={`py-3 px-4 rounded text-sm font-mono transition-colors ${
                    isNext
                      ? "bg-[#E10600]/10 border border-[#E10600]/40 text-white"
                      : isPast
                        ? "text-white/30 bg-white/[0.02]"
                        : "text-white/90 bg-white/5"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          isNext
                            ? "bg-[#E10600] text-white"
                            : isPast
                              ? "bg-white/5 text-white/30"
                              : "bg-white/10 text-white/70"
                        }`}
                      >
                        {session.session_type}
                      </span>
                      <span className="font-sans font-medium text-sm">
                        {session.session_name ?? session.session_type}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs">
                        {new Date(session.date_start).toLocaleString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                  {topThree.length > 0 && (
                    <p className="mt-2 text-[11px] font-mono text-white/50">
                      {topThree.map((result) => `${result.finish_position} ${result.driver.broadcast_name}`).join(" · ")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-6">
          {liveStandings && liveStandings.length > 0 && (
            <LiveStandingsPreview standings={liveStandings} lap={liveLap} />
          )}

          <div className="bg-[#111] border border-white/10 rounded-lg p-5">
            <h2 className="font-mono text-xs text-white/40 uppercase tracking-wider mb-3">Circuit</h2>
            <CircuitMap circuitRef={race.circuit.circuit_ref} />
            <p className="font-display font-bold text-lg mt-4">{race.circuit.name}</p>
            {race.circuit.location && (
              <p className="text-sm text-white/50 mt-1">{race.circuit.location}</p>
            )}
            <div className="flex gap-4 mt-3 text-xs font-mono text-white/40">
              {race.circuit.length_meters && (
                <span>{(race.circuit.length_meters / 1000).toFixed(3)} km</span>
              )}
              {race.circuit.turns && <span>{race.circuit.turns} turns</span>}
            </div>
            <Link
              href={`/f1/circuits/${race.circuit.circuit_ref}`}
              className="inline-block mt-4 text-xs font-mono text-[#E10600] hover:underline"
            >
              VIEW CIRCUIT →
            </Link>
          </div>

          <WeatherPreviewCard initialWeather={weather} />
        </div>
      </div>
    </div>
  );
}

function CircuitMap({ circuitRef }: { circuitRef: string }) {
  const map = getCircuitData(circuitRef);
  if (!map) return null;
  return (
    <Link href={`/f1/circuits/${circuitRef}`} className="block">
      <StaticTrackMap
        svgPath={map.svgPath}
        corners={map.corners}
        drsZones={map.drsZones}
        viewBox={map.viewBox}
        startFinishLine={map.startFinishLine}
        variant="card"
      />
    </Link>
  );
}
