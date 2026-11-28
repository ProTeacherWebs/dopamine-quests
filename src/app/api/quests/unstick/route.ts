import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  buildDemoUnstick,
  generateStructuredJson,
  PRIMARY_GEMINI_MODEL,
} from "@/lib/gemini";
import { UnstickResponseSchema } from "@/types/quest";

const UnstickRequestSchema = z.object({
  questTitle: z.string().trim().min(1).max(200),
  reason: z.string().trim().min(1).max(200),
});

const SYSTEM_PROMPT = `Ты — заботливый СДВГ-коуч. Пользователь во время фокус-таймера нажал кнопку «Я залип».
Не читай нотаций и не вызывай чувство вины. Дай короткую тёплую поддержку (1–2 предложения) и ОДНО конкретное физическое/простое действие на 30–60 секунд, чтобы мягко вернуться в работу.
Формат строго JSON на русском языке:
{
  "empathy": string,
  "tinyAction": string,
  "durationSeconds": number (30..120)
}`;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsedBody = UnstickRequestSchema.safeParse(body);

    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "Некорректные данные" },
        { status: 400 }
      );
    }

    const headerKey = request.headers.get("x-gemini-api-key");
    const hasKey = Boolean(
      headerKey?.trim() || process.env.GEMINI_API_KEY?.trim()
    );

    if (!hasKey) {
      const demo = buildDemoUnstick(parsedBody.data);
      return NextResponse.json({
        mode: "demo",
        model: PRIMARY_GEMINI_MODEL,
        ...demo,
      });
    }

    const prompt = `Текущий квест: "${parsedBody.data.questTitle}"
Причина ступора: "${parsedBody.data.reason}"`;

    try {
      const { data, model } = await generateStructuredJson({
        apiKey: headerKey,
        systemInstruction: SYSTEM_PROMPT,
        prompt,
        schema: UnstickResponseSchema,
      });

      return NextResponse.json({
        mode: "gemini",
        model,
        ...data,
      });
    } catch (aiError) {
      console.error("Gemini unstick error, falling back to demo:", aiError);
      const demo = buildDemoUnstick(parsedBody.data);
      return NextResponse.json({
        mode: "demo",
        model: PRIMARY_GEMINI_MODEL,
        ...demo,
      });
    }
  } catch {
    return NextResponse.json(
      { error: "Не удалось получить подсказку" },
      { status: 400 }
    );
  }
}
