"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type StateCode = "NSW" | "VIC" | "QLD" | "WA" | "SA" | "TAS" | "ACT" | "NT";

type ScenarioData = {
  id: string;
  name: string;
  createdAt: number;

  stateCode: StateCode;
  price: number;
  deposit: number;
  rate: number;
  term: number;

  weeklyRent: number;
  annualExpenses: number;

  growthRate: number;
  projectionYears: number;

  isOwnerOccupier: boolean;
  isFirstHomeBuyer: boolean;
};

const STORAGE_KEY = "investigate:scenarios:v1";
const TARGETS_KEY = "investigate:portfolioTargets:v1";

export default function PortfolioPage() {
  const [saved, setSaved] = useState<ScenarioData[]>([]);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [targetCashflow, setTargetCashflow] = useState(2000);
  const [targetEquity, setTargetEquity] = useState(500000);

  // Load scenarios
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as ScenarioData[];
      if (Array.isArray(parsed)) {
        setSaved(parsed);
        // default: select all
        const sel: Record<string, boolean> = {};
        parsed.forEach((s) => (sel[s.id] = true));
        setSelectedIds(sel);
      }
    } catch {
      // ignore
    }
  }, []);

  // Load targets
  useEffect(() => {
    const raw = localStorage.getItem(TARGETS_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as { targetCashflow?: number; targetEquity?: number };
      if (typeof parsed?.targetCashflow === "number") setTargetCashflow(parsed.targetCashflow);
      if (typeof parsed?.targetEquity === "number") setTargetEquity(parsed.targetEquity);
    } catch {
      // ignore
    }
  }, []);

  // Save targets
  useEffect(() => {
    localStorage.setItem(
      TARGETS_KEY,
      JSON.stringify({ targetCashflow, targetEquity })
    );
  }, [targetCashflow, targetEquity]);

  const selected = useMemo(
    () => saved.filter((s) => selectedIds[s.id]),
    [saved, selectedIds]
  );

  const totals = useMemo(() => {
    const rows = selected.map((s) => computeMetrics(s));
    return {
      count: rows.length,
      upfrontTotal: rows.reduce((a, r) => a + r.upfrontTotal, 0),
      monthlyCashflow: rows.reduce((a, r) => a + r.monthlyCashflow, 0),
      annualCashflow: rows.reduce((a, r) => a + r.annualCashflow, 0),
      projectedEquity: rows.reduce((a, r) => a + r.projectedEquity, 0),
      equityNow: rows.reduce((a, r) => a + r.equityNow, 0),
      equityGain: rows.reduce((a, r) => a + r.equityGain, 0),
    };
  }, [selected]);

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

  const cashflowGap = targetCashflow - totals.monthlyCashflow;
  const equityGap = targetEquity - totals.projectedEquity;

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-6xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Portfolio</h1>
            <p className="text-gray-600 mt-1">
              Select saved scenarios to aggregate totals (stored locally for now).
            </p>
          </div>

          <div className="flex gap-2">
            <Link href="/app/dashboard" className="px-3 py-2 rounded-lg border">
              ← Dashboard
            </Link>
            <Link
              href="/app/scenarios/new"
              className="px-3 py-2 rounded-lg bg-black text-white"
            >
              + New Scenario
            </Link>
          </div>
        </div>

        {/* Summary */}
        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <Card title="Selected">
            <div className="text-2xl font-bold">{totals.count}</div>
            <div className="text-sm text-gray-600">Properties / scenarios</div>
          </Card>

          <Card title="Cashflow">
            <div className="text-lg">
              <div className="flex justify-between">
                <span className="text-gray-700">Monthly</span>
                <span className="font-semibold">
                  {fmtSigned(Math.round(totals.monthlyCashflow))}
                </span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray-700">Annual</span>
                <span className="font-semibold">
                  {fmtSigned(Math.round(totals.annualCashflow))}
                </span>
              </div>
            </div>
          </Card>

          <Card title="Equity (Projected)">
            <div className="text-lg">
              <div className="flex justify-between">
                <span className="text-gray-700">Now</span>
                <span className="font-semibold">{fmt(Math.round(totals.equityNow))}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray-700">Future</span>
                <span className="font-semibold">{fmt(Math.round(totals.projectedEquity))}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-gray-700">Gain</span>
                <span className="font-semibold">
                  {fmtSigned(Math.round(totals.equityGain))}
                </span>
              </div>
            </div>
          </Card>
        </section>

        {/* TARGETS */}
        <section className="mt-6 border rounded-xl p-5">
          <h2 className="font-semibold mb-4">Targets</h2>

          <div className="grid gap-4 lg:grid-cols-3">
            <div>
              <label className="block text-sm mb-1">Target Monthly Cashflow</label>
              <input
                type="number"
                value={targetCashflow}
                onChange={(e) => setTargetCashflow(Number(e.target.value))}
                className="w-full border rounded-lg p-2"
              />
            </div>

            <div>
              <label className="block text-sm mb-1">Target Equity</label>
              <input
                type="number"
                value={targetEquity}
                onChange={(e) => setTargetEquity(Number(e.target.value))}
                className="w-full border rounded-lg p-2"
              />
            </div>

            <div className="hidden lg:block" />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <Card title="Cashflow Target Progress">
              <div className="text-sm text-gray-700">
                <div>Current: {fmtSigned(Math.round(totals.monthlyCashflow))}</div>
                <div>Gap: {fmtSigned(Math.round(cashflowGap))}</div>
              </div>

              <div className="mt-3 font-semibold">
                {totals.monthlyCashflow >= targetCashflow ? (
                  <>Target achieved ✅</>
                ) : totals.monthlyCashflow <= 0 ? (
                  <span className="text-gray-700">
                    Add at least 1 deal with <b>positive monthly cashflow</b> to estimate.
                  </span>
                ) : (
                  <>
                    {`${Math.ceil(targetCashflow / totals.monthlyCashflow)}x similar portfolios needed`}
                  </>
                )}
              </div>
            </Card>

            <Card title="Equity Target Progress">
              <div className="text-sm text-gray-700">
                <div>Current projected equity: {fmt(Math.round(totals.projectedEquity))}</div>
                <div>Gap: {fmtSigned(Math.round(equityGap))}</div>
              </div>

              <div className="mt-3 font-semibold">
                {totals.projectedEquity >= targetEquity ? "Target achieved ✅" : "Keep building…"}
              </div>
            </Card>

            <Card title="Portfolio Multiplier">
              <div className="text-sm text-gray-600">
                If you replicated this portfolio:
              </div>

              <div className="mt-3 text-sm text-gray-800">
                <div>3x → {fmtSigned(Math.round(totals.monthlyCashflow * 3))} / month</div>
                <div>5x → {fmtSigned(Math.round(totals.monthlyCashflow * 5))} / month</div>
                <div>10x → {fmtSigned(Math.round(totals.monthlyCashflow * 10))} / month</div>
              </div>
            </Card>
          </div>
        </section>

        {/* Controls */}
        <section className="mt-6 flex items-center gap-2">
          <button onClick={selectAll} className="px-3 py-2 rounded-lg border">
            Select all
          </button>
          <button onClick={selectNone} className="px-3 py-2 rounded-lg border">
            Select none
          </button>
        </section>

        {/* List */}
        <section className="mt-4 border rounded-xl overflow-hidden">
          <div className="grid grid-cols-12 gap-2 px-4 py-3 bg-gray-50 text-sm font-semibold">
            <div className="col-span-1">Use</div>
            <div className="col-span-5">Scenario</div>
            <div className="col-span-2 text-right">Cashflow (mo)</div>
            <div className="col-span-2 text-right">Upfront</div>
            <div className="col-span-2 text-right">Equity gain</div>
          </div>

          {saved.length === 0 ? (
            <div className="p-4 text-sm text-gray-600">
              No saved scenarios yet. Go create one and press <b>Save</b>.
            </div>
          ) : (
            saved.map((s) => {
              const m = computeMetrics(s);
              const checked = !!selectedIds[s.id];

              return (
                <div
                  key={s.id}
                  className="grid grid-cols-12 gap-2 px-4 py-3 border-t items-center"
                >
                  <div className="col-span-1">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(s.id)}
                    />
                  </div>

                  <div className="col-span-5">
                    <div className="font-semibold">{s.name}</div>
                    <div className="text-xs text-gray-600">
                      {s.stateCode} • {fmt(s.price)} •{" "}
                      {new Date(s.createdAt).toLocaleString("en-AU")}
                    </div>
                  </div>

                  <div className="col-span-2 text-right font-semibold">
                    {fmtSigned(Math.round(m.monthlyCashflow))}
                  </div>

                  <div className="col-span-2 text-right">
                    {fmt(Math.round(m.upfrontTotal))}
                  </div>

                  <div className="col-span-2 text-right font-semibold">
                    {fmtSigned(Math.round(m.equityGain))}
                  </div>
                </div>
              );
            })
          )}
        </section>

        <p className="text-xs text-gray-500 mt-4">
          Next: “Portfolio Targets” (e.g., hit +$2,000/mo cashflow or $500k equity), then login + database.
        </p>
      </div>
    </main>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border rounded-xl p-5">
      <div className="text-sm text-gray-600 mb-2">{title}</div>
      {children}
    </div>
  );
}

function computeMetrics(s: ScenarioData) {
  const loanAmount = Math.max(0, s.price - s.deposit);
  const months = s.term * 12;
  const monthlyRate = s.rate / 100 / 12;

  const monthlyRepayment = (() => {
    if (loanAmount <= 0) return 0;
    if (monthlyRate === 0) return loanAmount / months;
    const pow = Math.pow(1 + monthlyRate, months);
    return (loanAmount * (monthlyRate * pow)) / (pow - 1);
  })();

  const stampDuty = estimateStampDuty(s.stateCode, s.price, {
    isOwnerOccupier: s.isOwnerOccupier,
    isFirstHomeBuyer: s.isFirstHomeBuyer,
  });

  const upfrontTotal = s.deposit + stampDuty;

  const monthlyRent = (s.weeklyRent * 52) / 12;
  const monthlyExpenses = s.annualExpenses / 12;

  const monthlyCashflow = monthlyRent - monthlyRepayment - monthlyExpenses;
  const annualCashflow = monthlyCashflow * 12;

  const projectedValue = projectValue(s.price, s.growthRate, s.projectionYears);

  const nMonths = Math.max(0, Math.min(months, s.projectionYears * 12));
  const balanceAtN = remainingLoanBalance({
    principal: loanAmount,
    annualRatePct: s.rate,
    termYears: s.term,
    monthsPaid: nMonths,
  });

  const projectedEquity = Math.max(0, projectedValue - balanceAtN);
  const equityNow = Math.max(0, s.price - loanAmount);
  const equityGain = projectedEquity - equityNow;

  return { upfrontTotal, monthlyCashflow, annualCashflow, projectedEquity, equityNow, equityGain };
}

function estimateStampDuty(
  state: StateCode,
  price: number,
  opts?: { isOwnerOccupier?: boolean; isFirstHomeBuyer?: boolean }
) {
  const p = Math.max(0, price);

  if (state === "NSW") {
    const duty =
      p <= 14000
        ? (1.25 * p) / 100
        : p <= 30000
        ? 175 + (1.5 * (p - 14000)) / 100
        : p <= 80000
        ? 415 + (1.75 * (p - 30000)) / 100
        : p <= 300000
        ? 1290 + (3.5 * (p - 80000)) / 100
        : p <= 1000000
        ? 8990 + (4.5 * (p - 300000)) / 100
        : 40490 + (5.5 * (p - 1000000)) / 100;

    let finalDuty = duty;

    // Approx first-home buyer concession (simplified)
    if (opts?.isFirstHomeBuyer && opts?.isOwnerOccupier) {
      if (p <= 800000) finalDuty = 0;
      else if (p < 1000000) {
        const t = (p - 800000) / 200000;
        finalDuty = duty * t;
      }
    }

    return Math.round(finalDuty);
  }

  // Placeholder for other states (simple estimate)
  const baseRate =
    state === "VIC"
      ? 0.05
      : state === "QLD"
      ? 0.035
      : state === "WA"
      ? 0.04
      : state === "SA"
      ? 0.04
      : state === "TAS"
      ? 0.04
      : state === "ACT"
      ? 0.035
      : 0.03;

  return Math.round(Math.max(0, p * baseRate - 2000));
}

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

function fmt(n: number) {
  return `$${Math.round(n).toLocaleString("en-AU")}`;
}

function fmtSigned(n: number) {
  const sign = n >= 0 ? "+" : "-";
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString("en-AU")}`;
}