"use client";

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
} from "recharts";

export interface DriverFinanceProfileData {
  driverRef: string;
  fullName: string;
  salary2026M: number | null;
  bonusNote: string;
  contractThrough: string;
  estimatedCareerEarningsM: number;
  crashDamage2026K: number;
  seasonYear: number;
  seasonPosition: number | null;
  seasonPoints: number;
  costPerPointK: number | null;
  history: Array<{
    year: number;
    constructor_ref: string;
    team: string;
    salaryM: number;
    note?: string;
    color: string;
  }>;
}

export function DriverSalaryCard({ data }: { data: DriverFinanceProfileData | null }) {
  if (!data) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl font-bold">Contracts & Career Earnings</h2>
          <p className="text-white/50 font-mono text-xs mt-0.5">
            Estimated base constructor retainers across F1 career ·{" "}
            <span className="text-white/70">{data.bonusNote}</span>
          </p>
        </div>
        <Link href="/f1/finance" className="text-xs font-mono text-[#E10600] hover:underline">
          ALL {data.seasonYear} SALARIES →
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">{data.seasonYear} Base Pay</p>
          <p className="font-display text-2xl font-bold mt-1 text-emerald-400">
            {data.salary2026M != null ? `$${data.salary2026M}M` : "Retired"}
          </p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">Contract Through</p>
          <p className="font-display text-2xl font-bold mt-1">{data.contractThrough}</p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">Est. Career Earnings</p>
          <p className="font-display text-2xl font-bold mt-1">${data.estimatedCareerEarningsM}M</p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">Value ({data.seasonYear} $/Pt)</p>
          <p className="font-display text-2xl font-bold mt-1">
            {data.costPerPointK != null ? `$${data.costPerPointK.toLocaleString()}K` : "—"}
          </p>
        </div>
        <div className="bg-[#111] border border-white/10 rounded-lg p-4">
          <p className="text-[10px] font-mono text-white/40 uppercase">{data.seasonYear} Crash Bill</p>
          <p className="font-display text-2xl font-bold mt-1 text-[#E10600]">
            {data.crashDamage2026K > 0 ? `$${data.crashDamage2026K.toLocaleString()}K` : "—"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-[#111] border border-white/10 rounded-lg p-5 space-y-3">
          <h3 className="font-mono text-xs text-white/40 uppercase tracking-wider">
            Estimated Base Salary Progression ($M / yr)
          </h3>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.history} margin={{ top: 10, right: 12, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="year" stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} />
                <YAxis stroke="#ffffff50" tick={{ fontSize: 11, fill: "#ffffff70" }} unit="M" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#181818",
                    border: "1px solid rgba(255,255,255,0.12)",
                    fontSize: "12px",
                  }}
                  formatter={(val) => `$${val ?? 0}M`}
                />
                <Bar dataKey="salaryM" name="Base Retainer ($M)" radius={[4, 4, 0, 0]}>
                  {data.history.map((item) => (
                    <Cell key={`${item.year}-${item.team}`} fill={item.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#111] border border-white/10 rounded-lg overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 font-mono text-[10px] text-white/50 uppercase border-b border-white/10">
              <tr>
                <th className="p-3">Year</th>
                <th className="p-3">Constructor</th>
                <th className="p-3 text-right">Est. Base</th>
                <th className="p-3">Milestone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-xs">
              {[...data.history].reverse().map((row) => (
                <tr key={`${row.year}-${row.team}`} className="hover:bg-white/[0.02]">
                  <td className="p-3 text-white/70">{row.year}</td>
                  <td className="p-3 font-sans">
                    <Link
                      href={`/f1/constructors/${row.constructor_ref}`}
                      className="inline-flex items-center gap-2 hover:text-[#E10600]"
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <span>{row.team}</span>
                    </Link>
                  </td>
                  <td className="p-3 text-right font-bold text-emerald-400">${row.salaryM}M</td>
                  <td className="p-3 text-white/50 font-sans">{row.note ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
