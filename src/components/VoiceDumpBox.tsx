"use client";

import { useCallback, useState } from "react";
import {
  BatteryLow,
  BatteryMedium,
  Loader2,
  Mic,
  MicOff,
  Sparkles,
  Zap,
} from "lucide-react";
import { useQuests } from "@/context/QuestContext";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import type { EnergyLevel, ProposalQuest } from "@/types/quest";

interface VoiceDumpBoxProps {
  activeCount: number;
  onProposalsReceived: (result: {
    quests: ProposalQuest[];
    burnoutWarning: string | null;
    mode: "gemini" | "demo";
    model: string;
  }) => void;
}

const ENERGY_OPTIONS: Array<{
  value: EnergyLevel;
  label: string;
  hint: string;
  icon: typeof BatteryLow;
}> = [
  {
    value: "low",
    label: "Батарейка 20%",
    hint: "1–2 бережных шага",
    icon: BatteryLow,
  },
  {
    value: "normal",
    label: "Норма",
    hint: "Спокойный темп",
    icon: BatteryMedium,
  },
  {
    value: "hyperfocus",
    label: "Гиперфокус",
    hint: "Можно чуть глубже",
    icon: Zap,
  },
];

const QUICK_EXAMPLES = [
  "разобрать почту и помыть посуду",
  "подготовить конспект по лекции и сходить за водой",
  "ответить клиенту по проекту, оплатить интернет",
];

export function VoiceDumpBox({
  activeCount,
  onProposalsReceived,
}: VoiceDumpBoxProps) {
  const { state } = useQuests();
  const [input, setInput] = useState("");
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>("normal");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const appendTranscript = useCallback((chunk: string) => {
    setInput((prev) => (prev.trim() ? `${prev.trim()} ${chunk}` : chunk));
  }, []);

  const { isSupported, isListening, voiceError, toggleListening, stopListening } =
    useVoiceInput(appendTranscript);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    if (isListening) {
      stopListening();
    }

    setErrorMsg(null);
    setIsLoading(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (state.settings.customGeminiKey.trim()) {
        headers["x-gemini-api-key"] = state.settings.customGeminiKey.trim();
      }

      const response = await fetch("/api/quests/parse", {
        method: "POST",
        headers,
        body: JSON.stringify({
          input: input.trim(),
          energyLevel,
          existingActiveCount: activeCount,
          dailyCap: state.settings.dailyQuestCap,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || "Не получилось разобрать задачи.");
        return;
      }

      onProposalsReceived({
        quests: data.quests,
        burnoutWarning: data.burnoutWarning ?? null,
        mode: data.mode ?? "demo",
        model: data.model ?? "gemini-3.1-flash-lite",
      });
      setInput("");
    } catch {
      setErrorMsg("Проблема с соединением. Попробуй ещё раз.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a] p-5 sm:p-6 shadow-lg shadow-black/20">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#f3f4f8]">
            Выгрузи всё, что крутится в голове
          </h1>
          <p className="text-sm text-[#98a1b8] mt-0.5">
            Надиктуй голосом или напиши как есть — Gemini 3.1 Flash Lite превратит
            это в посильные квесты.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-200">
          <Sparkles className="h-3.5 w-3.5" />
          Gemini 3.1 Flash Lite
        </span>
      </div>

      <div className="mb-4">
        <span className="block text-xs font-medium text-[#98a1b8] mb-2">
          Сколько сейчас ресурса?
        </span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {ENERGY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = energyLevel === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setEnergyLevel(opt.value)}
                className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  selected
                    ? "border-amber-400/60 bg-amber-500/15 text-[#f3f4f8]"
                    : "border-[#2e3448] bg-[#232838]/60 text-[#98a1b8] hover:border-[#3e4661] hover:text-[#f3f4f8]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    selected ? "text-amber-300" : "text-[#98a1b8]"
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-tight">
                    {opt.label}
                  </div>
                  <div className="text-[11px] opacity-80">{opt.hint}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
            placeholder="Например: надо дописать отчёт клиенту, помыть кружки и не забыть погулять..."
            aria-label="Поле для выгрузки мыслей и задач"
            className="w-full rounded-2xl border border-[#2e3448] bg-[#12141c] px-4 py-3.5 text-sm sm:text-base text-[#f3f4f8] placeholder:text-[#66708a] focus:border-amber-400/70 focus:outline-none resize-y"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleListening}
              disabled={!isSupported}
              title={
                isSupported
                  ? "Надиктовать задачи голосом"
                  : "В этом браузере голосовой ввод недоступен"
              }
              className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                isListening
                  ? "animate-voice-pulse border-rose-400 bg-rose-500/20 text-rose-200"
                  : isSupported
                    ? "border-[#2e3448] bg-[#232838] text-[#f3f4f8] hover:border-amber-400/50"
                    : "border-[#2e3448]/60 bg-[#232838]/40 text-[#66708a] cursor-not-allowed"
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-4 w-4 text-rose-300" />
                  <span>Остановить запись</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4 text-amber-300" />
                  <span>
                    {isSupported ? "Надиктовать голосом" : "Голос недоступен"}
                  </span>
                </>
              )}
            </button>

            <div className="hidden md:flex items-center gap-1.5">
              {QUICK_EXAMPLES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setInput(sample)}
                  className="rounded-xl border border-[#2e3448] bg-[#12141c]/60 px-2.5 py-1.5 text-xs text-[#98a1b8] hover:text-[#f3f4f8] hover:border-[#3e4661] transition-colors"
                >
                  + {sample.slice(0, 24)}...
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || input.trim().length < 2}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 px-5 py-2.5 text-sm font-semibold text-[#12141c] shadow-md shadow-amber-500/15 transition-opacity hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed w-full sm:w-auto"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Разбираю...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Разобрать с Gemini</span>
              </>
            )}
          </button>
        </div>

        {(voiceError || errorMsg) && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
            {voiceError || errorMsg}
          </p>
        )}
      </form>
    </section>
  );
}
