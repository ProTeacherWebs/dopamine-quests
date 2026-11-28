import {
  DopamineStateSchema,
  type DopamineState,
  type ProposalQuest,
  type Quest,
  type QuestCategory,
} from "@/types/quest";

export const STORAGE_KEY = "dopamine_quests_v1";
export const XP_PER_LEVEL = 150;

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function createId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function createStarterState(
  todayIso = "2026-01-01",
  nowIso = "2026-01-01T00:00:00.000Z"
): DopamineState {
  return {
    version: 1,
    xp: 40,
    activeDays: [todayIso],
    quests: [
      {
        id: "quest_starter_1",
        title: "Разобрать один небольшой угол или стол",
        description:
          "Не вся квартира, а только поверхность перед глазами — быстрая дофаминовая победа.",
        category: "home",
        xp: 35,
        energyCost: "low",
        microSteps: [
          {
            id: "step_s1_1",
            title: "Убрать 3 лишних предмета или кружки",
            minutes: 2,
            done: false,
          },
          {
            id: "step_s1_2",
            title: "Сложить оставшееся в одну аккуратную стопку",
            minutes: 3,
            done: false,
          },
        ],
        encouragement: "Чистый стол сразу снижает шум в голове.",
        status: "active",
        createdAt: nowIso,
      },
      {
        id: "quest_starter_2",
        title: "Сдвинуть самую важную задачу дня на 5 минут",
        description:
          "Просто открыть файл или набросать пару тезисов — без давления доделать всё сразу.",
        category: "work",
        xp: 45,
        energyCost: "medium",
        microSteps: [
          {
            id: "step_s2_1",
            title: "Открыть нужный документ или проект",
            minutes: 1,
            done: false,
          },
          {
            id: "step_s2_2",
            title: "Написать первый черновой абзац или 1 шаг кода",
            minutes: 4,
            done: false,
          },
        ],
        encouragement: "Самое сложное — первые 2 минуты. Дальше пойдёт легче!",
        status: "active",
        createdAt: nowIso,
      },
    ],
    sessions: [],
    settings: {
      dailyQuestCap: 4,
      reducedMotion: false,
      customGeminiKey: "",
      defaultSprintMinutes: 10,
    },
  };
}

export function loadStateFromStorage(): DopamineState {
  if (typeof window === "undefined") {
    return createStarterState();
  }
  const freshStarter = () =>
    createStarterState(getTodayIsoDate(), new Date().toISOString());
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = freshStarter();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    const validated = DopamineStateSchema.safeParse(parsed);
    if (validated.success) {
      return validated.data;
    }
    return freshStarter();
  } catch {
    return freshStarter();
  }
}

export function saveStateToStorage(state: DopamineState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Игнорируем переполнение localStorage
  }
}

export function computeLevelInfo(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  const safeXp = Math.max(0, xp);
  const level = Math.floor(safeXp / XP_PER_LEVEL) + 1;
  const currentLevelXp = safeXp % XP_PER_LEVEL;
  const nextLevelXp = XP_PER_LEVEL;
  const progressPercent = Math.min(
    100,
    Math.round((currentLevelXp / nextLevelXp) * 100)
  );
  return { level, currentLevelXp, nextLevelXp, progressPercent };
}

export function proposalToQuest(proposal: ProposalQuest): Quest {
  return {
    id: createId("quest"),
    title: proposal.title,
    description: proposal.description,
    category: proposal.category,
    xp: proposal.xp,
    energyCost: proposal.energyCost,
    microSteps: proposal.microSteps.map((step) => ({
      id: createId("step"),
      title: step.title,
      minutes: step.minutes,
      done: false,
    })),
    encouragement: proposal.encouragement,
    status: "active",
    createdAt: new Date().toISOString(),
  };
}

export function parseBackupJson(jsonText: string): DopamineState {
  const raw = JSON.parse(jsonText);
  return DopamineStateSchema.parse(raw);
}

export const CATEGORY_LABELS: Record<QuestCategory, string> = {
  work: "Работа",
  study: "Учёба",
  home: "Быт",
  self: "Забота о себе",
};
