import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  buildDemoSimplifiedQuest,
  generateStructuredJson,
  PRIMARY_GEMINI_MODEL,
} from "@/lib/gemini";
import { SimplifiedQuestResponseSchema } from "@/types/quest";

const SimplifyRequestSchema = z.object({
  title: z.string().trim().min(1).max(200),
  microSteps: z.array(z.string()).max(10).default([]),
});

const SYSTEM_PROMPT = `Ты — СДВГ-помощник приложения «Дофамин-квесты».
Пользователь нажал «Упростить ещё», потому что текущий квест всё ещё кажется слишком большим или страшным.
Уменьши масштаб задачи в 2–3 раза: оставь 2 крошечных шага по 2–3 минуты, убери перфекционизм, поставь energyCost: "low".
Отвечай строго на русском языке в формате JSON:
{
  "quest": {
    "title": string,
    "description": string,
    "category": "work" | "study" | "home" | "self",
    "xp": number (15..60),
    "energyCost": "low",
    "microSteps": [{ "title": string, "minutes": number }],
    "encouragement": string
  }
}`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsedBody = SimplifyRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Некорректные данные для упрощения" },
        { status: 400 }
      );
    }

    const headerKey = request.headers.get("x-gemini-api-key");
    const hasKey = Boolean(
      headerKey?.trim() || process.env.GEMINI_API_KEY?.trim()
    );

    if (!hasKey) {
      const quest = buildDemoSimplifiedQuest(parsedBody.data);
      return NextResponse.json({
        mode: "demo",
        model: PRIMARY_GEMINI_MODEL,
        quest,
      });
    }

    const prompt = `Квест: "${parsedBody.data.title}"
Текущие шаги: ${parsedBody.data.microSteps.join("; ") || "не заданы"}
Сделай версию на 2–5 минут, от которой невозможно испугаться.`;

    try {
      const { data, model } = await generateStructuredJson({
        apiKey: headerKey,
        systemInstruction: SYSTEM_PROMPT,
        prompt,
        schema: SimplifiedQuestResponseSchema,
      });

      return NextResponse.json({
        mode: "gemini",
        model,
        quest: data.quest,
      });
    } catch (aiError) {
      console.error("Gemini simplify error, falling back to demo:", aiError);
      const quest = buildDemoSimplifiedQuest(parsedBody.data);
      return NextResponse.json({
        mode: "demo",
        model: PRIMARY_GEMINI_MODEL,
        quest,
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Не удалось упростить квест" },
      { status: 400 }
    );
  }
}
