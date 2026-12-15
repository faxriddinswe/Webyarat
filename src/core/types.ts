export type ExcludeCode =
  "short" | "forward" | "adtag" | "adwords" | "links" | "ai-ad" | "ai-announcement" | "manual";

export const EXCLUDE_LABELS: Record<ExcludeCode, string> = {
  short: "50 belgidan qisqa",
  forward: "Forward",
  adtag: "Reklama tegi",
  adwords: "Reklama soʻzlari",
  links: "Narx va havola",
  "ai-ad": "Reklama · AI",
  "ai-announcement": "Eʼlon · AI",
  manual: "Qoʻlda chiqarildi",
};

export interface Post {
  id: number;
  /** Milliseconds; the Telegram local time is encoded as if it were UTC. */
  ts: number;
  title: string;
  /** Markdown body (title line removed when the first line was the title). */
  bodyMd: string;
  /** Clean plain text of the whole post, including the title. */
  plainText: string;
  excerpt: string;
  minutes: number;
  forwarded: boolean;
  excluded: ExcludeCode | null;
  topics: string[];
}

export interface PipelineResult {
  channelName: string;
  totalMessages: number;
  posts: Post[];
  firstYear: number | null;
  lastYear: number | null;
}

export class UserFacingError extends Error {}
