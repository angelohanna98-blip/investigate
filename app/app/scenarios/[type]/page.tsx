"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type StateCode = "NSW" | "VIC" | "QLD" | "WA" | "SA" | "TAS" | "ACT" | "NT";

type ScenarioData = {
  id: string;
  name: string;
  createdAt: number;

  // Core inputs
  stateCode: StateCode;
  price: number;
  deposit: number;
  rate: number;
  term: number;

  // Cashflow inputs
  weeklyRent: number;
  annualExpenses: number;

  // Wealth projection inputs
  growthRate: number;
  projectionYears: number;

  // NSW toggles
  isOwnerOccupier: boolean;
  isFirstHomeBuyer: boolean;
};

const STORAGE_KEY = "investigate:scenarios:v1";

export default function ScenarioPage() {
  const params = useParams();
  const type = (params.type ?? "").toString();
  const title = (type || "Scenario").replaceAll("_", " ");

  // Core inputs
  const [stateCode, setStateCode] = useState<StateCode>("NSW");
  const [price, setPrice] = useState(800000);
  const [deposit, setDeposit] = useState(160000);
  const [rate, setRate] = useState(6.2);
  const [term, setTerm] = useState(30);

  // Cashflow inputs
  const [weeklyRent, setWeeklyRent] = useState<number>(0);
  const [annualExpenses, setAnnualExpenses] = useState<number>(6000);

  // Wealth projection inputs
  const [growthRate, setGrowthRate] = useState<number>(5); // % p.a.
  const [projectionYears, setProjectionYears] = useState<number>(10);

  // NSW toggles
  const [isOwnerOccupier, setIsOwnerOccupier] = useState(true);
  const [isFirstHomeBuyer, setIsFirstHomeBuyer] = useState(true);

  // Saved scenarios
  const [saved, setSaved] = useState<ScenarioData[]>([]);
  const [scenarioName, setScenarioName] = useState<string>("");

  // Load saved scenarios once
  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as ScenarioData[];
      if (Array.isArray(parsed)) setSaved(parsed);
    } catch {
      // ignore
    }
  }, []);

  // If not owner-occupier, FHB shouldn’t apply (clean UX)
  useEffect(() => {
    if (!isOwnerOccupier && isFirstHomeBuyer) setIsFirstHomeBuyer(false);
  }, [isOwnerOccupier, isFirstHomeBuyer]);

  // Derived
  const loanAmount = Math.max(0, price - deposit);
  const months = term * 12;
  const monthlyRate = rate / 100 / 12;

  const monthlyRepayment = useMemo(() => {
    if (loanAmount <= 0) return 0;
    if (monthlyRate === 0) return loanAmount / months;

    const pow = Math.pow(1 + monthlyRate, months);
    return (loanAmount * (monthlyRate * pow)) / (pow - 1);
  }, [loanAmount, monthlyRate, months]);

  const estStampDuty = useMemo(
    () =>
      estimateStampDuty(stateCode, price, {
        isOwnerOccupier,
        isFirstHomeBuyer,
      }),
    [stateCode, price, isOwnerOccupier, isFirstHomeBuyer]
  );

  // Cashflow
  const monthlyRent = (weeklyRent * 52) / 12;
  const monthlyExpenses = annualExpenses / 12;

  const monthlyCashflow = monthlyRent - monthlyRepayment - monthlyExpenses;
  const weeklyCashflow = (monthlyCashflow * 12) / 52;
  const annualCashflow = monthlyCashflow * 12;

  // Investor metrics
  const depositPct = price > 0 ? (deposit / price) * 100 : 0;
  const lvr = price > 0 ? (loanAmount / price) * 100 : 0;
  const grossYield = price > 0 ? ((weeklyRent * 52) / price) * 100 : 0;

  // Wealth projection (Year N)
  const nMonths = Math.max(0, Math.min(months, projectionYears * 12));
  const projectedValue = projectValue(price, growthRate, projectionYears);

  const balanceAtN = remainingLoanBalance({
    principal: loanAmount,
    annualRatePct: rate,
    termYears: term,
    monthsPaid: nMonths,
  });

  const projectedEquity = Math.max(0, projectedValue - balanceAtN);
  const equityNow = Math.max(0, price - loanAmount);
  const equityGain = projectedEquity - equityNow;

  const upfrontTotal = deposit + estStampDuty; // later we add legals, inspections, etc.

  function persist(next: ScenarioData[]) {
    setSaved(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function currentScenarioObject(name: string): ScenarioData {
    return {
      id: crypto.randomUUID(),
      name: name.trim(),
      createdAt: Date.now(),
      stateCode,
      price,
      deposit,
      rate,
      term,
      weeklyRent,
      annualExpenses,
      growthRate,
      projectionYears,
      isOwnerOccupier,
      isFirstHomeBuyer,
    };
  }

  function saveScenario() {
    const name = scenarioName.trim() || `${title} • ${new Date().toLocaleString("en-AU")}`;
    const next = [currentScenarioObject(name), ...saved].slice(0, 50);
    persist(next);
    setScenarioName("");
  }

  function loadScenario(s: ScenarioData) {
    setStateCode(s.stateCode);
    setPrice(s.price);
    setDeposit(s.deposit);
    setRate(s.rate);
    setTerm(s.term);

    setWeeklyRent(s.weeklyRent);
    setAnnualExpenses(s.annualExpenses);

    setGrowthRate(s.growthRate);
    setProjectionYears(s.projectionYears);

    setIsOwnerOccupier(s.isOwnerOccupier);
    setIsFirstHomeBuyer(s.isFirstHomeBuyer);
  }

  function deleteScenario(id: string) {
    persist(saved.filter((x) => x.id !== id));
  }

  function clearAll() {
    persist([]);
  }

  return (
    <main className="min-h-screen p-8">
      <div className="max-w-6xl">
        <h1 className="text-3xl font-bold mb-2 capitalize">{title}</h1>
        <p className="text-gray-600">
          AU-only prototype. NSW stamp duty uses a simplified progressive model + first home buyer approximation.
          Next: exact state rules + portfolio.
        </p>

        {/* SAVE / LOAD BAR */}
        <section className="mt-6 border rounded-xl p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="font-semibold">Scenarios</div>
            <input
              value={scenarioName}
              onChange={(e) => setScenarioName(e.target.value)}
              placeholder="Name this scenario (e.g., ‘Parramatta 2br unit’)"
              className="border rounded-lg p-2 w-full lg:w-[420px]"
            />
            <button
              onClick={saveScenario}
              className="px-4 py-2 rounded-lg bg-black text-white"
            >
              Save
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-sm text-gray-600">
              Saved: <span className="font-semibold">{saved.length}</span>
            </div>
            <button
              onClick={clearAll}
              disabled={saved.length === 0}
              className="px-3 py-2 rounded-lg border disabled:opacity-50"
            >
              Clear All
            </button>
          </div>
        </section>

        {/* GRID */}
        <div className="grid gap-6 mt-6 lg:grid-cols-4">
          {/* INPUTS */}
          <section className="border rounded-xl p-5 lg:col-span-1">
            <h2 className="font-semibold mb-4">Inputs</h2>

            <Select
              label="State / Territory"
              value={stateCode}
              onChange={(v) => setStateCode(v as StateCode)}
              options={["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"]}
            />

            <div className="mb-3 flex items-center gap-2">
              <input
                id="oo"
                type="checkbox"
                checked={isOwnerOccupier}
                onChange={(e) => setIsOwnerOccupier(e.target.checked)}
              />
              <label htmlFor="oo" className="text-sm">
                Owner-occupier
              </label>
            </div>

            <div className="mb-4 flex items-center gap-2">
              <input
                id="fhb"
                type="checkbox"
                checked={isFirstHomeBuyer}
                disabled={!isOwnerOccupier}
                onChange={(e) => setIsFirstHomeBuyer(e.target.checked)}
              />
              <label
                htmlFor="fhb"
                className={`text-sm ${!isOwnerOccupier ? "text-gray-400" : ""}`}
              >
                First home buyer (NSW)
              </label>
            </div>

            <Input label="Property Price" value={price} setValue={setPrice} />
            <Input label="Deposit" value={deposit} setValue={setDeposit} />
            <Input label="Interest Rate (%)" value={rate} setValue={setRate} step="0.01" />
            <Input label="Loan Term (years)" value={term} setValue={setTerm} />

            <div className="mt-4 border-t pt-4">
              <Input label="Weekly Rent (optional)" value={weeklyRent} setValue={setWeeklyRent} />
              <Input label="Annual Expenses (rates/ins/PM)" value={annualExpenses} setValue={setAnnualExpenses} />
            </div>

            <div className="mt-4 border-t pt-4">
              <h3 className="font-semibold mb-3">Projection</h3>
              <Input label="Growth Rate (% p.a.)" value={growthRate} setValue={setGrowthRate} step="0.1" />
              <Select
                label="Projection Years"
                value={projectionYears.toString()}
                onChange={(v) => setProjectionYears(Number(v))}
                options={["5", "10", "15", "20", "25", "30"]}
              />
            </div>
          </section>

          {/* DEAL SNAPSHOT */}
          <section className="bg-gray-50 rounded-xl p-5 lg:col-span-1">
            <h2 className="font-semibold mb-4">Deal Snapshot</h2>

            <Row label="Loan Amount" value={fmt(loanAmount)} />
            <Row label="Monthly Repayment" value={fmt(Math.round(monthlyRepayment))} />

            <div className="my-4 border-t" />

            <Row label="Est. Stamp Duty" value={fmt(estStampDuty)} />
            <Row label="Upfront Total (deposit + duty)" value={fmt(upfrontTotal)} />

            <div className="my-4 border-t" />

            <Row label="Monthly Rent" value={fmt(Math.round(monthlyRent))} />
            <Row label="Monthly Expenses" value={fmt(Math.round(monthlyExpenses))} />

            <div className="my-4 border-t" />

            <Row label="Net Cashflow (monthly)" value={fmtSigned(Math.round(monthlyCashflow))} strong />
            <Row label="Net Cashflow (annual)" value={fmtSigned(Math.round(annualCashflow))} strong />

            <p className="text-xs text-gray-500 mt-4">
              * Cashflow ignores vacancies, maintenance spikes, tax, and offsets. We’ll add these.
            </p>
          </section>

          {/* INVESTOR + WEALTH */}
          <section className="border rounded-xl p-5 lg:col-span-1">
            <h2 className="font-semibold mb-4">Investor + Wealth</h2>

            <Row label="Deposit %" value={`${depositPct.toFixed(1)}%`} />
            <Row label="LVR" value={`${lvr.toFixed(1)}%`} />
            <Row label="Gross Yield" value={`${grossYield.toFixed(2)}%`} />

            {lvr > 80 && (
              <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
                <div className="font-semibold">Heads up</div>
                <div>
                  LVR is above 80%. Typically means LMI (we’ll add an LMI estimate + lender rules soon).
                </div>
              </div>
            )}

            <div className="my-4 border-t" />

            <Row label={`Projected Value (${projectionYears}y)`} value={fmt(Math.round(projectedValue))} strong />
            <Row label={`Loan Balance (${projectionYears}y)`} value={fmt(Math.round(balanceAtN))} strong />
            <Row label={`Equity (${projectionYears}y)`} value={fmt(Math.round(projectedEquity))} strong />
            <Row label={`Equity Gain (${projectionYears}y)`} value={fmtSigned(Math.round(equityGain))} strong />

            <p className="text-xs text-gray-500 mt-4">
              * Projection assumes constant growth rate and constant loan terms.
            </p>
          </section>

          {/* SAVED LIST */}
          <section className="border rounded-xl p-5 lg:col-span-1">
            <h2 className="font-semibold mb-4">Saved</h2>

            {saved.length === 0 ? (
              <div className="text-sm text-gray-600">
                No saved scenarios yet. Name it and press <span className="font-semibold">Save</span>.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {saved.map((s) => (
                  <div key={s.id} className="border rounded-lg p-3">
                    <div className="font-semibold">{s.name}</div>
                    <div className="text-xs text-gray-600 mt-1">
                      {new Date(s.createdAt).toLocaleString("en-AU")} • {s.stateCode} • {fmt(s.price)}
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => loadScenario(s)}
                        className="px-3 py-2 rounded-lg bg-black text-white text-sm"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => deleteScenario(s.id)}
                        className="px-3 py-2 rounded-lg border text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-gray-500 mt-4">
              Stored locally in your browser. Next step: login + database.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}

function Input({
  label,
  value,
  setValue,
  step,
}: {
  label: string;
  value: number;
  setValue: (v: number) => void;
  step?: string;
}) {
  return (
    <div className="mb-3">
      <label className="block text-sm mb-1">{label}</label>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        step={step ?? "1"}
        onChange={(e) => setValue(Number(e.target.value))}
        className="w-full border rounded-lg p-2"
      />
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div className="mb-3">
      <label className="block text-sm mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border rounded-lg p-2 bg-white"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-sm text-gray-700">{label}</span>
      <span className={strong ? "font-semibold" : "text-gray-900"}>{value}</span>
    </div>
  );
}

function estimateStampDuty(
  state: StateCode,
  price: number,
  opts?: { isOwnerOccupier?: boolean; isFirstHomeBuyer?: boolean }
) {
  const p = Math.max(0, price);

  // NSW: simplified progressive + first home buyer approximation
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

    // FHB NSW rough model:
    // exemption <= 800k; linear phase-out 800k–1M
    if (opts?.isFirstHomeBuyer && opts?.isOwnerOccupier) {
      if (p <= 800000) finalDuty = 0;
      else if (p < 1000000) {
        const t = (p - 800000) / 200000; // 0..1
        finalDuty = duty * t;
      }
    }

    return Math.round(finalDuty);
  }

  // Other states: placeholder until we add proper tables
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
  const r = (args.annualRatePct / 100) / 12;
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
  return `${sign}$${Math.abs(n).toLocaleString("en-AU")}`;
}