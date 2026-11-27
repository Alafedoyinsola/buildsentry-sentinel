import { config } from "./config.js";
import { TraceWriter } from "./audit/trace-writer.js";
import { KillSwitch } from "./safety/kill-switch.js";
import { StateStore } from "./state/store.js";
import { buildServer } from "./server.js";

const store = new StateStore(config.DATABASE_PATH);
const trace = new TraceWriter(config.TRACES_DIR);
const killSwitch = new KillSwitch(config.KILL_SWITCH_FILE);
const app = buildServer({ store, trace, killSwitch });

try {
  await app.listen({ port: config.PORT, host: "0.0.0.0" });
  app.log.info({ port: config.PORT }, "BuildSentry Sentinel is ready");
} catch (error) {
  app.log.error(error, "Failed to start BuildSentry Sentinel");
  store.close();
  process.exitCode = 1;
}

const shutdown = async () => {
  await app.close();
  store.close();
  process.exit(0);
};

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
