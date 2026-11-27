import Database from "better-sqlite3";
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
  private readonly db: Database.Database;

  constructor(databasePath: string) {
    mkdirSync(dirname(databasePath), { recursive: true });
    this.db = new Database(databasePath);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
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
      VALUES
        (@id, @workflowRunId, @repository, @status, @summary, @createdAt, @updatedAt)
    `).run({
      id: input.id,
      workflowRunId: input.workflowRunId,
      repository: input.repository,
      status: input.status ?? "detected",
      summary: input.summary ?? null,
      createdAt: now,
      updatedAt: now
    });

    return this.getIncident(input.id)!;
  }

  getIncident(id: string): IncidentRecord | undefined {
    const row = this.db.prepare(
      "SELECT * FROM incidents WHERE id = ?"
    ).get(id) as Record<string, unknown> | undefined;

    return row ? mapIncident(row) : undefined;
  }

  listIncidents(limit = 50): IncidentRecord[] {
    const rows = this.db.prepare(
      "SELECT * FROM incidents ORDER BY created_at DESC LIMIT ?"
    ).all(limit) as Record<string, unknown>[];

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
      SET status = @status, summary = @summary, updated_at = @updatedAt
      WHERE id = @id
    `).run({
      id,
      status: update.status ?? current.status,
      summary: update.summary === undefined ? current.summary : update.summary,
      updatedAt: new Date().toISOString()
    });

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
      VALUES (@id, @incidentId, @eventType, @occurredAt, @payloadJson)
    `).run({
      id: input.id,
      incidentId: input.incidentId ?? null,
      eventType: input.eventType,
      occurredAt: new Date().toISOString(),
      payloadJson: JSON.stringify(input.payload)
    });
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
