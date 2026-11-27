import "dotenv/config";
import { z } from "zod";

const booleanFromEnv = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const environmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  GITHUB_TOKEN: z.string().optional().default(""),
  GITHUB_OWNER: z.string().min(1).default("Alafedoyinsola"),
  GITHUB_REPO: z.string().min(1).default("buildsentry-sentinel-lab"),
  GITHUB_BASE_BRANCH: z.string().min(1).default("main"),
  GITHUB_POLL_INTERVAL_MS: z.coerce.number().int().min(5_000).default(30_000),
  MODEL_PROVIDER: z.enum(["mock", "openai"]).default("mock"),
  MODEL_NAME: z.string().optional().default(""),
  MODEL_API_KEY: z.string().optional().default(""),
  ALLOW_PAID_MODEL: booleanFromEnv,
  MAX_MODEL_COST_USD: z.coerce.number().min(0).default(0.25),
  MAX_INCIDENT_MINUTES: z.coerce.number().int().min(1).max(60).default(15),
  MAX_CONCURRENT_INCIDENTS: z.coerce.number().int().refine((value) => value === 1).default(1),
  MAX_REPAIR_ATTEMPTS: z.coerce.number().int().refine((value) => value === 2).default(2),
  MAX_CHANGED_FILES: z.coerce.number().int().min(1).max(5).default(5),
  MAX_VERIFICATION_MINUTES: z.coerce.number().int().min(1).max(10).default(10),
  DATABASE_PATH: z.string().min(1).default(".buildsentry/state.sqlite"),
  TRACES_DIR: z.string().min(1).default("traces"),
  KILL_SWITCH_FILE: z.string().min(1).default(".buildsentry/STOP")
}).superRefine((value, context) => {
  if (value.MODEL_PROVIDER === "openai" && !value.MODEL_API_KEY) {
    context.addIssue({
      code: "custom",
      path: ["MODEL_API_KEY"],
      message: "MODEL_API_KEY is required when MODEL_PROVIDER=openai."
    });
  }

  if (value.MODEL_PROVIDER === "openai" && !value.ALLOW_PAID_MODEL) {
    context.addIssue({
      code: "custom",
      path: ["ALLOW_PAID_MODEL"],
      message: "Paid model use is disabled. Set ALLOW_PAID_MODEL=true only after approving the configured hard spend limit."
    });
  }
});

const parsed = environmentSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid BuildSentry configuration:\n${details}`);
}

export const config = parsed.data;
export type AppConfig = typeof config;
