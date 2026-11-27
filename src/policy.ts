import { existsSync } from "node:fs";

export interface ProposedFileChange {
  path: string;
  content: string;
  mode?: string;
}

const ALLOWED_REPAIR_PATH = /^(src|tests)\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*\.ts$/;
const MAX_FILE_BYTES = 64 * 1024;
const MAX_TOTAL_PATCH_BYTES = 128 * 1024;

export function validateFileChanges(
  changes: readonly ProposedFileChange[],
  maxChangedFiles = 5
): void {
  if (changes.length === 0) {
    throw new Error("A repair proposal must contain at least one file.");
  }

  if (changes.length > maxChangedFiles) {
    throw new Error(`Repair exceeds the ${maxChangedFiles}-file limit.`);
  }

  const seen = new Set<string>();
  let totalBytes = 0;

  for (const change of changes) {
    const filePath = change.path;

    if (
      filePath.length === 0 ||
      filePath.startsWith("/") ||
      filePath.includes("\\") ||
      filePath.includes("\0") ||
      filePath.split("/").some((part) => part === "" || part === "." || part === "..")
    ) {
      throw new Error("Repair path is not a safe repository-relative path.");
    }

    if (!ALLOWED_REPAIR_PATH.test(filePath)) {
      throw new Error(`Repair path is outside the source/test allowlist: ${filePath}`);
    }

    if (seen.has(filePath)) {
      throw new Error(`Repair contains a duplicate path: ${filePath}`);
    }
    seen.add(filePath);

    if (change.mode !== undefined && change.mode !== "100644") {
      throw new Error("Only regular non-executable files may be changed.");
    }

    const fileBytes = Buffer.byteLength(change.content, "utf8");
    if (fileBytes > MAX_FILE_BYTES) {
      throw new Error("A proposed file exceeds the 64 KiB limit.");
    }

    totalBytes += fileBytes;
  }

  if (totalBytes > MAX_TOTAL_PATCH_BYTES) {
    throw new Error("The proposed repair exceeds the 128 KiB total patch limit.");
  }
}

export function isKillSwitchActive(killSwitchFile: string): boolean {
  return existsSync(killSwitchFile);
}
