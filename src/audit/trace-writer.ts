import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

export type TraceEvent = {
  incidentId: string;
  eventType: string;
  timestamp?: string;
  details: Record<string, unknown>;
};

const SECRET_PATTERNS = [
  /(gh[pousr]_[A-Za-z0-9_]{20,})/g,
  /(github_pat_[A-Za-z0-9_]{20,})/g,
  /(sk-[A-Za-z0-9_-]{20,})/g,
  /(Bearer\s+)[A-Za-z0-9._-]+/gi,
  /(api[_-]?key\s*[:=]\s*)[^\s,;]+/gi
];

export function redactSecrets(value: string): string {
  return SECRET_PATTERNS.reduce(
    (result, pattern) => result.replace(pattern, (_match, prefix: string) =>
      prefix.toLowerCase().includes("bearer") || prefix.toLowerCase().includes("key")
        ? `${prefix}[REDACTED]`
        : "[REDACTED]"
    ),
    value
  );
}

export class TraceWriter {
  constructor(private readonly directory: string) {
    mkdirSync(directory, { recursive: true });
  }

  write(event: TraceEvent): void {
    const safeEvent = {
      ...event,
      timestamp: event.timestamp ?? new Date().toISOString(),
      details: JSON.parse(redactSecrets(JSON.stringify(event.details))) as Record<string, unknown>
    };
    const filePath = join(this.directory, `${safeEvent.incidentId}.jsonl`);
    appendFileSync(filePath, `${JSON.stringify(safeEvent)}\n`, {
      encoding: "utf8",
      mode: 0o600
    });
  }
}
