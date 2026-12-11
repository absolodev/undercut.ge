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
  Legend,
} from "recharts";
import { TeamLogo } from "@/components/ui/team-logo";
import type { EnrichedUpgrade } from "@/lib/data/upgrades";

interface TeamCountRow {
  constructor_ref: string;
  name: string;
  color: string;
  total: number;
  major: number;
  medium: number;
  circuitSpecific: number;
}

interface UpgradesExplorerProps {
  seasonYear: number;
  upgrades: EnrichedUpgrade[];
  teamCounts: TeamCountRow[];
  categories: string[];
  goals: string[];
}

export function UpgradesExplorer({
  seasonYear,
  upgrades,
  teamCounts,
  categories,
  goals,
}: UpgradesExplorerProps) {
  const [selectedTeam, setSelectedTeam] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedGoal, setSelectedGoal] = useState<string>("all");
  const [selectedSize, setSelectedSize] = useState<string>("all");

  const filtered = useMemo(() => {
    return upgrades.filter((u) => {
      if (selectedTeam !== "all" && u.constructor_ref !== selectedTeam) return false;
      if (selectedCategory !== "all" && u.category !== selectedCategory) return false;
      if (selectedGoal !== "all" && u.primaryGoal !== selectedGoal) return false;
      if (selectedSize !== "all" && u.packageSize !== selectedSize) return false;
      return true;
    });
  }, [upgrades, selectedTeam, selectedCategory, selectedGoal, selectedSize]);

  return (
    <div className="space-y-8">
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Active Aerodynamics",
            value: "X / Z Mode",
            sub: "Front & rear flaps flatten on straights",
          },
          {
            label: "Power Split",
            value: "50 / 50 Hybrid",
            sub: "Increased MGU-K electrical output + e-fuels",
          },
          {
            label: "Underbody Rules",
            value: "Flatter Floors",
            sub: "Wakeboards & diffuser mouse-holes key",
          },
          {
            label: "Tracked Packages",
            value: String(upgrades.length),
            sub: `Across all ${teamCounts.length} constructors`,
          },
        ].map((card) => (
          <div key={card.label} className="bg-[#111] border border-white/10 rounded-lg p-4">
            <p className="text-[10px] font-mono text-white/40 uppercase">{card.label}</p>
            <p className="font-display text-xl font-bold mt-1 text-white">{card.value}</p>
            <p className="text-[11px] font-mono text-white/45 mt-1">{card.sub}</p>
          </div>
        ))}
      </section>

      <section className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold">
              {seasonYear} Development Breakdown by Constructor
            </h2>
            <p className="text-xs font-mono text-white/50 mt-0.5">
              Key aerodynamic, active-wing, cooling, and mechanical updates mapped against live DB before/after race pace.
            </p>
          </div>
        </div>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={teamCounts} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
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
              <YAxis stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#181818",
                  border: "1px solid rgba(255,255,255,0.12)",
                  fontSize: "12px",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "11px" }} />
              <Bar dataKey="major" name="Major Packages" stackId="a" fill="#E10600" />
              <Bar dataKey="medium" name="Medium Updates" stackId="a" fill="#38BDF8" />
              <Bar
                dataKey="circuitSpecific"
                name="Circuit-Specific"
                stackId="a"
                fill="#A1A1AA"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="bg-[#111] border border-white/10 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">
            Team
          </label>
          <select
            value={selectedTeam}
            onChange={(e) => setSelectedTeam(e.target.value)}
            className="w-full bg-[#1a1a1a] border border-white/15 rounded px-3 py-2 text-xs font-mono text-white"
          >
            <option value="all">All Constructors ({teamCounts.length})</option>
            {teamCounts.map((t) => (
              <option key={t.constructor_ref} value={t.constructor_ref}>
                {t.name} ({t.total})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">
            Component
          </label>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full bg-[#1a1a1a] border border-white/15 rounded px-3 py-2 text-xs font-mono text-white"
          >
            <option value="all">All Components</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">
            Target Effect
          </label>
          <select
            value={selectedGoal}
            onChange={(e) => setSelectedGoal(e.target.value)}
            className="w-full bg-[#1a1a1a] border border-white/15 rounded px-3 py-2 text-xs font-mono text-white"
          >
            <option value="all">All Performance Goals</option>
            {goals.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-mono text-white/40 uppercase mb-1">
            Package Size
          </label>
          <select
            value={selectedSize}
            onChange={(e) => setSelectedSize(e.target.value)}
            className="w-full bg-[#1a1a1a] border border-white/15 rounded px-3 py-2 text-xs font-mono text-white"
          >
            <option value="all">All Sizes</option>
            <option value="Major">Major</option>
            <option value="Medium">Medium</option>
            <option value="Circuit-Specific">Circuit-Specific</option>
          </select>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((u) => {
          const positive = (u.paceDeltaPos ?? 0) > 0 || (u.pointsDeltaPerRace ?? 0) > 0;
          return (
            <article
              key={u.id}
              className="bg-[#111] border border-white/10 rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-white/25 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={`/f1/constructors/${u.constructor_ref}`}
                    className="flex items-center gap-2 font-bold text-sm hover:text-[#E10600]"
                  >
                    <TeamLogo
                      constructorRef={u.constructor_ref}
                      name={u.constructorName}
                      logoUrl={u.logoUrl}
                      color={u.teamColor}
                      size={20}
                    />
                    <span>{u.constructorName}</span>
                  </Link>
                  <Link
                    href={`/f1/seasons/${seasonYear}/${u.round}`}
                    className="text-[11px] font-mono text-white/50 hover:text-[#E10600] shrink-0"
                  >
                    R{u.round} · {u.raceName} →
                  </Link>
                </div>

                <div>
                  <div className="flex flex-wrap gap-1.5 mb-2 font-mono text-[10px]">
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
                  <h3 className="font-display text-lg font-bold text-white">{u.title}</h3>
                  <p className="text-xs text-white/70 leading-relaxed mt-1.5">{u.whatItDoes}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-white/40">
                  {u.avgFinishBefore != null && u.avgFinishAfter != null
                    ? `3-race avg finish: P${u.avgFinishBefore} → P${u.avgFinishAfter}`
                    : "3-race telemetry window"}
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
      </section>
    </div>
  );
}
