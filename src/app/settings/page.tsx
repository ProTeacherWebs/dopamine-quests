"use client";

import { useEffect, useState } from "react";
import {
  Download,
  KeyRound,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Upload,
} from "lucide-react";
import { useQuests } from "@/context/QuestContext";

export default function SettingsPage() {
  const {
    state,
    updateSettings,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useQuests();

  const [draftKey, setDraftKey] = useState<string | null>(null);
  const keyInput = draftKey ?? state.settings.customGeminiKey;
  const [healthInfo, setHealthInfo] = useState<{
    model: string;
    geminiConfigured: boolean;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setHealthInfo({
            model: data.model || "gemini-3.1-flash-lite",
            geminiConfigured: Boolean(data.geminiConfigured),
          });
        }
      })
      .catch(() => {
        // Игнорируем ошибку сети
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleExport = () => {
    const content = exportBackupJson();
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "dopamine-quests-backup.json";
    anchor.click();
    URL.revokeObjectURL(url);
    setErrorMessage(null);
    setStatusMessage("Резервная копия выгружена в JSON.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = importBackupJson(text);
    if (result.ok) {
      setErrorMessage(null);
      setStatusMessage("Данные успешно восстановлены из JSON-файла!");
    } else {
      setStatusMessage(null);
      setErrorMessage(result.error || "Ошибка импорта файла.");
    }
    e.target.value = "";
  };

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    updateSettings({ customGeminiKey: cleaned });
    setDraftKey(null);
    setErrorMessage(null);
    setStatusMessage(
      cleaned
        ? "Личный Gemini API-ключ сохранён локально в браузере."
        : "Личный ключ очищен — используется серверная конфигурация."
    );
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <section className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-amber-300" />
          <h1 className="text-xl font-bold text-[#f3f4f8]">
            Комфорт и анти-выгорание
          </h1>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#2e3448] bg-[#12141c]/60 p-4">
          <div>
            <div className="text-sm font-semibold text-[#f3f4f8]">
              Уменьшить анимации
            </div>
            <p className="text-xs text-[#98a1b8]">
              Убирает вспышки и плавные эффекты, если хочется максимального
              спокойствия.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.settings.reducedMotion}
            data-testid="reduced-motion-toggle"
            onClick={() =>
              updateSettings({ reducedMotion: !state.settings.reducedMotion })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border transition-colors ${
              state.settings.reducedMotion
                ? "border-amber-400 bg-amber-500"
                : "border-[#2e3448] bg-[#232838]"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#12141c] shadow transition-transform mt-0.5 ${
                state.settings.reducedMotion ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="rounded-2xl border border-[#2e3448] bg-[#12141c]/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="daily-cap-range"
              className="text-sm font-semibold text-[#f3f4f8]"
            >
              Мягкий дневной лимит квестов
            </label>
            <span
              data-testid="daily-cap-value"
              className="font-mono text-sm font-bold text-amber-300"
            >
              {state.settings.dailyQuestCap}
            </span>
          </div>
          <input
            id="daily-cap-range"
            type="range"
            min={2}
            max={7}
            value={state.settings.dailyQuestCap}
            onChange={(e) =>
              updateSettings({ dailyQuestCap: Number(e.target.value) })
            }
            className="w-full accent-amber-400 cursor-pointer"
          />
          <p className="text-xs text-[#98a1b8]">
            Когда активных квестов становится больше этого порога, AI бережно
            предупредит о риске перегруза.
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#f3f4f8] flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-amber-300" />
            Gemini 3.1 Flash Lite API
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2e3448] bg-[#12141c] px-3 py-1 text-xs text-[#98a1b8]">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            {healthInfo?.geminiConfigured || state.settings.customGeminiKey
              ? `Активна (${healthInfo?.model || "gemini-3.1-flash-lite"})`
              : "Демо-режим (серверный ключ не задан)"}
          </span>
        </div>

        <form onSubmit={handleSaveKey} className="space-y-3">
          <label
            htmlFor="gemini-key-input"
            className="block text-xs text-[#98a1b8]"
          >
            Необязательно: вставь свой ключ из Google AI Studio (хранится только
            в твоём браузере).
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="gemini-key-input"
              type="password"
              value={keyInput}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="AIza..."
              className="flex-1 rounded-2xl border border-[#2e3448] bg-[#12141c] px-4 py-2.5 text-sm text-[#f3f4f8] placeholder:text-[#66708a] focus:border-amber-400/70 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-2xl bg-[#232838] border border-[#2e3448] px-4 py-2.5 text-sm font-semibold text-[#f3f4f8] hover:border-amber-400/50 transition-colors"
            >
              Сохранить ключ
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-[#f3f4f8] flex items-center gap-2">
          <Shield className="h-4 w-4 text-emerald-300" />
          Резервная копия данных (JSON)
        </h2>
        <p className="text-xs sm:text-sm text-[#98a1b8]">
          Все квесты, XP и статистика хранятся локально на этом устройстве.
          Можешь в любой момент скачать бэкап или перенести его на другой
          браузер.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-2xl border border-[#2e3448] bg-[#232838] px-4 py-2.5 text-sm font-medium text-[#f3f4f8] hover:border-amber-400/50 transition-colors"
          >
            <Download className="h-4 w-4 text-amber-300" />
            Экспортировать JSON
          </button>

          <label className="inline-flex items-center gap-2 rounded-2xl border border-[#2e3448] bg-[#232838] px-4 py-2.5 text-sm font-medium text-[#f3f4f8] hover:border-emerald-400/50 transition-colors cursor-pointer">
            <Upload className="h-4 w-4 text-emerald-300" />
            <span>Импортировать JSON</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              data-testid="import-json-input"
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              resetAllData();
              setStatusMessage("Локальные данные сброшены к стартовому виду.");
            }}
            className="inline-flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-200 hover:bg-rose-500/20 transition-colors ml-auto"
          >
            <RotateCcw className="h-4 w-4" />
            Сбросить данные
          </button>
        </div>

        {statusMessage && (
          <p
            data-testid="settings-status"
            className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2"
          >
            {statusMessage}
          </p>
        )}

        {errorMessage && (
          <p className="text-xs text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
            {errorMessage}
          </p>
        )}
      </section>
    </div>
  );
}
