import { mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";

export class KillSwitch {
  private readonly controllers = new Set<AbortController>();

  constructor(private readonly markerPath: string) {}

  isActive(): boolean {
    return existsSync(this.markerPath);
  }

  register(controller: AbortController): () => void {
    if (this.isActive()) {
      controller.abort(new Error("BuildSentry kill switch is active."));
    } else {
      this.controllers.add(controller);
    }

    return () => this.controllers.delete(controller);
  }

  assertRunning(): void {
    if (this.isActive()) {
      throw new Error("BuildSentry is stopped by the operator kill switch.");
    }
  }

  activate(reason = "operator_request"): void {
    mkdirSync(dirname(this.markerPath), { recursive: true });
    writeFileSync(
      this.markerPath,
      JSON.stringify({ activatedAt: new Date().toISOString(), reason }, null, 2),
      { encoding: "utf8", mode: 0o600 }
    );

    for (const controller of this.controllers) {
      controller.abort(new Error("BuildSentry kill switch activated."));
    }
    this.controllers.clear();
  }

  resetForOperator(): void {
    rmSync(this.markerPath, { force: true });
  }
}
