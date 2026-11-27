import { appendFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

export interface TraceEvent {
  event: string;
  incidentId?: string;
  data?: Record<string, unknown>;
}

export interface TraceWriter {
  write(event: TraceEvent): Promise<void>;
}

const SECRET_KEY = /(token|secret|password|authorization|api[_-]?key)/i;
const SECRET_PATTERNS = [
  /\bgh[pousr]_[A-Za-z0-9_]{20,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
  /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
  /\bsk-[A-Za-z0-9_-]{20,}\b/g
];

function redactString(value: string): string {
  return SECRET_PATTERNS.reduce(
    (result, pattern) => result.replace(pattern, "[REDACTED]"),
    value
  );
}

function redact(value: unknown, key = ""): unknown {
  if (SECRET_KEY.test(key)) {
    return "[REDACTED]";
  }

  if (typeof value === "string") {
    return redactString(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => redact(item));
  }

  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([childKey, childValue]) => [
        childKey,
        redact(childValue, childKey)
      ])
    );
  }

  return value;
}

export function createTraceWriter(filePath: string): TraceWriter {
  let queue: Promise<void> = Promise.resolve();

  return {
    write(event: TraceEvent): Promise<void> {
      const safeEvent = redact({
        timestamp: new Date().toISOString(),
        ...event
      }) as Record<string, unknown>;

      const line = `${JSON.stringify(safeEvent)}\n`;
      const operation = queue.then(async () => {
        await mkdir(dirname(filePath), { recursive: true });
        await appendFile(filePath, line, {
          encoding: "utf8",
          mode: 0o600
        });
      });

      queue = operation.catch(() => undefined);
      return operation;
    }
  };
}
