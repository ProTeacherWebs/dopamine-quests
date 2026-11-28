"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Flame, Settings, Sparkles, Timer } from "lucide-react";
import { useQuests } from "@/context/QuestContext";

const NAV_ITEMS = [
  { href: "/", label: "Квесты", icon: Sparkles },
  { href: "/focus", label: "Фокус", icon: Timer },
  { href: "/progress", label: "Прогресс", icon: BarChart3 },
  { href: "/settings", label: "Настройки", icon: Settings },
];

export function TopNav() {
  const pathname = usePathname();
  const { state, levelInfo } = useQuests();

  return (
    <header className="sticky top-0 z-40 border-b border-[#2e3448]/80 bg-[#12141c]/90 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400/25 to-rose-400/25 border border-amber-400/30 text-amber-300 transition-transform group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="leading-tight">
            <span className="block font-bold text-base tracking-tight text-[#f3f4f8]">
              Дофамин-квесты
            </span>
            <span className="block text-[11px] text-[#98a1b8]">
              маленький шаг — уже победа
            </span>
          </div>
        </Link>

        <nav
          aria-label="Основная навигация"
          className="flex items-center gap-1 sm:gap-1.5 bg-[#1a1e2a] border border-[#2e3448] rounded-2xl p-1 order-3 sm:order-2 w-full sm:w-auto justify-between sm:justify-start"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-colors flex-1 sm:flex-initial ${
                  active
                    ? "bg-gradient-to-r from-amber-500/20 to-rose-500/20 text-amber-200 border border-amber-400/30"
                    : "text-[#98a1b8] hover:text-[#f3f4f8] hover:bg-[#232838]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          data-testid="nav-xp-pill"
          className="flex items-center gap-2 bg-[#1a1e2a] border border-[#2e3448] rounded-2xl px-3 py-1.5 order-2 sm:order-3"
        >
          <Flame className="h-4 w-4 text-amber-400 shrink-0" />
          <span className="font-mono text-xs sm:text-sm font-semibold text-amber-200">
            Ур. {levelInfo.level}
          </span>
          <span className="text-[#2e3448]">|</span>
          <span
            data-testid="total-xp"
            className="font-mono text-xs sm:text-sm text-[#f3f4f8]"
          >
            {state.xp} XP
          </span>
        </div>
      </div>
    </header>
  );
}
