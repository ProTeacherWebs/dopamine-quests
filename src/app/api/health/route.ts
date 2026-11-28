import { NextResponse } from "next/server";
import { PRIMARY_GEMINI_MODEL } from "@/lib/gemini";

export async function GET() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  return NextResponse.json({
    ok: true,
    model: PRIMARY_GEMINI_MODEL,
    geminiConfigured,
    mode: geminiConfigured ? "gemini" : "demo",
  });
}
