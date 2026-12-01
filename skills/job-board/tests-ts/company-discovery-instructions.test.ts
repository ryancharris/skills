import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const skill = readFileSync(resolve(__dirname, "../SKILL.md"), "utf8");

describe("company discovery instructions", () => {
  it("routes specific broad searches to web discovery before named-company board reads", () => {
    expect(skill).toMatch(/description:.*(?:discover|discovery)/i);
    expect(skill).toMatch(/web search/i);
    expect(skill).toMatch(/--company/);
    expect(skill).toMatch(/non-exhaustive/i);
    expect(skill).not.toMatch(/never choose companies yourself/i);
  });

  it("preserves evidence boundaries and a fallback when web search is unavailable", () => {
    expect(skill).toMatch(/(?:web search|search tool)[\s\S]{0,160}unavailable/i);
    expect(skill).toMatch(/(?:identity|same company)/i);
    expect(skill).toMatch(/unreadable_companies/);
    expect(skill).toMatch(/(?:remote|location)[\s\S]{0,160}(?:confirm|verify)/i);
    expect(skill).toMatch(/pitchbook\.com/);
    expect(skill).toMatch(/ycombinator\.com\/companies/);
    expect(skill).toMatch(/jobs\.a16z\.com/);
  });
});
