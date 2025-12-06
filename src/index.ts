import yargs from "yargs";
import "dotenv/config";
import { hideBin } from "yargs/helpers";
import { FitbandSimulator } from "./simulator";

async function main() {
  const argv = await yargs(hideBin(process.argv))
    .option("api-base", {
      type: "string",
      default: process.env.API_BASE || "http://localhost:8080",
    })
    .option("api-key", {
      type: "string",
      default: process.env.X_API_KEY || "sim-api-key",
    })
    .option("device-id", {
      type: "string",
      default: process.env.DEVICE_ID || "mock-001",
    })
    .option("device-secret", {
      type: "string",
      default: process.env.DEVICE_SECRET || "top-secret",
    })
    .option("interval", {
      type: "number",
      default: Number(process.env.INTERVAL_MS || 1000),
    })
    .option("enable-ws", {
      type: "boolean",
      default: process.env.ENABLE_WS === "1",
    })
    .option("ws-url", {
      type: "string",
      default:
        process.env.WS_URL || process.env.API_BASE || "http://localhost:8080",
    })
    .option("auto-session", {
      type: "boolean",
      default: process.env.AUTO_SESSION !== "0",
    })
    .option("session-notes", {
      type: "string",
      default: process.env.SESSION_NOTES || "Simulated session",
    })
    .parse();

  const simulator = new FitbandSimulator({
    API_BASE: argv["api-base"],
    X_API_KEY: argv["api-key"],
    DEVICE_ID: argv["device-id"],
    DEVICE_SECRET: argv["device-secret"],
    INTERVAL_MS: argv["interval"],
    ENABLE_WS: argv["enable-ws"],
    WS_URL: argv["ws-url"],
    AUTO_SESSION: argv["auto-session"],
    SESSION_NOTES: argv["session-notes"],
  });

  await simulator.start();
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
