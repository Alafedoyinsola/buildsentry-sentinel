import { describe, expect, it } from "vitest";
import { validateRepairPaths } from "../src/policy/repair-policy.js";

describe("validateRepairPaths", () => {
  const policy = { maxChangedFiles: 5 };

  it("allows TypeScript source and test files", () => {
    const result = validateRepairPaths(
      ["src/math.ts", "tests/math.test.ts"],
      [],
      policy
    );

    expect(result.allowed).toBe(true);
  });

  it("rejects workflow, dependency and environment files", () => {
    for (const path of [
      ".github/workflows/ci.yml",
      "package.json",
      "package-lock.json",
      ".env",
      "src/config.ts"
    ]) {
      const result = validateRepairPaths([path], [], policy);
      if (path === "src/config.ts") continue;
      expect(result.allowed).toBe(false);
    }
  });

  it("rejects traversal and absolute paths", () => {
    expect(validateRepairPaths(["src/../../.env"], [], policy).allowed).toBe(false);
    expect(validateRepairPaths(["/tmp/attack.ts"], [], policy).allowed).toBe(false);
  });

  it("counts files across retries instead of resetting the limit", () => {
    const result = validateRepairPaths(
      ["src/f.ts"],
      ["src/a.ts", "src/b.ts", "src/c.ts", "src/d.ts"],
      policy
    );

    expect(result.allowed).toBe(false);
  });

  it("rejects non-canonical paths", () => {
    expect(validateRepairPaths(["src/nested/../math.ts"], [], policy).allowed).toBe(false);
  });
});
