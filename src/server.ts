import Fastify, { type FastifyInstance } from "fastify";
import type { StateStore } from "./state/store.js";
import type { KillSwitch } from "./safety/kill-switch.js";
import type { TraceWriter } from "./audit/trace-writer.js";

export type ServerDependencies = {
  store: StateStore;
  killSwitch: KillSwitch;
  trace: TraceWriter;
};

export function buildServer(dependencies: ServerDependencies): FastifyInstance {
  const app = Fastify({
    logger: {
      level: process.env.NODE_ENV === "production" ? "info" : "debug",
      redact: ["req.headers.authorization", "req.headers.x-api-key"]
    },
    bodyLimit: 16 * 1024
  });

  app.get("/health", async () => ({
    status: "ok",
    service: "buildsentry-sentinel",
    timestamp: new Date().toISOString()
  }));

  app.get("/api/status", async () => ({
    state: dependencies.killSwitch.isActive() ? "stopped" : "idle",
    killSwitchActive: dependencies.killSwitch.isActive(),
    activeIncidents: 0,
    note: "Incident orchestration is not connected yet."
  }));

  app.get("/api/incidents", async () => ({
    incidents: dependencies.store.listIncidents()
  }));

  app.post<{ Body: { reason?: string } }>("/api/kill-switch", async (request, reply) => {
    const reason = typeof request.body?.reason === "string"
      ? request.body.reason.slice(0, 200)
      : "operator_request";

    dependencies.killSwitch.activate(reason);
    dependencies.trace.write({
      incidentId: "system",
      eventType: "kill_switch_activated",
      details: { reason }
    });

    return reply.code(202).send({
      state: "stopped",
      killSwitchActive: true,
      reason
    });
  });

  return app;
}
