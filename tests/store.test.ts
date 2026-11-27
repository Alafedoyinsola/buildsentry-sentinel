import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { StateStore } from "../src/state/store.js";

describe("StateStore", () => {
  let directory = "";
  let store: StateStore | undefined;

  afterEach(() => {
    store?.close();
    store = undefined;
    if (directory) rmSync(directory, { recursive: true, force: true });
  });

  it("persists incidents and state transitions", () => {
    directory = mkdtempSync(join(tmpdir(), "buildsentry-store-"));
    store = new StateStore(join(directory, "state.sqlite"));

    const incident = store.createIncident({
      id: "incident-1",
      workflowRunId: "12345",
      repository: "owner/repo"
    });

    expect(incident.status).toBe("detected");
    expect(store.updateIncident("incident-1", {
      status: "investigating",
      summary: "TypeScript test failed"
    })?.status).toBe("investigating");
    expect(store.listIncidents()).toHaveLength(1);
  });
});
