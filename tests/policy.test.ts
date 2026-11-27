import { describe, expect, it } from "vitest";
import { validateRepairPaths } from "../src/policy/repair-policy.js";

describe("validateRepairPaths", () => {
  const policy = { maxChangedFiles: 5 };

  it("allows only repairable logic and test files", () => {
    const result = validateRepairPaths(
      ["src/logic/math.ts", "tests/math.test.ts"],
      [],
      policy
    );

    expect(result.allowed).toBe(true);
  });

  it("rejects protected application, workflow, dependency and environment files", () => {
    for (const path of [
      ".github/workflows/ci.yml",
      "package.json",
      "package-lock.json",
      ".env",
      "src/config.ts",
      "src/safety/kill-switch.ts",
      "src/state/store.ts"
    ]) {
      expect(validateRepairPaths([path], [], policy).allowed).toBe(false);
    }
  });

  it("rejects traversal and absolute paths", () => {
    expect(validateRepairPaths(["src/logic/../../.env"], [], policy).allowed).toBe(false);
    expect(validateRepairPaths(["/tmp/attack.ts"], [], policy).allowed).toBe(false);
  });

  it("counts files across retries instead of resetting the limit", () => {
    const result = validateRepairPaths(
      ["src/logic/f.ts"],
      [
        "src/logic/a.ts",
        "src/logic/b.ts",
        "src/logic/c.ts",
        "src/logic/d.ts",
        "src/logic/e.ts"
      ],
      policy
    );

    expect(result.allowed).toBe(false);
  });

  it("rejects non-canonical paths", () => {
    expect(
      validateRepairPaths(["src/logic/nested/../math.ts"], [], policy).allowed
    ).toBe(false);
  });
});
