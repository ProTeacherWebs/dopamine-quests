"use client";

import { useMemo, useState } from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import { AiProposalCards } from "@/components/AiProposalCards";
import { QuestCard } from "@/components/QuestCard";
import { VoiceDumpBox } from "@/components/VoiceDumpBox";
import { useQuests } from "@/context/QuestContext";
import type { ProposalQuest, QuestCategory } from "@/types/quest";

const FILTER_TABS: Array<{ id: "all" | QuestCategory; label: string }> = [
  { id: "all", label: "Все" },
  { id: "work", label: "Работа" },
  { id: "study", label: "Учёба" },
  { id: "home", label: "Быт" },
  { id: "self", label: "Забота о себе" },
];

export default function QuestsHomePage() {
  const { state } = useQuests();
  const [categoryFilter, setCategoryFilter] = useState<"all" | QuestCategory>(
    "all"
  );
  const [aiResult, setAiResult] = useState<{
    quests: ProposalQuest[];
    burnoutWarning: string | null;
    mode: "gemini" | "demo";
    model: string;
  } | null>(null);

  const activeQuests = useMemo(
    () => state.quests.filter((q) => q.status === "active"),
    [state.quests]
  );

  const filteredQuests = useMemo(() => {
    if (categoryFilter === "all") return activeQuests;
    return activeQuests.filter((q) => q.category === categoryFilter);
  }, [activeQuests, categoryFilter]);

  const dailyCap = state.settings.dailyQuestCap;
  const loadRatio = Math.min(100, Math.round((activeQuests.length / dailyCap) * 100));
  const isOverCap = activeQuests.length > dailyCap;

  return (
    <div className="space-y-6">
      <VoiceDumpBox
        activeCount={activeQuests.length}
        onProposalsReceived={(res) => setAiResult(res)}
      />

      {aiResult && (
        <AiProposalCards
          proposals={aiResult.quests}
          burnoutWarning={aiResult.burnoutWarning}
          mode={aiResult.mode}
          model={aiResult.model}
          onUpdateProposal={(idx, next) =>
            setAiResult((prev) =>
              prev
                ? {
                    ...prev,
                    quests: prev.quests.map((q, i) => (i === idx ? next : q)),
                  }
                : null
            )
          }
          onRemoveProposal={(idx) =>
            setAiResult((prev) =>
              prev
                ? {
                    ...prev,
                    quests: prev.quests.filter((_, i) => i !== idx),
                  }
                : null
            )
          }
          onClearAll={() => setAiResult(null)}
        />
      )}

      <section className="rounded-3xl border border-[#2e3448] bg-[#1a1e2a]/75 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className={`h-4 w-4 ${
                isOverCap ? "text-amber-300" : "text-emerald-300"
              }`}
            />
            <span className="text-sm font-semibold text-[#f3f4f8]">
              Анти-выгорание: активных квестов{" "}
              <span className="font-mono text-amber-300">
                {activeQuests.length} из {dailyCap}
              </span>
            </span>
          </div>
          <span className="text-xs text-[#98a1b8]">
            {isOverCap
              ? "Чуть больше нормы — не пытайся успеть всё сразу"
              : "Комфортная нагрузка на сегодня"}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-[#12141c] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isOverCap
                ? "bg-gradient-to-r from-amber-400 to-rose-400"
                : "bg-gradient-to-r from-emerald-400 to-amber-400"
            }`}
            style={{ width: `${loadRatio}%` }}
          />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[#f3f4f8]">Активные квесты</h2>
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  categoryFilter === tab.id
                    ? "bg-amber-500/20 text-amber-200 border border-amber-400/35"
                    : "bg-[#1a1e2a] text-[#98a1b8] border border-[#2e3448] hover:text-[#f3f4f8]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredQuests.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#2e3448] bg-[#1a1e2a]/50 p-8 text-center">
            <Sparkles className="h-7 w-7 text-amber-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#f3f4f8] mb-1">
              Здесь пока пусто и спокойно
            </p>
            <p className="text-xs text-[#98a1b8]">
              Надиктуй или напиши одну мысль выше — сделаем маленький шаг на 2
              минуты.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredQuests.map((quest) => (
              <QuestCard key={quest.id} quest={quest} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
