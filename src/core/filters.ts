import { FILTER_CONFIG, type FilterConfig } from "./config/filters.config";
import type { ExcludeCode } from "./types";
import { normalizeApostrophes } from "./text";

const URL_RE = /^(https?:\/\/|www\.|t\.me\/)|^[\p{L}\d-]+\.(com|uz|ru|org|net|me|io|app|info)\b/iu;

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasTag(text: string, tags: string[]): boolean {
  const alt = tags.map(escapeRe).join("|");
  return new RegExp(`#(?:${alt})(?![\\p{L}\\p{N}_])`, "iu").test(text);
}

function countHits(text: string, words: string[]): number {
  return words.filter((w) => text.includes(w)).length;
}

function linkShare(text: string, cfg: FilterConfig): number {
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length < cfg.minTokensForLinkRule) return 0;
  const cur = new Set(cfg.currencyTokens);
  let special = 0;
  tokens.forEach((raw, i) => {
    const t = raw.replace(/[.,;:!?)"»]+$/u, "");
    const isCur = cur.has(t) || /^\$?\d[\d.,]*\$$/.test(t);
    const nextCur = cur.has((tokens[i + 1] ?? "").replace(/[.,;:!?)"»]+$/u, ""));
    if (URL_RE.test(t) || t.startsWith("@") || isCur || (/^\d[\d.,]*$/.test(t) && nextCur))
      special++;
  });
  return special / tokens.length;
}

export interface FilterInput {
  plainText: string;
  forwarded: boolean;
}

/** Layer 1: returns the exclusion reason, or null when the post stays. */
export function ruleFilter(
  post: FilterInput,
  cfg: FilterConfig = FILTER_CONFIG,
): ExcludeCode | null {
  if (post.plainText.length < cfg.minChars) return "short";
  if (post.forwarded) return "forward";
  const text = normalizeApostrophes(post.plainText).toLowerCase();
  if (hasTag(text, cfg.adTags.map(normalizeApostrophes))) return "adtag";
  if (
    countHits(text, cfg.strongKeywords.map(normalizeApostrophes)) >= 1 ||
    countHits(text, cfg.weakKeywords.map(normalizeApostrophes)) >= cfg.weakMinHits
  )
    return "adwords";
  if (linkShare(text, cfg) > cfg.linkShareThreshold) return "links";
  return null;
}
