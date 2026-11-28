import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import type {
  EnergyLevel,
  ProposalQuest,
  QuestCategory,
  UnstickResult,
} from "@/types/quest";

export const PRIMARY_GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-3.1-flash-lite";
const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite-preview";

export type AiExecutionMode = "gemini" | "demo";

interface GenerateOptions<T> {
  apiKey?: string | null;
  systemInstruction: string;
  prompt: string;
  schema: z.ZodType<T>;
}

function isModelNotFoundError(err: unknown): boolean {
  const message =
    err instanceof Error ? err.message : typeof err === "string" ? err : "";
  return (
    message.includes("404") ||
    message.includes("NOT_FOUND") ||
    message.toLowerCase().includes("not found")
  );
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Не удалось извлечь JSON из ответа Gemini");
  }
}

export async function generateStructuredJson<T>({
  apiKey,
  systemInstruction,
  prompt,
  schema,
}: GenerateOptions<T>): Promise<{ data: T; model: string }> {
  const resolvedKey = apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
  if (!resolvedKey) {
    throw new Error("NO_API_KEY");
  }

  const ai = new GoogleGenAI({ apiKey: resolvedKey });
  const candidates =
    PRIMARY_GEMINI_MODEL === FALLBACK_GEMINI_MODEL
      ? [PRIMARY_GEMINI_MODEL]
      : [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL];

  let lastError: unknown = null;

  for (const model of candidates) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.5,
        },
      });

      const rawText = response.text;
      if (!rawText) {
        throw new Error("Пустой ответ от Gemini");
      }

      const parsed = extractJsonObject(rawText);
      const validated = schema.parse(parsed);
      return { data: validated, model };
    } catch (error) {
      lastError = error;
      if (!isModelNotFoundError(error)) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Не удалось получить ответ от Gemini");
}

function inferCategory(text: string): QuestCategory {
  const lower = text.toLowerCase();
  if (
    /отчёт|отчет|код|задач|клиент|письм|работ|созвон|презентац|проект|дедлайн|фикс|документ/.test(
      lower
    )
  ) {
    return "work";
  }
  if (/уч[её]б|курс|лекц|конспект|экзамен|книг|англ|урок|стать/.test(lower)) {
    return "study";
  }
  if (/вод|отдых|прогул|душ|сон|дыхан|таблет|врач|зарядк|еда|поест/.test(lower)) {
    return "self";
  }
  return "home";
}

function splitSentences(input: string): string[] {
  return input
    .split(/[,;\n.!?]+|\s+и\s+/i)
    .map((part) => part.trim())
    .filter((part) => part.length >= 3);
}

export function buildDemoParsedQuests(params: {
  input: string;
  energyLevel: EnergyLevel;
  existingActiveCount: number;
  dailyCap: number;
}): { burnoutWarning: string | null; quests: ProposalQuest[] } {
  const parts = splitSentences(params.input);
  const rawItems = parts.length > 0 ? parts.slice(0, 3) : [params.input.trim()];

  const maxAllowed =
    params.energyLevel === "low" ? 1 : params.energyLevel === "normal" ? 2 : 3;
  const selected = rawItems.slice(0, maxAllowed);

  const isOverCap =
    params.existingActiveCount >= params.dailyCap ||
    (params.energyLevel === "low" && params.existingActiveCount >= 2);

  const burnoutWarning = isOverCap
    ? `У тебя уже ${params.existingActiveCount} активных квестов при лимите ${params.dailyCap}. Чтобы не выгореть, выбери только 1 самый лёгкий или отложи остальное на завтра — это абсолютно нормально.`
    : null;

  const stepMinutes = params.energyLevel === "low" ? 2 : 5;
  const energyCost =
    params.energyLevel === "low"
      ? "low"
      : params.energyLevel === "normal"
        ? "medium"
        : "high";

  const quests: ProposalQuest[] = selected.map((raw) => {
    const clean = raw.charAt(0).toUpperCase() + raw.slice(1);
    const category = inferCategory(clean);
    return {
      title: clean.length > 72 ? `${clean.slice(0, 69)}...` : clean,
      description:
        params.energyLevel === "low"
          ? "Бережный мини-квест для низкого заряда: важен сам старт, а не идеал."
          : "Разбито на крошечные шаги, чтобы мозгу было легко получить первый дофамин.",
      category,
      xp: params.energyLevel === "low" ? 30 : 45,
      energyCost,
      microSteps: [
        {
          title: `Открыть всё нужное для «${clean.slice(0, 36)}»`,
          minutes: 2,
        },
        {
          title: "Сделать самую маленькую первую часть без перфекционизма",
          minutes: stepMinutes,
        },
        {
          title: "Зафиксировать результат и похвалить себя",
          minutes: 2,
        },
      ],
      encouragement: "Маленький шаг уже считается победой!",
    };
  });

  return { burnoutWarning, quests };
}

export function buildDemoSimplifiedQuest(params: {
  title: string;
  microSteps: string[];
}): ProposalQuest {
  const shortTitle =
    params.title.length > 54 ? `${params.title.slice(0, 51)}...` : params.title;

  return {
    title: `Мини-версия: ${shortTitle}`,
    description:
      "Упростили до безопасного минимума: цель — просто сдвинуться с места за 2 минуты.",
    category: inferCategory(params.title),
    xp: 25,
    energyCost: "low",
    microSteps: [
      {
        title: "Поставить таймер на 2 минуты и просто открыть задачу",
        minutes: 2,
      },
      {
        title: params.microSteps[0]
          ? `Сделать только 10% от: ${params.microSteps[0].slice(0, 48)}`
          : "Набросать один черновой пункт и остановиться, если хватит",
        minutes: 3,
      },
    ],
    encouragement: "Сделал 2 минуты — уже герой дня.",
  };
}

export function buildDemoUnstick(params: {
  questTitle: string;
  reason: string;
}): UnstickResult {
  const lowerReason = params.reason.toLowerCase();

  if (lowerReason.includes("телефон")) {
    return {
      empathy:
        "Мозг просто искал быстрый дофамин — не ругай себя, такое случается с каждым.",
      tinyAction: `Положи телефон экраном вниз на 60 секунд и сделай одно крошечное касание к «${params.questTitle.slice(0, 40)}».`,
      durationSeconds: 60,
    };
  }

  if (lowerReason.includes("сил")) {
    return {
      empathy:
        "Когда батарейка на нуле, любое большое дело кажется стеной. Тебе не нужно делать всё сейчас.",
      tinyAction:
        "Выпей глоток воды, сделай 3 спокойных выдоха и открой только первую строчку задачи.",
      durationSeconds: 60,
    };
  }

  return {
    empathy:
      "Ступор — это не лень, а сигнал, что шаг сейчас слишком размытый или крупный для мозга.",
    tinyAction: `Не делай «${params.questTitle.slice(0, 38)}» целиком — просто запиши 1 самое простое слово или действие, с которого можно начать.`,
    durationSeconds: 60,
  };
}
