import pino from "pino";
import { getConfig } from "../config.js";

export function createLogger() {
  const config = getConfig();
  return pino({
    level: config.AGENT_DEBUG ? "debug" : "info",
    redact: {
      paths: [
        "req.headers.authorization",
        "headers.authorization",
        "token",
        "apiKey",
        "password",
      ],
      censor: "[REDACTED]",
    },
  });
}
