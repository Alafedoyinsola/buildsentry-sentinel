import path from "node:path";

export type RepairPolicy = {
  maxChangedFiles: number;
};

export type PolicyResult =
  | { allowed: true; normalizedPaths: string[] }
  | { allowed: false; reason: string };

const ALLOWED_ROOTS = ["src/logic/", "tests/"];

export function validateRepairPaths(
  proposedPaths: string[],
  alreadyChangedPaths: string[],
  policy: RepairPolicy
): PolicyResult {
  if (proposedPaths.length === 0) {
    return { allowed: false, reason: "A repair must identify at least one file." };
  }

  const normalized = proposedPaths.map((candidate) => candidate.replaceAll("\\", "/"));

  for (const candidate of normalized) {
    if (
      candidate.startsWith("/") ||
      candidate.includes("\0") ||
      candidate.split("/").some((segment) => segment === ".." || segment === ".")
    ) {
      return { allowed: false, reason: `Unsafe path rejected: ${candidate}` };
    }

    const clean = path.posix.normalize(candidate);
    const allowedRoot = ALLOWED_ROOTS.some((root) => clean.startsWith(root));
    if (!allowedRoot || !clean.endsWith(".ts")) {
      return {
        allowed: false,
        reason: `Path is outside the autonomous repair allowlist: ${candidate}`
      };
    }

    if (clean !== candidate) {
      return { allowed: false, reason: `Non-canonical path rejected: ${candidate}` };
    }
  }

  const combined = new Set([
    ...alreadyChangedPaths.map((item) => item.replaceAll("\\", "/")),
    ...normalized
  ]);

  if (combined.size > policy.maxChangedFiles) {
    return {
      allowed: false,
      reason: `Repair would affect ${combined.size} files; limit is ${policy.maxChangedFiles}.`
    };
  }

  return { allowed: true, normalizedPaths: [...new Set(normalized)] };
}
