"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  computeLevelInfo,
  createId,
  createStarterState,
  getTodayIsoDate,
  loadStateFromStorage,
  parseBackupJson,
  proposalToQuest,
  saveStateToStorage,
} from "@/lib/storage";
import type {
  DopamineState,
  MoodImpact,
  ProposalQuest,
  Quest,
  UserSettings,
} from "@/types/quest";

export interface DopamineCelebration {
  id: string;
  xp: number;
  message: string;
}

interface QuestContextValue {
  state: DopamineState;
  hydrated: boolean;
  levelInfo: ReturnType<typeof computeLevelInfo>;
  celebration: DopamineCelebration | null;
  dismissCelebration: () => void;
  acceptProposal: (proposal: ProposalQuest) => Quest;
  toggleMicroStep: (questId: string, stepId: string) => void;
  completeQuest: (questId: string, moodImpact?: MoodImpact) => void;
  deleteQuest: (questId: string) => void;
  recordFocusSession: (params: {
    questId?: string;
    questTitle: string;
    durationMinutes: number;
  }) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string };
  resetAllData: () => void;
}

const QuestContext = createContext<QuestContextValue | null>(null);

function withTodayActive(activeDays: string[]): string[] {
  const today = getTodayIsoDate();
  return activeDays.includes(today) ? activeDays : [...activeDays, today];
}

export function QuestProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DopamineState>(() => createStarterState());
  const [hydrated, setHydrated] = useState(false);
  const [celebration, setCelebration] = useState<DopamineCelebration | null>(
    null
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loaded = loadStateFromStorage();
      setState(loaded);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveStateToStorage(state);
  }, [state, hydrated]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle(
      "reduced-motion",
      state.settings.reducedMotion
    );
  }, [state.settings.reducedMotion]);

  const triggerCelebration = useCallback((xp: number, message: string) => {
    setCelebration({ id: createId("toast"), xp, message });
  }, []);

  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => {
      setCelebration(null);
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [celebration]);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const acceptProposal = useCallback(
    (proposal: ProposalQuest): Quest => {
      const newQuest = proposalToQuest(proposal);
      setState((prev) => ({
        ...prev,
        activeDays: withTodayActive(prev.activeDays),
        quests: [newQuest, ...prev.quests],
      }));
      triggerCelebration(5, "Квест принят! Поехали маленькими шагами");
      return newQuest;
    },
    [triggerCelebration]
  );

  const toggleMicroStep = useCallback(
    (questId: string, stepId: string) => {
      let earned = 0;
      setState((prev) => {
        const quests = prev.quests.map((quest) => {
          if (quest.id !== questId) return quest;
          const microSteps = quest.microSteps.map((step) => {
            if (step.id !== stepId) return step;
            const nextDone = !step.done;
            if (nextDone) earned = 10;
            return { ...step, done: nextDone };
          });
          return { ...quest, microSteps };
        });

        return {
          ...prev,
          xp: prev.xp + earned,
          activeDays: earned > 0 ? withTodayActive(prev.activeDays) : prev.activeDays,
          quests,
        };
      });

      if (earned > 0) {
        triggerCelebration(earned, "Микрошаг сделан! Мозг получил дофамин");
      }
    },
    [triggerCelebration]
  );

  const completeQuest = useCallback(
    (questId: string, moodImpact?: MoodImpact) => {
      let awardedXp = 0;
      let title = "";
      setState((prev) => {
        const quests = prev.quests.map((quest) => {
          if (quest.id !== questId || quest.status === "completed") return quest;
          awardedXp = quest.xp;
          title = quest.title;
          return {
            ...quest,
            status: "completed" as const,
            completedAt: new Date().toISOString(),
            moodImpact,
            microSteps: quest.microSteps.map((s) => ({ ...s, done: true })),
          };
        });

        return {
          ...prev,
          xp: prev.xp + awardedXp,
          activeDays:
            awardedXp > 0 ? withTodayActive(prev.activeDays) : prev.activeDays,
          quests,
        };
      });

      if (awardedXp > 0) {
        triggerCelebration(
          awardedXp,
          `Квест «${title.slice(0, 32)}» закрыт! Отличная работа`
        );
      }
    },
    [triggerCelebration]
  );

  const deleteQuest = useCallback((questId: string) => {
    setState((prev) => ({
      ...prev,
      quests: prev.quests.filter((q) => q.id !== questId),
    }));
  }, []);

  const recordFocusSession = useCallback(
    (params: { questId?: string; questTitle: string; durationMinutes: number }) => {
      const xpEarned = Math.max(15, params.durationMinutes * 3);
      const session = {
        id: createId("focus"),
        questId: params.questId,
        questTitle: params.questTitle,
        durationMinutes: params.durationMinutes,
        completedAt: new Date().toISOString(),
        xpEarned,
      };
      setState((prev) => ({
        ...prev,
        xp: prev.xp + xpEarned,
        activeDays: withTodayActive(prev.activeDays),
        sessions: [session, ...prev.sessions],
      }));
      triggerCelebration(
        xpEarned,
        `Фокус-спринт (${params.durationMinutes} мин) засчитан!`
      );
    },
    [triggerCelebration]
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackupJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = parseBackupJson(jsonText);
        setState(parsed);
        saveStateToStorage(parsed);
        triggerCelebration(0, "Резервная копия успешно восстановлена!");
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: "Файл не похож на резервную копию «Дофамин-квестов».",
        };
      }
    },
    [triggerCelebration]
  );

  const resetAllData = useCallback(() => {
    const fresh = createStarterState(getTodayIsoDate(), new Date().toISOString());
    setState(fresh);
    saveStateToStorage(fresh);
  }, []);

  const levelInfo = useMemo(() => computeLevelInfo(state.xp), [state.xp]);

  const value = useMemo<QuestContextValue>(
    () => ({
      state,
      hydrated,
      levelInfo,
      celebration,
      dismissCelebration,
      acceptProposal,
      toggleMicroStep,
      completeQuest,
      deleteQuest,
      recordFocusSession,
      updateSettings,
      exportBackupJson,
      importBackupJson,
      resetAllData,
    }),
    [
      state,
      hydrated,
      levelInfo,
      celebration,
      dismissCelebration,
      acceptProposal,
      toggleMicroStep,
      completeQuest,
      deleteQuest,
      recordFocusSession,
      updateSettings,
      exportBackupJson,
      importBackupJson,
      resetAllData,
    ]
  );

  return (
    <QuestContext.Provider value={value}>{children}</QuestContext.Provider>
  );
}

export function useQuests(): QuestContextValue {
  const ctx = useContext(QuestContext);
  if (!ctx) {
    throw new Error("useQuests должен вызываться внутри QuestProvider");
  }
  return ctx;
}
