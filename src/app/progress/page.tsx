"use client";

import { useMemo } from "react";
import {
  Award,
  BatteryCharging,
  CalendarHeart,
  CheckCircle2,
  Flame,
  Timer,
} from "lucide-react";
import { useQuests } from "@/context/QuestContext";
import { CATEGORY_LABELS } from "@/lib/storage";
import type { MoodImpact, QuestCategory } from "@/types/quest";

const MOOD_META: Record<
  MoodImpact,
  { label: string; barClass: string; badgeClass: string }
> = {
  energized: {
    label: "Зарядило энергией",
    barClass: "bg-emerald-400",
    badgeClass: "text-emerald-300",
  },
  neutral: {
    label: "Спокойно / норм",
    barClass: "bg-amber-400",
    badgeClass: "text-amber-300",
  },
  drained: {
    label: "Выжало силы",
    barClass: "bg-rose-400",
    badgeClass: "text-rose-300",
  },
};

export default function ProgressPage() {
  const { state, levelInfo } = useQuests();

  const completedQuests = useMemo(
    () =>
      state.quests
        .filter((q) => q.status === "completed")
        .sort((a, b) =>
          (b.completedAt || "").localeCompare(a.completedAt || "")
        ),
    [state.quests]
  );

  const totalFocusMinutes = useMemo(
    () => state.sessions.reduce((sum, s) => sum + s.durationMinutes, 0),
    [state.sessions]
  );

  const moodCounts = useMemo(() => {
    const counts: Record<MoodImpact, number> = {
      energized: 0,
      neutral: 0,
      drained: 0,
    };
    completedQuests.forEach((q) => {
      if (q.moodImpact) {
        counts[q.moodImpact] += 1;
      }
    });
    return counts;
  }, [completedQuests]);

  const totalMoodEntries =
    moodCounts.energized + moodCounts.neutral + moodCounts.drained;

  const categoryCounts = useMemo(() => {
    const map: Record<QuestCategory, number> = {
      work: 0,
      study: 0,
      home: 0,
      self: 0,
    };
    completedQuests.forEach((q) => {
      map[q.category] += 1;
    });
    return map;
  }, [completedQuests]);

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-amber-300">
              <Award className="h-4 w-4" />
              Уровень {levelInfo.level}
            </span>
            <span className="font-mono text-xs text-[#98a1b8]">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP до нового
              уровня
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-[#12141c] overflow-hidden mb-3">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-400 transition-all duration-500"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
          <p className="text-xs sm:text-sm text-[#98a1b8]">
            Каждый шаг, фокус-спринт и закрытый квест приближают следующий
            уровень. Темп задаёшь только ты.
          </p>
        </div>

        <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-[#1a1e2a] to-[#232838] p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold">
            <CalendarHeart className="h-4 w-4" />
            Мягкая серия
          </div>
          <div className="my-2">
            <span className="font-mono text-3xl font-bold text-[#f3f4f8]">
              {state.activeDays.length}
            </span>{" "}
            <span className="text-sm text-[#98a1b8]">
              {state.activeDays.length === 1 ? "день" : "дн."} заботы о себе
            </span>
          </div>
          <p className="text-xs text-[#98a1b8]">
            Пропуски не обнуляют прогресс — отдых тоже часть пути.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5">
          <div className="flex items-center gap-2 text-xs text-[#98a1b8] mb-1">
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            Закрыто квестов
          </div>
          <div
            data-testid="stats-completed-quests"
            className="font-mono text-2xl font-bold text-[#f3f4f8]"
          >
            {completedQuests.length}
          </div>
        </div>

        <div className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5">
          <div className="flex items-center gap-2 text-xs text-[#98a1b8] mb-1">
            <Timer className="h-4 w-4 text-amber-300" />
            Минут в фокусе
          </div>
          <div
            data-testid="stats-focus-minutes"
            className="font-mono text-2xl font-bold text-[#f3f4f8]"
          >
            {totalFocusMinutes}
          </div>
        </div>

        <div className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5">
          <div className="flex items-center gap-2 text-xs text-[#98a1b8] mb-1">
            <Flame className="h-4 w-4 text-rose-300" />
            Всего заработано
          </div>
          <div
            data-testid="stats-total-xp"
            className="font-mono text-2xl font-bold text-[#f3f4f8]"
          >
            {state.xp} XP
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#f3f4f8] flex items-center gap-2">
            <BatteryCharging className="h-4 w-4 text-amber-300" />
            Дофамин-карта энергии
          </h2>
          {totalMoodEntries === 0 ? (
            <p className="text-xs sm:text-sm text-[#98a1b8]">
              Отмечай ощущение после завершения квестов — здесь появится карта
              того, что тебя заряжает, а что выматывает.
            </p>
          ) : (
            <div className="space-y-3">
              {(Object.keys(MOOD_META) as MoodImpact[]).map((key) => {
                const count = moodCounts[key];
                const pct = Math.round((count / totalMoodEntries) * 100);
                const meta = MOOD_META[key];
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className={meta.badgeClass}>{meta.label}</span>
                      <span className="font-mono text-[#98a1b8]">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#12141c] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${meta.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-bold text-[#f3f4f8]">
            Баланс сфер жизни
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(CATEGORY_LABELS) as QuestCategory[]).map((cat) => (
              <div
                key={cat}
                className="rounded-2xl border border-[#2e3448] bg-[#12141c]/60 p-3.5"
              >
                <div className="text-xs text-[#98a1b8]">
                  {CATEGORY_LABELS[cat]}
                </div>
                <div className="font-mono text-xl font-bold text-[#f3f4f8] mt-1">
                  {categoryCounts[cat]}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-bold text-[#f3f4f8]">
          Журнал микропобед
        </h2>
        {completedQuests.length === 0 && state.sessions.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#98a1b8]">
            Как только закроешь первый квест или фокус-спринт, он сохранится
            здесь как повод гордиться собой.
          </p>
        ) : (
          <ul data-testid="wins-log" className="space-y-2">
            {completedQuests.slice(0, 8).map((q) => (
              <li
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2e3448]/70 bg-[#12141c]/60 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-[#f3f4f8]">{q.title}</span>
                  <span className="ml-2 text-xs text-[#98a1b8]">
                    {CATEGORY_LABELS[q.category]}
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-emerald-300">
                  +{q.xp} XP
                </span>
              </li>
            ))}
            {state.sessions.slice(0, 6).map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2e3448]/70 bg-[#12141c]/60 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <span className="font-medium text-[#f3f4f8]">
                    Фокус: {s.questTitle}
                  </span>
                  <span className="ml-2 font-mono text-xs text-[#98a1b8]">
                    ({s.durationMinutes} мин)
                  </span>
                </div>
                <span className="font-mono text-xs font-bold text-amber-300">
                  +{s.xpEarned} XP
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
