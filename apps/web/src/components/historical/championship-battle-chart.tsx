"use client";

import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import type { SeasonProgressionData } from "@/lib/data/season-analytics";

export function ChampionshipBattleChart({
  data,
  year,
}: {
  data: SeasonProgressionData;
  year: number;
}) {
  const [mode, setMode] = useState<"drivers" | "constructors">("drivers");

  const hasDrivers = data.driverChart.length > 0 && data.driverSeries.length > 0;
  const hasConstructors = data.constructorChart.length > 0 && data.constructorSeries.length > 0;
  if (!hasDrivers && !hasConstructors) return null;

  const activeSeries = mode === "drivers" && hasDrivers ? data.driverSeries : data.constructorSeries;
  const activeChart = mode === "drivers" && hasDrivers ? data.driverChart : data.constructorChart;

  return (
    <section className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold">{year} Championship Progression</h2>
          <p className="text-xs font-mono text-white/50 mt-0.5">
            Round-by-round cumulative points across top contenders.
          </p>
        </div>
        {hasDrivers && hasConstructors && (
          <div className="flex gap-1.5 font-mono text-xs">
            <button
              type="button"
              onClick={() => setMode("drivers")}
              className={`px-3 py-1.5 rounded border transition-colors ${
                mode === "drivers"
                  ? "bg-[#E10600] border-[#E10600] text-white font-bold"
                  : "bg-white/5 border-white/10 text-white/70 hover:text-white"
              }`}
            >
              DRIVERS
            </button>
            <button
              type="button"
              onClick={() => setMode("constructors")}
              className={`px-3 py-1.5 rounded border transition-colors ${
                mode === "constructors"
                  ? "bg-[#E10600] border-[#E10600] text-white font-bold"
                  : "bg-white/5 border-white/10 text-white/70 hover:text-white"
              }`}
            >
              CONSTRUCTORS
            </button>
          </div>
        )}
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={activeChart} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
            <XAxis dataKey="round" stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} />
            <YAxis stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#181818",
                border: "1px solid rgba(255,255,255,0.12)",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            {activeSeries.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 5 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
