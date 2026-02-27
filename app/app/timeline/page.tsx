"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type StateCode = "NSW" | "VIC" | "QLD" | "WA" | "SA" | "TAS" | "ACT" | "NT";

type ScenarioData = {
  id: string;
  name: string;
  createdAt: number;

  stateCode: StateCode;
  price: number;
  deposit: number;
  rate: number; // annual %
  term: number; // years

  weeklyRent: number;
  annualExpenses: number;

  growthRate: number; // annual %
  projectionYears: number;

  isOwnerOccupier: boolean;
  isFirstHomeBuyer: boolean;
};

const STORAGE_KEY = "investigate:scenarios:v1";

type Point = {
  year: number;
  value: number;
  balance: number;
  equity: number;
};

export default function TimelinePage() {
  const [saved, setSaved] = useState<ScenarioData[]>([]);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [years, setYears] = useState(10);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as ScenarioData[];
      if (Array.isArray(parsed)) {
        setSaved(parsed);
        const sel: Record<string, boolean> = {};
        parsed.forEach((s) => (sel[s.id] = true));
        setSelectedIds(sel);
      }
    } catch {
      // ignore
    }
  }, []);

  const selected = useMemo(
    () => saved.filter((s) => selectedIds[s.id]),
    [saved, selectedIds]
  );

  const maxSuggestedYears = useMemo(() => {
    if (selected.length === 0) return 10;
    const maxY = Math.max(...selected.map((s) => Math.max(1, s.projectionYears)));
    return Math.min(30, Math.max(5, maxY));
  }, [selected]);

  useEffect(() => {
    // keep years within sensible bounds when selection changes
    setYears((prev) => Math.min(Math.max(1, prev), maxSuggestedYears));
  }, [maxSuggestedYears]);

  const series: Point[] = useMemo(() => {
    const horizon = Math.max(1, Math.min(30, years));
    const points: Point[] = [];

    for (let y = 0; y <= horizon; y++) {
      let valueSum = 0;
      let balanceSum = 0;

      for (const s of selected) {
        const loanAmount = Math.max(0, s.price - s.deposit);

        const value = projectValue(s.price, s.growthRate, y);

        const monthsPaid = Math.min(s.term * 12, y * 12);
        const balance = remainingLoanBalance({
          principal: loanAmount,
          annualRatePct: s.rate,
          termYears: s.term,
          monthsPaid,
        });

        valueSum += value;
        balanceSum += balance;
      }

      const equitySum = Math.max(0, valueSum - balanceSum);

      points.push({
        year: y,
        value: valueSum,
        balance: balanceSum,
        equity: equitySum,
      });
    }

    return points;
  }, [selected, years]);

  function toggle(id: string) {
    setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function selectAll() {
    const sel: Record<string, boolean> = {};
    saved.forEach((s) => (sel[s.id] = true));
    setSelectedIds(sel);
  }

  function selectNone() {
    const sel: Record<string, boolean> = {};
    saved.forEach((s) => (sel[s.id] = false));
    setSelectedIds(sel);
  }

  const latest = series[series.length - 1];
  const start = series[0];

  return (
    <main className="min-h-screen">
      <div className="max-w-6xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Timeline</h1>
            <p className="text-zinc-600 mt-1">
              Portfolio value, loan balance, and equity over time (based on selected scenarios).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm text-zinc-700">Years</label>
            <input
              type="number"
              min={1}
              max={30}
              value={years}
              onChange={(e) => setYears(clampInt(Number(e.target.value), 1, 30))}
              className="w-24 rounded-xl border border-zinc-300 bg-white/70 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {/* KPI strip */}
        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <Kpi title="Value" value={fmt(latest?.value ?? 0)} sub={`Start: ${fmt(start?.value ?? 0)}`} />
          <Kpi title="Loan Balance" value={fmt(latest?.balance ?? 0)} sub={`Start: ${fmt(start?.balance ?? 0)}`} />
          <Kpi title="Equity" value={fmt(latest?.equity ?? 0)} sub={`Gain: ${fmt((latest?.equity ?? 0) - (start?.equity ?? 0))}`} />
        </section>

        {/* Chart */}
        <section className="mt-6 rounded-2xl border border-zinc-200 bg-white/70 p-5">
          {selected.length === 0 ? (
            <div className="text-sm text-zinc-600">
              No scenarios selected. Select at least 1 scenario to see the timeline.
            </div>
          ) : (
            <div className="h-[420px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" tickFormatter={(v) => `Y${v}`} />
                  <YAxis tickFormatter={(v) => compactCurrency(v)} />
                  <Tooltip
  formatter={(value: unknown) => {
    const n = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(n)) return "";
    return fmt(n);
  }}
  labelFormatter={(l) => `Year ${l}`}
/>
                  <Legend />
                  <Line type="monotone" dataKey="value" name="Value" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="balance" name="Loan balance" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="equity" name="Equity" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Scenario selector */}
        <section className="mt-6 rounded-2xl border border-zinc-200 bg-white/70 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">Scenarios included</h2>
            <div className="flex gap-2">
              <button onClick={selectAll} className="px-3 py-2 rounded-xl border border-zinc-300 bg-white/60 text-sm">
                Select all
              </button>
              <button onClick={selectNone} className="px-3 py-2 rounded-xl border border-zinc-300 bg-white/60 text-sm">
                Select none
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-2">
            {saved.length === 0 ? (
              <div className="text-sm text-zinc-600">
                No saved scenarios yet. Create one and press <b>Save</b>.
              </div>
            ) : (
              saved
                .slice()
                .sort((a, b) => b.createdAt - a.createdAt)
                .map((s) => (
                  <label
                    key={s.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white/50 px-3 py-2"
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={!!selectedIds[s.id]}
                        onChange={() => toggle(s.id)}
                      />
                      <div>
                        <div className="text-sm font-semibold">{s.name || "Untitled scenario"}</div>
                        <div className="text-xs text-zinc-600">
                          {s.stateCode} • {fmt(s.price)} • Growth {s.growthRate}% • {s.term}y @ {s.rate}%
                        </div>
                      </div>
                    </div>
                    <div className="text-xs text-zinc-500">
                      {new Date(s.createdAt).toLocaleDateString("en-AU")}
                    </div>
                  </label>
                ))
            )}
          </div>
        </section>

        <p className="text-xs text-zinc-500 mt-6">
          Note: This is a simplified projection (constant growth rate + amortised loan schedule). We can add
          vacancy, rent growth, interest-only periods, offset accounts, and refinancing later.
        </p>
      </div>
    </main>
  );
}

function Kpi({ title, value, sub }: { title: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white/70 p-5">
      <div className="text-sm text-zinc-600">{title}</div>
      <div className="mt-2 text-2xl font-bold tracking-tight">{value}</div>
      <div className="mt-1 text-xs text-zinc-500">{sub}</div>
    </div>
  );
}

/* ===== maths ===== */

function projectValue(price: number, growthRatePct: number, years: number) {
  const p = Math.max(0, price);
  const g = growthRatePct / 100;
  const y = Math.max(0, years);
  return p * Math.pow(1 + g, y);
}

function remainingLoanBalance(args: {
  principal: number;
  annualRatePct: number;
  termYears: number;
  monthsPaid: number;
}) {
  const P = Math.max(0, args.principal);
  const r = args.annualRatePct / 100 / 12;
  const n = Math.max(1, Math.round(args.termYears * 12));
  const k = Math.max(0, Math.min(n, Math.round(args.monthsPaid)));

  if (P === 0) return 0;
  if (r === 0) {
    const paid = (P / n) * k;
    return Math.max(0, P - paid);
  }

  const powN = Math.pow(1 + r, n);
  const M = (P * (r * powN)) / (powN - 1);

  const powK = Math.pow(1 + r, k);
  const Bk = P * powK - M * ((powK - 1) / r);
  return Math.max(0, Bk);
}

/* ===== formatting ===== */

function fmt(n: number) {
  return `$${Math.round(n).toLocaleString("en-AU")}`;
}

function compactCurrency(n: number) {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${Math.round(n / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${Math.round(n / 1_000_000)}M`;
  if (abs >= 1_000) return `${Math.round(n / 1_000)}K`;
  return `${Math.round(n)}`;
}

function clampInt(v: number, min: number, max: number) {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, Math.round(v)));
}