import { describe, expect, it } from "vitest";
import { openDatabase } from "../src/db.js";

describe("openDatabase", () => {
  it("creates the incident and audit tables", () => {
    const database = openDatabase(":memory:");

    try {
      const rows = database
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
        .all() as Array<{ name: string }>;
      const names = rows.map((row) => row.name);

      expect(names).toContain("incidents");
      expect(names).toContain("processed_runs");
      expect(names).toContain("audit_events");
    } finally {
      database.close();
    }
  });

  it("enforces the two-attempt incident limit in SQLite", () => {
    const database = openDatabase(":memory:");

    try {
      expect(() =>
        database
          .prepare(
            `INSERT INTO incidents
              (id, workflow_run_id, status, started_at, deadline_at, attempts, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            "incident-1",
            "run-1",
            "investigating",
            new Date().toISOString(),
            new Date().toISOString(),
            3,
            new Date().toISOString(),
            new Date().toISOString()
          )
      ).toThrow();
    } finally {
      database.close();
    }
  });
});
