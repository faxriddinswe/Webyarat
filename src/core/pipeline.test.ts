import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runPipeline } from "./pipeline";

const load = (n: string) => readFileSync(`fixtures/${n}.json`, "utf8");

describe("runPipeline", () => {
  it("parses the small fixture", () => {
    const r = runPipeline(load("small"));
    expect(r.channelName).toBe("Sinov kanali");
    expect(r.firstYear).toBe(2019);
    expect(r.lastYear).toBe(2026);
    const short = r.posts.find((p) => p.id === 9000)!;
    expect(short.excluded).toBe("short");
    const lower = r.posts.find((p) => p.id === 9001)!;
    expect(lower.title[0]).toBe(lower.title[0]!.toUpperCase());
    expect(r.posts.some((p) => p.excluded === "forward")).toBe(true);
    expect(r.posts.some((p) => p.excluded === null)).toBe(true);
    // media-only messages are not listed at all
    expect(r.posts.every((p) => p.plainText.length > 0)).toBe(true);
  });
  it("handles the medium fixture and every published title is non-empty", () => {
    const r = runPipeline(load("medium"));
    const kept = r.posts.filter((p) => !p.excluded);
    expect(kept.length).toBeGreaterThan(400);
    expect(kept.every((p) => p.title.length > 0 && p.title.length <= 121)).toBe(true);
  });
  it("rejects non-Telegram and non-channel files with Uzbek messages", () => {
    expect(() => runPipeline("{}")).toThrow("Bu fayl Telegram export fayliga oʻxshamaydi");
    expect(() => runPipeline("not json")).toThrow("Telegram export");
    expect(() => runPipeline(JSON.stringify({ type: "personal_chat", messages: [] }))).toThrow(
      "kanal",
    );
  });
});
