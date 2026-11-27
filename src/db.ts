import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function openDatabase(databasePath: string): DatabaseSync {
  const resolvedPath = databasePath === ":memory:" ? databasePath : resolve(databasePath);

  if (resolvedPath !== ":memory:") {
    mkdirSync(dirname(resolvedPath), { recursive: true });
  }

  const database = new DatabaseSync(resolvedPath);
  database.exec("PRAGMA foreign_keys = ON;");
  database.exec("PRAGMA busy_timeout = 5000;");

  if (resolvedPath !== ":memory:") {
    database.exec("PRAGMA journal_mode = WAL;");
  }

  database.exec(`
    CREATE TABLE IF NOT EXISTS incidents (
      id TEXT PRIMARY KEY,
      workflow_run_id TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL CHECK (
        status IN (
          'detected',
          'investigating',
          'repairing',
          'verifying',
          'pull_request_opened',
          'stopped_unresolved',
          'stopped_by_operator',
          'stopped_by_limit'
        )
      ),
      started_at TEXT NOT NULL,
      deadline_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 2),
      changed_files INTEGER NOT NULL DEFAULT 0 CHECK (changed_files BETWEEN 0 AND 5),
      stop_reason TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS processed_runs (
      workflow_run_id TEXT PRIMARY KEY,
      processed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      incident_id TEXT,
      event_type TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (incident_id) REFERENCES incidents(id)
    );

    CREATE INDEX IF NOT EXISTS idx_incidents_status
      ON incidents(status);

    CREATE INDEX IF NOT EXISTS idx_audit_events_incident
      ON audit_events(incident_id, id);
  `);

  return database;
}
