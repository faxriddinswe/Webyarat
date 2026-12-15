import { FILTER_CONFIG, type FilterConfig } from "./config/filters.config";
import { parseTelegramDate, yearOf } from "./dates";
import { ruleFilter } from "./filters";
import { toLines } from "./markdown";
import { NO_POSTS, parseExportJson } from "./telegram";
import { extractTitle } from "./titles";
import { collapseWs, wordCount } from "./text";
import { UserFacingError, type PipelineResult, type Post } from "./types";

export type Progress = { stage: "read" | "parse" | "filter"; done: number; total: number };

export function runPipeline(
  raw: string,
  cfg: FilterConfig = FILTER_CONFIG,
  onProgress: (p: Progress) => void = () => {},
): PipelineResult {
  onProgress({ stage: "parse", done: 0, total: 1 });
  const { name, messages } = parseExportJson(raw);
  const posts: Post[] = [];
  let firstYear: number | null = null;
  let lastYear: number | null = null;

  messages.forEach((m, i) => {
    if (i % 2000 === 0) onProgress({ stage: "filter", done: i, total: messages.length });
    const lines = toLines(m.text);
    const plainText = lines
      .map((l) => l.plain)
      .join("\n")
      .trim();
    if (!plainText) return; // media-only: not listed at all
    const ts = parseTelegramDate(m.date);
    if (ts === null) return;
    const { title, bodyMd, excerpt } = extractTitle(lines);
    const post: Post = {
      id: m.id,
      ts,
      title,
      bodyMd,
      plainText,
      excerpt,
      minutes: Math.max(1, Math.ceil(wordCount(collapseWs(plainText)) / 200)),
      forwarded: m.forwarded,
      excluded: null,
      topics: [],
    };
    post.excluded = ruleFilter(post, cfg);
    posts.push(post);
    const y = yearOf(ts);
    if (firstYear === null || y < firstYear) firstYear = y;
    if (lastYear === null || y > lastYear) lastYear = y;
  });

  if (posts.length === 0) throw new UserFacingError(NO_POSTS);
  onProgress({ stage: "filter", done: messages.length, total: messages.length });
  return { channelName: name, totalMessages: messages.length, posts, firstYear, lastYear };
}
