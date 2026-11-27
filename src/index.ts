import "dotenv/config";
import { join } from "node:path";
import { loadConfig } from "./config.js";
import { openDatabase } from "./db.js";
import { createServer } from "./server.js";
import { createTraceWriter } from "./trace.js";

async function main(): Promise<void> {
  const config = loadConfig();
  const database = openDatabase(config.databasePath);
  const trace = createTraceWriter(join(config.tracesDir, "audit.jsonl"));
  const app = createServer({ config, database, trace });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;

    await trace.write({
      event: "server_shutdown",
      data: { signal }
    });
    await app.close();
    database.close();
  };

  process.once("SIGINT", () => {
    void shutdown("SIGINT");
  });
  process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  await app.listen({
    host: "127.0.0.1",
    port: config.port
  });

  await trace.write({
    event: "server_started",
    data: {
      host: "127.0.0.1",
      port: config.port,
      modelProvider: config.modelProvider
    }
  });
}

main().catch(() => {
  console.error(
    "BuildSentry could not start. Check the local configuration; sensitive values are not printed."
  );
  process.exitCode = 1;
});
