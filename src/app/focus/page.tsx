"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  LifeBuoy,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
} from "lucide-react";
import { useQuests } from "@/context/QuestContext";
import type { UnstickResult } from "@/types/quest";

const SPRINT_PRESETS = [
  { minutes: 3, label: "3 мин", hint: "Просто начать" },
  { minutes: 10, label: "10 мин", hint: "Короткий рывок" },
  { minutes: 15, label: "15 мин", hint: "Уютный фокус" },
  { minutes: 25, label: "25 мин", hint: "Классика" },
];

const STUCK_REASONS = [
  "Слишком большая задача",
  "Отвлёкся в телефон",
  "Нет сил начать",
  "Не знаю первый шаг",
];

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function FocusTimerWorkspace() {
  const searchParams = useSearchParams();
  const initialQuestId = searchParams.get("questId") || "";
  const { state, recordFocusSession } = useQuests();

  const activeQuests = useMemo(
    () => state.quests.filter((q) => q.status === "active"),
    [state.quests]
  );

  const [selectedQuestId, setSelectedQuestId] = useState<string>(initialQuestId);
  const [sprintMinutes, setSprintMinutes] = useState<number>(3);
  const [secondsLeft, setSecondsLeft] = useState<number>(3 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const [showStuckPanel, setShowStuckPanel] = useState<boolean>(false);
  const [unstickLoading, setUnstickLoading] = useState<boolean>(false);
  const [unstickAdvice, setUnstickAdvice] = useState<
    (UnstickResult & { mode: string }) | null
  >(null);

  const resolvedQuestId =
    selectedQuestId && activeQuests.some((q) => q.id === selectedQuestId)
      ? selectedQuestId
      : activeQuests[0]?.id || "free";

  const currentQuestTitle = useMemo(() => {
    if (resolvedQuestId === "free") return "Свободный фокус-спринт";
    return (
      activeQuests.find((q) => q.id === resolvedQuestId)?.title ||
      "Свободный фокус-спринт"
    );
  }, [activeQuests, resolvedQuestId]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setIsRunning(false);
          recordFocusSession({
            questId: resolvedQuestId === "free" ? undefined : resolvedQuestId,
            questTitle: currentQuestTitle,
            durationMinutes: sprintMinutes,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [
    isRunning,
    recordFocusSession,
    resolvedQuestId,
    currentQuestTitle,
    sprintMinutes,
  ]);

  const handleSelectPreset = (minutes: number) => {
    setIsRunning(false);
    setSprintMinutes(minutes);
    setSecondsLeft(minutes * 60);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(sprintMinutes * 60);
  };

  const handleFinishEarly = () => {
    setIsRunning(false);
    const elapsedMinutes = Math.max(
      1,
      Math.round((sprintMinutes * 60 - secondsLeft) / 60) || 1
    );
    recordFocusSession({
      questId: resolvedQuestId === "free" ? undefined : resolvedQuestId,
      questTitle: currentQuestTitle,
      durationMinutes: elapsedMinutes,
    });
    setSecondsLeft(sprintMinutes * 60);
  };

  const handleAskUnstick = async (reason: string) => {
    setIsRunning(false);
    setUnstickLoading(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (state.settings.customGeminiKey.trim()) {
        headers["x-gemini-api-key"] = state.settings.customGeminiKey.trim();
      }
      const response = await fetch("/api/quests/unstick", {
        method: "POST",
        headers,
        body: JSON.stringify({
          questTitle: currentQuestTitle,
          reason,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setUnstickAdvice({
          empathy: data.empathy,
          tinyAction: data.tinyAction,
          durationSeconds: data.durationSeconds,
          mode: data.mode,
        });
      }
    } finally {
      setUnstickLoading(false);
    }
  };

  const totalSeconds = sprintMinutes * 60;
  const progress =
    totalSeconds > 0
      ? Math.min(1, Math.max(0, (totalSeconds - secondsLeft) / totalSeconds))
      : 0;
  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h1 className="text-xl font-bold text-[#f3f4f8] flex items-center gap-2">
              <Timer className="h-5 w-5 text-amber-300" />
              Фокус-спринт без давления
            </h1>
            <p className="text-sm text-[#98a1b8] mt-0.5">
              Достаточно начать на 3 минуты. Если застрянешь — жми «Я залип».
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5 flex flex-col items-center justify-center py-2">
            <div className="relative w-56 h-56 flex items-center justify-center">
              <svg
                className="w-full h-full -rotate-90"
                viewBox="0 0 220 220"
                aria-hidden="true"
              >
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  stroke="#232838"
                  strokeWidth="12"
                  fill="none"
                />
                <circle
                  cx="110"
                  cy="110"
                  r={radius}
                  stroke="url(#focusGradient)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
                <defs>
                  <linearGradient
                    id="focusGradient"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#f59e0b" />
                    <stop offset="100%" stopColor="#fb7185" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  data-testid="timer-display"
                  className="font-mono text-4xl font-bold tracking-tight text-[#f3f4f8]"
                >
                  {formatClock(secondsLeft)}
                </span>
                <span className="text-xs text-[#98a1b8] mt-1">
                  {isRunning ? "Идёт спринт" : "Готов к старту"}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
              <button
                type="button"
                onClick={() => setIsRunning((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 px-5 py-2.5 text-sm font-semibold text-[#12141c] shadow-md hover:opacity-95 transition-opacity"
              >
                {isRunning ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Пауза
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Старт
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                aria-label="Сбросить таймер"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[#2e3448] bg-[#232838] px-3.5 py-2.5 text-sm text-[#f3f4f8] hover:border-amber-400/50 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                Сброс
              </button>

              <button
                type="button"
                onClick={handleFinishEarly}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2.5 text-sm font-medium text-emerald-200 hover:bg-emerald-500/25 transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" />
                Засчитать (+XP)
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div>
              <label
                htmlFor="focus-quest-select"
                className="block text-xs font-medium text-[#98a1b8] mb-2"
              >
                Над каким квестом сейчас работаем?
              </label>
              <select
                id="focus-quest-select"
                value={resolvedQuestId}
                onChange={(e) => setSelectedQuestId(e.target.value)}
                className="w-full rounded-2xl border border-[#2e3448] bg-[#12141c] px-4 py-3 text-sm text-[#f3f4f8] focus:border-amber-400/70 focus:outline-none"
              >
                {activeQuests.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
                <option value="free">Свободный фокус-спринт (без квеста)</option>
              </select>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#98a1b8] mb-2">
                Длительность спринта
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SPRINT_PRESETS.map((preset) => {
                  const selected = sprintMinutes === preset.minutes;
                  return (
                    <button
                      key={preset.minutes}
                      type="button"
                      onClick={() => handleSelectPreset(preset.minutes)}
                      className={`rounded-2xl border px-3 py-2.5 text-left transition-colors ${
                        selected
                          ? "border-amber-400/60 bg-amber-500/15 text-[#f3f4f8]"
                          : "border-[#2e3448] bg-[#232838]/60 text-[#98a1b8] hover:text-[#f3f4f8]"
                      }`}
                    >
                      <div className="font-mono text-sm font-bold">
                        {preset.label}
                      </div>
                      <div className="text-[11px] opacity-80">{preset.hint}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-rose-400/25 bg-rose-500/5 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#f3f4f8] flex items-center gap-1.5">
                    <LifeBuoy className="h-4 w-4 text-rose-300" />
                    Потерял нить или застрял?
                  </h2>
                  <p className="text-xs text-[#98a1b8]">
                    Gemini 3.1 Flash Lite мягко вернёт в поток без стыда.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStuckPanel((prev) => !prev)}
                  className="rounded-xl border border-rose-400/40 bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 transition-colors"
                >
                  Я залип
                </button>
              </div>

              {showStuckPanel && (
                <div className="space-y-2.5 pt-2 border-t border-rose-400/20">
                  <p className="text-xs text-[#98a1b8]">
                    Что сейчас мешает больше всего?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {STUCK_REASONS.map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        disabled={unstickLoading}
                        onClick={() => handleAskUnstick(reason)}
                        className="rounded-xl border border-[#2e3448] bg-[#1a1e2a] px-3 py-1.5 text-xs text-[#f3f4f8] hover:border-rose-400/50 transition-colors disabled:opacity-50"
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {unstickLoading && (
                <div className="flex items-center gap-2 text-xs text-[#98a1b8] pt-1">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
                  Подбираю мягкий шаг на 60 секунд...
                </div>
              )}

              {unstickAdvice && !unstickLoading && (
                <div
                  data-testid="unstick-response"
                  className="rounded-2xl border border-amber-400/30 bg-[#1a1e2a] p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                      <Sparkles className="h-3.5 w-3.5" />
                      Мягкий перезапуск ({unstickAdvice.durationSeconds} сек)
                    </span>
                    <span className="text-[11px] text-[#98a1b8]">
                      {unstickAdvice.mode === "gemini" ? "Gemini API" : "Демо"}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#98a1b8] leading-relaxed">
                    {unstickAdvice.empathy}
                  </p>
                  <p className="text-sm font-semibold text-[#f3f4f8] bg-[#12141c] rounded-xl px-3 py-2 border border-[#2e3448]">
                    {unstickAdvice.tinyAction}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function FocusPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-8 text-center text-sm text-[#98a1b8]">
          Загружаем фокус-таймер...
        </div>
      }
    >
      <FocusTimerWorkspace />
    </Suspense>
  );
}
