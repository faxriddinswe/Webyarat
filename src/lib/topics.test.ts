import { describe, expect, it } from "vitest";
import type { Post } from "@/core/types";
import { addTopic, deleteTopic, mergeTopics, renameTopic, topicCounts } from "./topics";

const post = (id: number, topics: string[], excluded: Post["excluded"] = null): Post => ({
  id,
  ts: 0,
  title: "t",
  bodyMd: "",
  plainText: "x",
  excerpt: "",
  minutes: 1,
  forwarded: false,
  excluded,
  topics,
});
const topics = [
  { slug: "a", name: "A mavzu" },
  { slug: "b", name: "B mavzu" },
];

describe("topic editing", () => {
  it("renames", () => expect(renameTopic(topics, "a", " Yangi ")[0]!.name).toBe("Yangi"));
  it("merges without duplicates", () => {
    const r = mergeTopics(topics, [post(1, ["a", "b"]), post(2, ["a"])], "a", "b");
    expect(r.topics.map((t) => t.slug)).toEqual(["b"]);
    expect(r.posts.map((p) => p.topics)).toEqual([["b"], ["b"]]);
  });
  it("deletes from posts too", () => {
    const r = deleteTopic(topics, [post(1, ["a", "b"])], "a");
    expect(r.posts[0]!.topics).toEqual(["b"]);
  });
  it("adds with a unique slug", () => {
    expect(addTopic(topics, "A mavzu").at(-1)!.slug).toBe("a-mavzu");
    expect(
      addTopic(addTopic(topics, "Yangi"), "Yangi")
        .map((t) => t.slug)
        .slice(-2),
    ).toEqual(["yangi", "yangi-2"]);
  });
  it("counts only published posts", () => {
    const c = topicCounts(topics, [post(1, ["a"]), post(2, ["a"], "manual")]);
    expect(c.get("a")).toBe(1);
  });
});
