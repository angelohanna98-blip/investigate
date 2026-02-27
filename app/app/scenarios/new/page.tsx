import Link from "next/link";

const modes = [
  {
    key: "first_home",
    title: "First Home Buyer",
    desc: "Buy your first property and stress test repayments.",
  },
  {
    key: "portfolio",
    title: "Portfolio Builder",
    desc: "Model multiple properties and growth over time.",
  },
  {
    key: "couple",
    title: "Couple / Joint",
    desc: "Combine incomes, deposit, and borrowing capacity assumptions.",
  },
];

export default function NewScenarioPage() {
  return (
    <main className="min-h-screen p-8">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold mb-2">New Scenario</h1>
        <p className="text-gray-600 mb-6">
          Choose what you want to model (AU-only).
        </p>

        <div className="grid gap-4">
          {modes.map((m) => (
            <Link
              key={m.key}
              href={`/app/scenarios/${m.key}`}
              className="block border rounded-xl p-5 hover:bg-gray-50"
            >
              <div className="font-semibold text-lg">{m.title}</div>
              <div className="text-gray-600">{m.desc}</div>
            </Link>
          ))}
        </div>

        <div className="mt-6">
          <Link href="/app/dashboard" className="text-sm underline">
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}