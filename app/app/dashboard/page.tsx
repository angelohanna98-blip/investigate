import Link from "next/link";

export default function DashboardPage() {
  return (
    <main className="min-h-screen p-8">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
        <p className="text-gray-600 mb-6">
          Create a scenario to start modelling.
        </p>
        <Link href="/app/portfolio" className="block border rounded-xl p-5 hover:bg-gray-50">
  <div className="font-semibold text-lg">Portfolio</div>
  <div className="text-gray-600">Combine scenarios and see totals.</div>
  <Link
  href="/app/profile"
  className="block rounded-2xl border border-zinc-200 bg-white/70 p-5 hover:bg-white transition"
>
  <div className="font-semibold">Profile</div>
  <div className="text-sm text-zinc-600 mt-1">
    Enter income, expenses, and borrowing capacity assumptions.
  </div>
</Link>
</Link>
        <Link
          href="/app/scenarios/new"
          className="inline-block px-5 py-3 bg-black text-white rounded-lg"
        >
          + New Scenario
        </Link>
      </div>
    </main>
  );
  
}