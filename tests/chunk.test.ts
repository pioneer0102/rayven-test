import { describe, expect, it } from "vitest";
import { chunkMarkdown } from "../src/rag/chunk.js";

describe("chunkMarkdown", () => {
  it("splits markdown sections and keeps heading", () => {
    const content = "# Title\n\nIntro\n\n## A\nalpha\n\n## B\nbeta";
    const chunks = chunkMarkdown("runbooks/test.md", content);

    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[0].heading.length).toBeGreaterThan(0);
  });

  it("splits h3 subsections into distinct chunks", () => {
    const content = "# Root\n\nintro\n\n## Incident\nstep 1\n\n### Rollback\nstep 2\n\n### Verify\nstep 3";
    const chunks = chunkMarkdown("runbooks/h3.md", content);

    const headings = chunks.map((chunk) => chunk.heading);
    expect(headings).toContain("Rollback");
    expect(headings).toContain("Verify");
  });
});
