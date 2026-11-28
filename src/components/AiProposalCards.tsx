"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Loader2,
  Sparkles,
  Timer,
  Wand2,
  X,
} from "lucide-react";
import { useQuests } from "@/context/QuestContext";
import { CATEGORY_LABELS } from "@/lib/storage";
import type { ProposalQuest } from "@/types/quest";

interface AiProposalCardsProps {
  proposals: ProposalQuest[];
  burnoutWarning: string | null;
  mode: "gemini" | "demo";
  model: string;
  onUpdateProposal: (index: number, next: ProposalQuest) => void;
  onRemoveProposal: (index: number) => void;
  onClearAll: () => void;
}

export function AiProposalCards({
  proposals,
  burnoutWarning,
  mode,
  model,
  onUpdateProposal,
  onRemoveProposal,
  onClearAll,
}: AiProposalCardsProps) {
  const router = useRouter();
  const { acceptProposal, state } = useQuests();
  const [simplifyingIndex, setSimplifyingIndex] = useState<number | null>(null);

  if (proposals.length === 0) return null;

  const handleSimplify = async (index: number, proposal: ProposalQuest) => {
    setSimplifyingIndex(index);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (state.settings.customGeminiKey.trim()) {
        headers["x-gemini-api-key"] = state.settings.customGeminiKey.trim();
      }

      const response = await fetch("/api/quests/simplify", {
        method: "POST",
        headers,
        body: JSON.stringify({
          title: proposal.title,
          microSteps: proposal.microSteps.map((s) => s.title),
        }),
      });
      const data = await response.json();
      if (response.ok && data.quest) {
        onUpdateProposal(index, data.quest);
      }
    } finally {
      setSimplifyingIndex(null);
    }
  };

  const handleAccept = (index: number, proposal: ProposalQuest) => {
    acceptProposal(proposal);
    onRemoveProposal(index);
  };

  const handleAcceptAndFocus = (index: number, proposal: ProposalQuest) => {
    const created = acceptProposal(proposal);
    onRemoveProposal(index);
    router.push(`/focus?questId=${encodeURIComponent(created.id)}`);
  };

  return (
    <section
      aria-label="Предложенные AI-квесты"
      data-testid="ai-proposals"
      className="space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-300" />
          <h2 className="text-base font-semibold text-[#f3f4f8]">
            Предложения от {model}
          </h2>
          <span className="rounded-full border border-[#2e3448] bg-[#1a1e2a] px-2.5 py-0.5 text-[11px] text-[#98a1b8]">
            {mode === "gemini" ? "Живой Gemini API" : "Локальный демо-режим"}
          </span>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs text-[#98a1b8] hover:text-[#f3f4f8]"
        >
          Скрыть предложения
        </button>
      </div>

      {burnoutWarning && (
        <div
          data-testid="burnout-warning"
          className="flex items-start gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-sm text-amber-100"
        >
          <AlertTriangle className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{burnoutWarning}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {proposals.map((proposal, index) => {
          const isBusy = simplifyingIndex === index;
          return (
            <article
              key={`${proposal.title}-${index}`}
              data-testid="proposal-card"
              className="flex flex-col justify-between rounded-3xl border border-amber-400/30 bg-[#1a1e2a] p-5 shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="rounded-full bg-[#232838] px-2.5 py-1 text-xs font-medium text-amber-200">
                    {CATEGORY_LABELS[proposal.category]}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-amber-300">
                      +{proposal.xp} XP
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveProposal(index)}
                      aria-label="Убрать предложение"
                      className="text-[#98a1b8] hover:text-[#f3f4f8] p-1"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h3 className="text-base font-bold text-[#f3f4f8] mb-1">
                  {proposal.title}
                </h3>
                <p className="text-xs text-[#98a1b8] mb-3 leading-relaxed">
                  {proposal.description}
                </p>

                <ul className="space-y-1.5 mb-4">
                  {proposal.microSteps.map((step, stepIndex) => (
                    <li
                      key={`${step.title}-${stepIndex}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#12141c]/70 px-3 py-2 text-xs text-[#f3f4f8]"
                    >
                      <span>• {step.title}</span>
                      <span className="font-mono text-[11px] text-[#98a1b8] shrink-0">
                        {step.minutes}м
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#2e3448]/70">
                <button
                  type="button"
                  onClick={() => handleAccept(index, proposal)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 transition-colors"
                >
                  <Check className="h-3.5 w-3.5" />
                  Принять
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleSimplify(index, proposal)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#232838] border border-[#2e3448] px-3 py-2 text-xs font-medium text-[#f3f4f8] hover:border-amber-400/40 transition-colors disabled:opacity-50"
                >
                  {isBusy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5 text-amber-300" />
                  )}
                  Упростить ещё
                </button>
                <button
                  type="button"
                  onClick={() => handleAcceptAndFocus(index, proposal)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors ml-auto"
                >
                  <Timer className="h-3.5 w-3.5" />В фокус
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
