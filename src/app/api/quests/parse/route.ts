import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  buildDemoParsedQuests,
  generateStructuredJson,
  PRIMARY_GEMINI_MODEL,
} from "@/lib/gemini";
import { ParsedQuestsResponseSchema } from "@/types/quest";

const ParseRequestSchema = z.object({
  input: z.string().trim().min(2, "Опиши хотя бы одну мысль или задачу").max(2000),
  energyLevel: z.enum(["low", "normal", "hyperfocus"]),
  existingActiveCount: z.number().int().min(0).max(50).default(0),
  dailyCap: z.number().int().min(1).max(15).default(4),
});

const SYSTEM_PROMPT = `Ты — тёплый, поддерживающий СДВГ-помощник приложения «Дофамин-квесты».
Твоя задача — превратить поток мыслей пользователя (работа, учёба, быт или забота о себе) в 1–3 посильных квеста без перегруза и чувства вины.

Правила:
1. Отвечай ТОЛЬКО на русском языке.
2. Учитывай уровень энергии (low = батарейка 20%, normal = норма, hyperfocus = гиперфокус). При low предлагай максимум 1–2 очень бережных квеста с шагами по 2–3 минуты.
3. Если existingActiveCount >= dailyCap, обязательно напиши тёплое, бережное burnoutWarning (без стыда и упрёков), предложив выбрать только один лёгкий квест.
4. Категории строго из списка: "work", "study", "home", "self".
5. energyCost строго из списка: "low", "medium", "high".
6. В каждом квесте от 2 до 4 конкретных микрошагов (начинаются с понятного действия, длительность 1–15 минут).
7. Формат строго JSON:
{
  "burnoutWarning": string | null,
  "quests": [
    {
      "title": string,
      "description": string,
      "category": "work" | "study" | "home" | "self",
      "xp": number (15..120),
      "energyCost": "low" | "medium" | "high",
      "microSteps": [{ "title": string, "minutes": number }],
      "encouragement": string
    }
  ]
}`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsedBody = ParseRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json(
        { error: parsedBody.error.issues[0]?.message || "Некорректные данные" },
        { status: 400 }
      );
    }

    const headerKey = request.headers.get("x-gemini-api-key");
    const hasKey = Boolean(
      headerKey?.trim() || process.env.GEMINI_API_KEY?.trim()
    );

    if (!hasKey) {
      const demo = buildDemoParsedQuests(parsedBody.data);
      return NextResponse.json({
        mode: "demo",
        model: PRIMARY_GEMINI_MODEL,
        ...demo,
      });
    }

    const prompt = `Входной текст пользователя: """${parsedBody.data.input}"""
Уровень энергии: ${parsedBody.data.energyLevel}
Уже активных квестов: ${parsedBody.data.existingActiveCount}
Мягкий дневной лимит: ${parsedBody.data.dailyCap}`;

    try {
      const { data, model } = await generateStructuredJson({
        apiKey: headerKey,
        systemInstruction: SYSTEM_PROMPT,
        prompt,
        schema: ParsedQuestsResponseSchema,
      });

      return NextResponse.json({
        mode: "gemini",
        model,
        burnoutWarning: data.burnoutWarning ?? null,
        quests: data.quests,
      });
    } catch (aiError) {
      console.error("Gemini parse error, falling back to demo:", aiError);
      const demo = buildDemoParsedQuests(parsedBody.data);
      return NextResponse.json({
        mode: "demo",
        model: PRIMARY_GEMINI_MODEL,
        fallbackReason:
          "Не удалось связаться с Gemini API, сработал локальный помощник.",
        ...demo,
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Не удалось обработать запрос" },
      { status: 400 }
    );
  }
}
