import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { KillSwitch } from "../src/safety/kill-switch.js";

describe("KillSwitch", () => {
  let directory = "";

  afterEach(() => {
    if (directory) rmSync(directory, { recursive: true, force: true });
  });

  it("activates durably and aborts registered work", () => {
    directory = mkdtempSync(join(tmpdir(), "buildsentry-kill-"));
    const killSwitch = new KillSwitch(join(directory, "STOP"));
    const controller = new AbortController();
    killSwitch.register(controller);

    expect(killSwitch.isActive()).toBe(false);
    killSwitch.activate("test");

    expect(killSwitch.isActive()).toBe(true);
    expect(controller.signal.aborted).toBe(true);
    expect(() => killSwitch.assertRunning()).toThrow(/stopped by the operator/);
  });
});
