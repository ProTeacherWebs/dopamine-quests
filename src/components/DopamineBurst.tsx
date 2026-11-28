"use client";

import { Sparkles, X } from "lucide-react";
import { useQuests } from "@/context/QuestContext";

export function DopamineBurst() {
  const { celebration, dismissCelebration, state } = useQuests();

  if (!celebration) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="dopamine-toast"
      className="fixed bottom-5 right-5 z-50 max-w-sm"
    >
      <div className="animate-dopamine-toast relative flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-[#1a1e2a]/95 px-4 py-3 shadow-xl shadow-black/40 backdrop-blur-md">
        {!state.settings.reducedMotion && (
          <span
            aria-hidden="true"
            className="animate-sparkle-burst pointer-events-none absolute -inset-1 rounded-2xl border border-amber-400/50"
          />
        )}
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/25 to-rose-400/25 text-amber-300">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          {celebration.xp > 0 && (
            <span className="inline-block font-mono text-xs font-bold text-amber-300 mb-0.5">
              +{celebration.xp} XP
            </span>
          )}
          <p className="text-sm font-medium text-[#f3f4f8] leading-snug">
            {celebration.message}
          </p>
        </div>
        <button
          type="button"
          onClick={dismissCelebration}
          aria-label="Закрыть уведомление"
          className="text-[#98a1b8] hover:text-[#f3f4f8] p-1 rounded-lg"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
