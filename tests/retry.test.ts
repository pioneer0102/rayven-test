import { describe, expect, it } from "vitest";
import { withRetry } from "../src/utils/retry.js";

describe("withRetry", () => {
  it("retries and eventually resolves", async () => {
    let count = 0;
    const result = await withRetry(
      async () => {
        count += 1;
        if (count < 3) {
          throw new Error("temporary");
        }
        return "ok";
      },
      { retries: 3, minDelayMs: 1, maxDelayMs: 4 },
    );

    expect(result).toBe("ok");
    expect(count).toBe(3);
  });
});
