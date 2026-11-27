import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createTraceWriter } from "../src/trace.js";

let temporaryDirectory: string | undefined;

afterEach(async () => {
  if (temporaryDirectory) {
    await rm(temporaryDirectory, { recursive: true, force: true });
    temporaryDirectory = undefined;
  }
});

describe("createTraceWriter", () => {
  it("writes ordered JSONL events and redacts credentials", async () => {
    temporaryDirectory = await mkdtemp(join(tmpdir(), "buildsentry-trace-"));
    const filePath = join(temporaryDirectory, "nested", "audit.jsonl");
    const trace = createTraceWriter(filePath);

    await Promise.all([
      trace.write({
        event: "first",
        data: {
          GITHUB_TOKEN: "ghp_123456789012345678901234567890",
          message: "Authorization: Bearer abcdefghijklmnopqrstuvwxyz123456"
        }
      }),
      trace.write({
        event: "second",
        data: { status: "ok" }
      })
    ]);

    const content = await readFile(filePath, "utf8");
    const lines = content.trim().split("\n");
    const events = lines.map((line) => JSON.parse(line) as Record<string, unknown>);

    expect(events).toHaveLength(2);
    expect(events[0]?.event).toBe("first");
    expect(events[1]?.event).toBe("second");
    expect(content).not.toContain("ghp_123456789012345678901234567890");
    expect(content).not.toContain("abcdefghijklmnopqrstuvwxyz123456");
    expect(content).toContain("[REDACTED]");
  });
});
