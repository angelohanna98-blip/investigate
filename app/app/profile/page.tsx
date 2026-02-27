"use client";

import { useMemo, useState } from "react";

export default function ProfilePage() {
  const [income, setIncome] = useState(120000);
  const [partnerIncome, setPartnerIncome] = useState(0);
  const [expenses, setExpenses] = useState(40000);
  const [existingLoans, setExistingLoans] = useState(0);
  const [creditLimits, setCreditLimits] = useState(0);
  const [depositSavings, setDepositSavings] = useState(100000);
  const [riskLevel, setRiskLevel] = useState(5);
  const [goal, setGoal] = useState<"growth" | "cashflow" | "balanced">("balanced");

  const totalIncome = income + partnerIncome;

  const borrowingEstimate = useMemo(() => {
    // Simple conservative model
    const assessmentRate = 0.07;
    const dtiLimit = 6; // conservative DTI

    const maxByDTI = totalIncome * dtiLimit;
    const adjustedForExisting = maxByDTI - existingLoans;

    const incomeBuffer = totalIncome - expenses;
    const serviceabilityBased =
      incomeBuffer > 0
        ? incomeBuffer / assessmentRate
        : 0;

    const estimated = Math.max(
      0,
      Math.min(adjustedForExisting, serviceabilityBased)
    );

    return Math.round(estimated);
  }, [totalIncome, expenses, existingLoans]);

  const strategy = useMemo(() => {
    if (goal === "growth" || riskLevel >= 7)
      return "Growth-focused strategy (metro, lower yield, higher capital growth)";
    if (goal === "cashflow" || riskLevel <= 3)
      return "Yield-focused strategy (regional, neutral/positive cashflow)";
    return "Balanced strategy (metro fringe / high-demand suburbs)";
  }, [goal, riskLevel]);

  return (
    <main className="min-h-screen">
      <div className="max-w-6xl">
        <h1 className="text-3xl font-bold tracking-tight">Financial Profile</h1>
        <p className="text-zinc-600 mt-1">
          Tell us about your financial situation to generate strategy insights.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* LEFT: Inputs */}
          <div className="rounded-2xl border border-zinc-200 bg-white/70 p-6 space-y-6">
            <Section title="Income">
              <NumberInput label="Your Income (gross)" value={income} setValue={setIncome} />
              <NumberInput label="Partner Income (gross)" value={partnerIncome} setValue={setPartnerIncome} />
            </Section>

            <Section title="Expenses & Debt">
              <NumberInput label="Annual Living Expenses" value={expenses} setValue={setExpenses} />
              <NumberInput label="Existing Loan Balance" value={existingLoans} setValue={setExistingLoans} />
              <NumberInput label="Total Credit Card Limits" value={creditLimits} setValue={setCreditLimits} />
            </Section>

            <Section title="Savings">
              <NumberInput label="Available Deposit Savings" value={depositSavings} setValue={setDepositSavings} />
            </Section>

            <Section title="Risk & Goal">
              <div>
                <label className="text-sm font-medium">Risk Tolerance (1–10)</label>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={riskLevel}
                  onChange={(e) => setRiskLevel(Number(e.target.value))}
                  className="w-full mt-2"
                />
                <div className="text-sm text-zinc-600 mt-1">Current: {riskLevel}</div>
              </div>

              <div>
                <label className="text-sm font-medium">Primary Goal</label>
                <select
                  value={goal}
                  onChange={(e) =>
                    setGoal(e.target.value as "growth" | "cashflow" | "balanced")
                  }
                  className="mt-2 w-full rounded-xl border border-zinc-300 bg-white/70 px-3 py-2 text-sm"
                >
                  <option value="growth">Capital Growth</option>
                  <option value="cashflow">Cashflow</option>
                  <option value="balanced">Balanced</option>
                </select>
              </div>
            </Section>
          </div>

          {/* RIGHT: Output */}
          <div className="space-y-6">
            <OutputCard title="Estimated Borrowing Capacity">
              <div className="text-3xl font-bold">{fmt(borrowingEstimate)}</div>
              <div className="text-sm text-zinc-600 mt-2">
                Conservative estimate based on DTI and serviceability logic.
              </div>
            </OutputCard>

            <OutputCard title="Deposit Readiness">
              <div className="text-lg font-semibold">
                {depositSavings >= borrowingEstimate * 0.2
                  ? "Strong position (20%+ deposit possible)"
                  : depositSavings >= borrowingEstimate * 0.1
                  ? "Moderate position (10–20% deposit)"
                  : "Low deposit position (<10%)"}
              </div>
            </OutputCard>

            <OutputCard title="Suggested Strategy">
              <div className="text-lg font-semibold">{strategy}</div>
              <div className="text-sm text-zinc-600 mt-2">
                Based on your goal and risk tolerance.
              </div>
            </OutputCard>

            <OutputCard title="Next Action">
              <div className="text-sm">
                Model properties in the{" "}
                <span className="font-semibold">Scenarios</span> tab within your
                estimated borrowing range.
              </div>
            </OutputCard>
          </div>
        </div>
      </div>
    </main>
  );
}

/* Components */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-semibold mb-3">{title}</h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function NumberInput({
  label,
  value,
  setValue,
}: {
  label: string;
  value: number;
  setValue: (v: number) => void;
}) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      <input
        type="number"
        value={value}
        onChange={(e) => setValue(Number(e.target.value))}
        className="mt-2 w-full rounded-xl border border-zinc-300 bg-white/70 px-3 py-2 text-sm"
      />
    </div>
  );
}

function OutputCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white/70 p-6">
      <div className="text-sm text-zinc-600 mb-2">{title}</div>
      {children}
    </div>
  );
}

/* Helpers */

function fmt(n: number) {
  return `$${Math.round(n).toLocaleString("en-AU")}`;
}