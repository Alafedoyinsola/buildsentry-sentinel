import { z } from "zod";

const rawEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  GITHUB_OWNER: z.string().trim().min(1).default("Alafedoyinsola"),
  GITHUB_REPO: z.string().trim().min(1).default("buildsentry-sentinel-lab"),
  GITHUB_BASE_BRANCH: z.string().trim().min(1).default("main"),
  GITHUB_POLL_INTERVAL_MS: z.coerce.number().int().min(10_000).max(120_000).default(30_000),
  MODEL_PROVIDER: z.enum(["mock"]).default("mock"),
  MODEL_NAME: z.string().trim().default("deterministic-mock"),
  MAX_MODEL_COST_USD: z.coerce.number().min(0).max(0.25).default(0.25),
  MAX_INCIDENT_MINUTES: z.coerce.number().int().min(1).max(15).default(15),
  MAX_CONCURRENT_INCIDENTS: z.coerce.number().int().min(1).max(1).default(1),
  MAX_REPAIR_ATTEMPTS: z.coerce.number().int().min(1).max(2).default(2),
  MAX_CHANGED_FILES: z.coerce.number().int().min(1).max(5).default(5),
  MAX_VERIFICATION_MINUTES: z.coerce.number().int().min(1).max(10).default(10),
  DATABASE_PATH: z.string().trim().min(1).default(".buildsentry/state.sqlite"),
  TRACES_DIR: z.string().trim().min(1).default("traces"),
  KILL_SWITCH_FILE: z.string().trim().min(1).default(".buildsentry/STOP")
});

export interface AppConfig {
  nodeEnv: "development" | "test" | "production";
  port: number;
  githubToken: string | undefined;
  githubOwner: string;
  githubRepo: string;
  githubBaseBranch: string;
  githubPollIntervalMs: number;
  modelProvider: "mock";
  modelName: string;
  modelApiKey: string | undefined;
  allowPaidModel: false;
  maxModelCostUsd: number;
  maxIncidentMinutes: number;
  maxConcurrentIncidents: number;
  maxRepairAttempts: number;
  maxChangedFiles: number;
  maxVerificationMinutes: number;
  databasePath: string;
  tracesDir: string;
  killSwitchFile: string;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = rawEnvSchema.parse(env);
  const allowPaidModel = env.ALLOW_PAID_MODEL?.trim().toLowerCase() === "true";

  if (allowPaidModel) {
    throw new Error(
      "Paid model execution is disabled until a provider adapter and hard cost accounting are implemented."
    );
  }

  return {
    nodeEnv: parsed.NODE_ENV,
    port: parsed.PORT,
    githubToken: env.GITHUB_TOKEN?.trim() || undefined,
    githubOwner: parsed.GITHUB_OWNER,
    githubRepo: parsed.GITHUB_REPO,
    githubBaseBranch: parsed.GITHUB_BASE_BRANCH,
    githubPollIntervalMs: parsed.GITHUB_POLL_INTERVAL_MS,
    modelProvider: parsed.MODEL_PROVIDER,
    modelName: parsed.MODEL_NAME || "deterministic-mock",
    modelApiKey: env.MODEL_API_KEY?.trim() || undefined,
    allowPaidModel: false,
    maxModelCostUsd: parsed.MAX_MODEL_COST_USD,
    maxIncidentMinutes: parsed.MAX_INCIDENT_MINUTES,
    maxConcurrentIncidents: parsed.MAX_CONCURRENT_INCIDENTS,
    maxRepairAttempts: parsed.MAX_REPAIR_ATTEMPTS,
    maxChangedFiles: parsed.MAX_CHANGED_FILES,
    maxVerificationMinutes: parsed.MAX_VERIFICATION_MINUTES,
    databasePath: parsed.DATABASE_PATH,
    tracesDir: parsed.TRACES_DIR,
    killSwitchFile: parsed.KILL_SWITCH_FILE
  };
}
