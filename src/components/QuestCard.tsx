"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BatteryCharging,
  CheckCircle2,
  Circle,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";
import { useQuests } from "@/context/QuestContext";
import { CATEGORY_LABELS } from "@/lib/storage";
import type { MoodImpact, Quest } from "@/types/quest";

interface QuestCardProps {
  quest: Quest;
}

const MOOD_BUTTONS: Array<{ value: MoodImpact; label: string }> = [
  { value: "energized", label: "Зарядило" },
  { value: "neutral", label: "Норм" },
  { value: "drained", label: "Выжало" },
];

export function QuestCard({ quest }: QuestCardProps) {
  const { toggleMicroStep, completeQuest, deleteQuest } = useQuests();
  const [showMoodPicker, setShowMoodPicker] = useState(false);

  const doneCount = quest.microSteps.filter((s) => s.done).length;
  const totalCount = quest.microSteps.length || 1;
  const progress = Math.round((doneCount / totalCount) * 100);

  return (
    <article
      data-testid="quest-card"
      className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 flex flex-col justify-between transition-colors hover:border-[#3d4560]"
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#232838] px-2.5 py-1 text-xs font-medium text-[#f3f4f8]">
              {CATEGORY_LABELS[quest.category]}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#232838] px-2.5 py-1 text-[11px] text-[#98a1b8]">
              <BatteryCharging className="h-3 w-3 text-amber-300" />
              {quest.energyCost === "low"
                ? "Лёгкий"
                : quest.energyCost === "medium"
                  ? "Средний"
                  : "Глубокий"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-amber-300 bg-amber-500/10 border border-amber-400/25 rounded-full px-2.5 py-0.5">
              +{quest.xp} XP
            </span>
            <button
              type="button"
              onClick={() => deleteQuest(quest.id)}
              aria-label={`Удалить квест ${quest.title}`}
              className="text-[#66708a] hover:text-rose-300 p-1 rounded-lg transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <h3 className="text-base sm:text-lg font-bold text-[#f3f4f8] leading-snug mb-1">
          {quest.title}
        </h3>
        <p className="text-xs sm:text-sm text-[#98a1b8] mb-3.5 leading-relaxed">
          {quest.description}
        </p>

        <div className="mb-3">
          <div className="flex items-center justify-between text-[11px] text-[#98a1b8] mb-1">
            <span>Микрошаги</span>
            <span className="font-mono">
              {doneCount}/{totalCount}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#12141c] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <ul className="space-y-1.5 mb-4">
          {quest.microSteps.map((step) => (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => toggleMicroStep(quest.id, step.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs sm:text-sm transition-colors ${
                  step.done
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200 line-through"
                    : "border-[#2e3448]/80 bg-[#12141c]/60 text-[#f3f4f8] hover:border-amber-400/40"
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {step.done ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-[#66708a] shrink-0" />
                  )}
                  <span className="truncate">{step.title}</span>
                </span>
                <span className="font-mono text-[11px] text-[#98a1b8] shrink-0">
                  {step.minutes}м
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-3 border-t border-[#2e3448]/70 space-y-2.5">
        {!showMoodPicker ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={`/focus?questId=${encodeURIComponent(quest.id)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#2e3448] bg-[#232838] px-3.5 py-2 text-xs font-medium text-[#f3f4f8] hover:border-amber-400/50 transition-colors"
            >
              <Timer className="h-3.5 w-3.5 text-amber-300" />В фокус
            </Link>
            <button
              type="button"
              onClick={() => setShowMoodPicker(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-emerald-500/20 border border-emerald-400/40 px-4 py-2 text-xs font-semibold text-emerald-200 hover:from-amber-500/30 hover:to-emerald-500/30 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Завершить квест
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#12141c]/90 border border-[#2e3448] p-3">
            <p className="text-xs text-[#98a1b8] mb-2">
              Как ощущение после задачи? (поможет карте энергии)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_BUTTONS.map((btn) => (
                <button
                  key={btn.value}
                  type="button"
                  onClick={() => completeQuest(quest.id, btn.value)}
                  className="rounded-xl border border-[#2e3448] bg-[#232838] px-3 py-1.5 text-xs font-medium text-[#f3f4f8] hover:border-amber-400/60 transition-colors"
                >
                  {btn.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => completeQuest(quest.id)}
                className="rounded-xl px-2.5 py-1.5 text-xs text-[#98a1b8] hover:text-[#f3f4f8] ml-auto"
              >
                Пропустить
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
