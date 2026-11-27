import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export type IncidentStatus =
  | "detected"
  | "investigating"
  | "repairing"
  | "verifying"
  | "pull_request_opened"
  | "stopped_unresolved"
  | "stopped_by_operator"
  | "stopped_by_limit";

export type IncidentRecord = {
  id: string;
  workflowRunId: string;
  repository: string;
  status: IncidentStatus;
  summary: string | null;
  createdAt: string;
  updatedAt: string;
};

export class StateStore {
  private readonly db: DatabaseSync;

  constructor(databasePath: string) {
    mkdirSync(dirname(databasePath), { recursive: true });
    this.db = new DatabaseSync(databasePath);
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS incidents (
        id TEXT PRIMARY KEY,
        workflow_run_id TEXT NOT NULL UNIQUE,
        repository TEXT NOT NULL,
        status TEXT NOT NULL,
        summary TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS audit_events (
        id TEXT PRIMARY KEY,
        incident_id TEXT,
        event_type TEXT NOT NULL,
        occurred_at TEXT NOT NULL,
        payload_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_audit_events_incident
        ON audit_events(incident_id, occurred_at);
    `);
  }

  createIncident(input: {
    id: string;
    workflowRunId: string;
    repository: string;
    status?: IncidentStatus;
    summary?: string | null;
  }): IncidentRecord {
    const now = new Date().toISOString();
    this.db.prepare(`
      INSERT INTO incidents
        (id, workflow_run_id, repository, status, summary, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.id,
      input.workflowRunId,
      input.repository,
      input.status ?? "detected",
      input.summary ?? null,
      now,
      now
    );

    const incident = this.getIncident(input.id);
    if (!incident) throw new Error("Incident insert did not persist.");
    return incident;
  }

  getIncident(id: string): IncidentRecord | undefined {
    const row = this.db.prepare(
      "SELECT * FROM incidents WHERE id = ?"
    ).get(id) as Record<string, unknown> | undefined;

    return row ? mapIncident(row) : undefined;
  }

  listIncidents(limit = 50): IncidentRecord[] {
    const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
    const rows = this.db.prepare(
      "SELECT * FROM incidents ORDER BY created_at DESC LIMIT ?"
    ).all(safeLimit) as Record<string, unknown>[];

    return rows.map(mapIncident);
  }

  updateIncident(
    id: string,
    update: { status?: IncidentStatus; summary?: string | null }
  ): IncidentRecord | undefined {
    const current = this.getIncident(id);
    if (!current) return undefined;

    this.db.prepare(`
      UPDATE incidents
      SET status = ?, summary = ?, updated_at = ?
      WHERE id = ?
    `).run(
      update.status ?? current.status,
      update.summary === undefined ? current.summary : update.summary,
      new Date().toISOString(),
      id
    );

    return this.getIncident(id);
  }

  appendAuditEvent(input: {
    id: string;
    incidentId?: string | null;
    eventType: string;
    payload: unknown;
  }): void {
    this.db.prepare(`
      INSERT INTO audit_events (id, incident_id, event_type, occurred_at, payload_json)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      input.id,
      input.incidentId ?? null,
      input.eventType,
      new Date().toISOString(),
      JSON.stringify(input.payload)
    );
  }

  close(): void {
    this.db.close();
  }
}

function mapIncident(row: Record<string, unknown>): IncidentRecord {
  return {
    id: String(row.id),
    workflowRunId: String(row.workflow_run_id),
    repository: String(row.repository),
    status: row.status as IncidentStatus,
    summary: row.summary === null ? null : String(row.summary),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  };
}
