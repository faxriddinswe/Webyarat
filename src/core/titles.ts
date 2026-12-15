import type { Line } from "./markdown";
import { capitalize, collapseWs, cutAtWord, firstSentence } from "./text";

export const TITLE_MAX = 120;
export const EXCERPT_MAX = 200;

export interface TitleResult {
  title: string;
  bodyMd: string;
  excerpt: string;
}

function makeExcerpt(source: string): string {
  const s = collapseWs(source);
  if (!s) return "";
  return capitalize(cutAtWord(s, EXCERPT_MAX));
}

/**
 * Title rule:
 *  - first line ≤ 120 chars and more text follows → first line is the title, removed from body;
 *  - otherwise the first sentence (cut at a word boundary + "…" when > 120).
 */
export function extractTitle(lines: Line[]): TitleResult {
  const firstIdx = lines.findIndex((l) => l.plain.trim() !== "");
  if (firstIdx < 0) return { title: "", bodyMd: "", excerpt: "" };

  const first = lines[firstIdx]!;
  const firstPlain = collapseWs(first.plain);
  const restLines = lines.slice(firstIdx + 1);
  const restPlain = collapseWs(restLines.map((l) => l.plain).join("\n"));

  if (firstPlain.length <= TITLE_MAX && restPlain) {
    const bodyMd = restLines
      .map((l) => l.md)
      .join("\n")
      .trim();
    return { title: capitalize(firstPlain), bodyMd, excerpt: makeExcerpt(restPlain) };
  }

  const fullPlain = collapseWs(lines.map((l) => l.plain).join("\n"));
  const fullMd = lines
    .map((l) => l.md)
    .join("\n")
    .trim();
  const { sentence, rest } = firstSentence(fullPlain);
  if (sentence.length <= TITLE_MAX) {
    // Whole first sentence is the title; drop it from the body when it leads the markdown.
    const bodyMd =
      rest && fullMd.startsWith(sentence) ? fullMd.slice(sentence.length).trim() : fullMd;
    return { title: capitalize(sentence), bodyMd: bodyMd || fullMd, excerpt: makeExcerpt(rest) };
  }
  return {
    title: capitalize(cutAtWord(sentence, TITLE_MAX)),
    bodyMd: fullMd,
    excerpt: makeExcerpt(rest),
  };
}
