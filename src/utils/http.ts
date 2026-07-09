import { getConfig } from "../config.js";
import { withRetry } from "./retry.js";

export class HttpError extends Error {
  readonly status: number;
  readonly body: string;

  constructor(status: number, body: string) {
    super(`HTTP ${status}: ${body.slice(0, 300)}`);
    this.status = status;
    this.body = body;
  }
}

export async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const config = getConfig();

  return withRetry(
    async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), config.TOOL_TIMEOUT_MS);

      try {
        const response = await fetch(url, {
          ...init,
          signal: controller.signal,
        });

        const bodyText = await response.text();
        if (!response.ok) {
          throw new HttpError(response.status, bodyText);
        }

        return JSON.parse(bodyText) as T;
      } finally {
        clearTimeout(timeout);
      }
    },
    {
      retries: 2,
      shouldRetry: (error) => {
        if (!(error instanceof HttpError)) {
          return true;
        }
        return error.status >= 500 || error.status === 429;
      },
    },
  );
}
