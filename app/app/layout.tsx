"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  PlusCircle,
  Briefcase,
  LineChart,
  Target,
  Wallet,
  FileText,
  User,
} from "lucide-react";

const navItems = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/scenarios/new", label: "New Scenario", icon: PlusCircle },
  { href: "/app/portfolio", label: "Portfolio", icon: Briefcase },
  { href: "/app/timeline", label: "Timeline", icon: LineChart },
  { href: "/app/acquire", label: "Acquisition", icon: Target },
  { href: "/app/budget", label: "Budget", icon: Wallet },
  { href: "/app/reports", label: "Reports", icon: FileText },
  { href: "/app/profile", label: "Profile", icon: User },
] as const;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-zinc-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        {/* Top bar */}
        <header className="flex items-center justify-between">
          <Link href="/app/dashboard" className="flex items-center gap-3">
            {/* Logo placeholder */}
            <div className="h-9 w-9 rounded-2xl bg-zinc-900 text-[#FAF7F2] flex items-center justify-center font-bold">
              I
            </div>

            <div className="leading-tight">
              <div className="font-semibold tracking-tight">Investigate</div>
              <div className="text-xs text-zinc-600">
                Property modelling with clarity
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/app/scenarios/new"
              className="px-3 py-2 rounded-xl bg-zinc-900 text-[#FAF7F2] text-sm"
            >
              + New Scenario
            </Link>
            <Link
              href="/"
              className="px-3 py-2 rounded-xl border border-zinc-300 bg-white/60 text-sm"
            >
              Exit
            </Link>
          </div>
        </header>

        {/* App shell */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* Sidebar */}
          <aside className="rounded-2xl border border-zinc-200 bg-white/70 backdrop-blur p-3">
            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href || pathname.startsWith(item.href + "/");

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={[
                      "flex items-center gap-3 rounded-xl px-3 py-2 text-sm",
                      active
                        ? "bg-zinc-900 text-[#FAF7F2]"
                        : "text-zinc-700 hover:bg-zinc-100",
                    ].join(" ")}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 rounded-xl border border-zinc-200 bg-[#FAF7F2] p-3">
              <div className="text-xs font-semibold text-zinc-800">
                Next steps
              </div>
              <ul className="mt-2 space-y-1 text-xs text-zinc-600 list-disc pl-4">
                <li>Stamp duty tables per state</li>
                <li>Exports (PDF/CSV)</li>
                <li>Login + cloud sync</li>
              </ul>
            </div>
          </aside>

          {/* Main content */}
          <div className="rounded-2xl border border-zinc-200 bg-white/70 backdrop-blur">
            <div className="p-6">{children}</div>
          </div>
        </div>

        <footer className="mt-6 text-xs text-zinc-500">
          AU-only prototype • Built for clarity, then accuracy.
        </footer>
      </div>
    </div>
  );
}