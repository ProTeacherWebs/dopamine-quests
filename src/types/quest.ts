import { z } from "zod";

export type QuestCategory = "work" | "study" | "home" | "self";
export type EnergyLevel = "low" | "normal" | "hyperfocus";
export type EnergyCost = "low" | "medium" | "high";
export type MoodImpact = "energized" | "neutral" | "drained";
export type QuestStatus = "active" | "completed" | "archived";

export interface MicroStep {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: QuestCategory;
  xp: number;
  energyCost: EnergyCost;
  microSteps: MicroStep[];
  encouragement: string;
  status: QuestStatus;
  createdAt: string;
  completedAt?: string;
  moodImpact?: MoodImpact;
}

export interface FocusSession {
  id: string;
  questId?: string;
  questTitle: string;
  durationMinutes: number;
  completedAt: string;
  xpEarned: number;
}

export interface UserSettings {
  dailyQuestCap: number;
  reducedMotion: boolean;
  customGeminiKey: string;
  defaultSprintMinutes: number;
}

export interface DopamineState {
  version: 1;
  xp: number;
  activeDays: string[];
  quests: Quest[];
  sessions: FocusSession[];
  settings: UserSettings;
}

export const ProposalMicroStepSchema = z.object({
  title: z.string().min(1).max(160),
  minutes: z.number().int().min(1).max(45),
});

export const ProposalQuestSchema = z.object({
  title: z.string().min(1).max(140),
  description: z.string().min(1).max(280),
  category: z.enum(["work", "study", "home", "self"]),
  xp: z.number().int().min(15).max(120),
  energyCost: z.enum(["low", "medium", "high"]),
  microSteps: z.array(ProposalMicroStepSchema).min(1).max(5),
  encouragement: z.string().min(1).max(200),
});

export type ProposalQuest = z.infer<typeof ProposalQuestSchema>;

export const ParsedQuestsResponseSchema = z.object({
  burnoutWarning: z.string().nullable().optional(),
  quests: z.array(ProposalQuestSchema).min(1).max(3),
});

export const SimplifiedQuestResponseSchema = z.object({
  quest: ProposalQuestSchema,
});

export const UnstickResponseSchema = z.object({
  empathy: z.string().min(1).max(240),
  tinyAction: z.string().min(1).max(200),
  durationSeconds: z.number().int().min(20).max(180),
});

export type UnstickResult = z.infer<typeof UnstickResponseSchema>;

export const MicroStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  minutes: z.number().int().min(1).max(120),
  done: z.boolean(),
});

export const QuestSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  category: z.enum(["work", "study", "home", "self"]),
  xp: z.number().int().min(5).max(500),
  energyCost: z.enum(["low", "medium", "high"]),
  microSteps: z.array(MicroStepSchema),
  encouragement: z.string(),
  status: z.enum(["active", "completed", "archived"]),
  createdAt: z.string(),
  completedAt: z.string().optional(),
  moodImpact: z.enum(["energized", "neutral", "drained"]).optional(),
});

export const FocusSessionSchema = z.object({
  id: z.string().min(1),
  questId: z.string().optional(),
  questTitle: z.string().min(1),
  durationMinutes: z.number().int().min(1).max(180),
  completedAt: z.string(),
  xpEarned: z.number().int().min(0).max(500),
});

export const UserSettingsSchema = z.object({
  dailyQuestCap: z.number().int().min(2).max(10),
  reducedMotion: z.boolean(),
  customGeminiKey: z.string(),
  defaultSprintMinutes: z.number().int().min(1).max(60),
});

export const DopamineStateSchema = z.object({
  version: z.literal(1),
  xp: z.number().int().min(0),
  activeDays: z.array(z.string()),
  quests: z.array(QuestSchema),
  sessions: z.array(FocusSessionSchema),
  settings: UserSettingsSchema,
});
