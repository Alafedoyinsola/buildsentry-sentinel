import { describe, expect, it } from "vitest";
import { validateFileChanges } from "../src/policy.js";

describe("validateFileChanges", () => {
  it("accepts source and test files inside the allowlist", () => {
    expect(() =>
      validateFileChanges([
        { path: "src/logic/math.ts", content: "export const value = 1;" },
        { path: "tests/math.test.ts", content: "expect(true).toBe(true);" }
      ])
    ).not.toThrow();
  });

  it.each([
    "../.env",
    "src/../../.env",
    ".github/workflows/ci.yml",
    "package.json",
    "src\\logic\\math.ts",
    "/tmp/escape.ts"
  ])("rejects unsafe path %s", (path) => {
    expect(() =>
      validateFileChanges([{ path, content: "not allowed" }])
    ).toThrow();
  });

  it("rejects more than five changed files", () => {
    const changes = Array.from({ length: 6 }, (_, index) => ({
      path: `src/file-${index}.ts`,
      content: "export {};"
    }));

    expect(() => validateFileChanges(changes)).toThrow(/5-file limit/);
  });

  it("rejects executable and symlink modes", () => {
    expect(() =>
      validateFileChanges([
        { path: "src/file.ts", content: "export {};", mode: "100755" }
      ])
    ).toThrow(/regular non-executable/);
    expect(() =>
      validateFileChanges([
        { path: "src/file.ts", content: "target", mode: "120000" }
      ])
    ).toThrow(/regular non-executable/);
  });

  it("rejects oversized patches", () => {
    expect(() =>
      validateFileChanges([
        { path: "src/large.ts", content: "x".repeat(65 * 1024) }
      ])
    ).toThrow(/64 KiB/);
  });
});
