import Fastify from "fastify";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import type { AppConfig } from "./config.js";
import { createGitHubClient, verifyRepositoryAccess } from "./github/client.js";
import { isKillSwitchActive } from "./policy.js";
import type { TraceWriter } from "./trace.js";

export interface ServerDependencies {
  config: AppConfig;
  database: DatabaseSync;
  trace: TraceWriter;
}

export function createServer({ config, database, trace }: ServerDependencies) {
  const app = Fastify({ logger: true });

  app.get("/health", async () => {
    database.prepare("SELECT 1").get();

    return {
      ok: true,
      service: "buildsentry-sentinel",
      timestamp: new Date().toISOString(),
      database: "ready"
    };
  });

  app.get("/api/status", async () => {
    const row = database
      .prepare(
        "SELECT COUNT(*) AS count FROM incidents WHERE status IN ('detected', 'investigating', 'repairing', 'verifying')"
      )
      .get() as { count: number };

    return {
      ok: true,
      killSwitchActive: isKillSwitchActive(config.killSwitchFile),
      githubConfigured: Boolean(config.githubToken),
      modelProvider: config.modelProvider,
      paidModelEnabled: config.allowPaidModel,
      activeIncidents: row.count,
      limits: {
        incidentMinutes: config.maxIncidentMinutes,
        concurrentIncidents: config.maxConcurrentIncidents,
        repairAttempts: config.maxRepairAttempts,
        changedFiles: config.maxChangedFiles,
        verificationMinutes: config.maxVerificationMinutes,
        modelSpendUsd: config.maxModelCostUsd
      }
    };
  });

  app.get("/api/github/check", async (request, reply) => {
    if (!config.githubToken) {
      return reply.code(503).send({
        ok: false,
        reason: "GITHUB_TOKEN_NOT_CONFIGURED"
      });
    }

    try {
      const client = createGitHubClient(config.githubToken);
      const repository = await verifyRepositoryAccess(
        client,
        config.githubOwner,
        config.githubRepo
      );

      return {
        ok: true,
        repository
      };
    } catch (error) {
      let upstreamStatus: number | undefined;
      if (typeof error === "object" && error !== null && "status" in error) {
        const candidate = (error as { status?: unknown }).status;
        if (typeof candidate === "number") {
          upstreamStatus = candidate;
        }
      }

      request.log.warn(
        { upstreamStatus },
        "GitHub repository connectivity check failed"
      );

      return reply.code(502).send({
        ok: false,
        reason: "GITHUB_CHECK_FAILED",
        upstreamStatus
      });
    }
  });

  app.post("/api/kill-switch", async () => {
    await mkdir(dirname(config.killSwitchFile), { recursive: true });
    await writeFile(
      config.killSwitchFile,
      `activatedAt=${new Date().toISOString()}\n`,
      { encoding: "utf8", mode: 0o600 }
    );
    await trace.write({
      event: "kill_switch_activated",
      data: { source: "local_http_api" }
    });

    return {
      ok: true,
      active: true
    };
  });

  return app;
}
