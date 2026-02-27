import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center">
      <h1 className="text-4xl font-bold mb-4">Investigate</h1>

      <p className="text-lg text-gray-600 mb-8">
        Model your property future with clarity.
      </p>

      <Link
        href="/app/dashboard"
        className="px-6 py-3 bg-black text-white rounded-lg"
      >
        Enter App
      </Link>
    </main>
  );
}