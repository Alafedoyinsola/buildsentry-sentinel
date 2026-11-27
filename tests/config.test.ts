import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  it("uses safe development defaults", () => {
    const config = loadConfig({});

    expect(config.port).toBe(3000);
    expect(config.modelProvider).toBe("mock");
    expect(config.allowPaidModel).toBe(false);
    expect(config.maxIncidentMinutes).toBe(15);
    expect(config.maxConcurrentIncidents).toBe(1);
    expect(config.maxRepairAttempts).toBe(2);
    expect(config.maxChangedFiles).toBe(5);
    expect(config.maxVerificationMinutes).toBe(10);
    expect(config.githubToken).toBeUndefined();
  });

  it("rejects resource limits above the approved ceiling", () => {
    expect(() =>
      loadConfig({ MAX_CONCURRENT_INCIDENTS: "2" })
    ).toThrow();
    expect(() =>
      loadConfig({ MAX_CHANGED_FILES: "6" })
    ).toThrow();
    expect(() =>
      loadConfig({ MAX_REPAIR_ATTEMPTS: "3" })
    ).toThrow();
  });

  it("keeps paid model calls disabled", () => {
    expect(() =>
      loadConfig({ ALLOW_PAID_MODEL: "true" })
    ).toThrow(/Paid model execution is disabled/);
  });
});
