export interface SiteTopic {
  slug: string;
  name: string;
  description?: string;
}

export interface SitePost {
  id: number;
  slug: string;
  title: string;
  bodyMd: string;
  excerpt: string;
  plainText: string;
  ts: number;
  minutes: number;
  /** Topic slugs. */
  topics: string[];
  /** Ids of related posts (best first). */
  related: number[];
}

export interface GraphData {
  topics?: { slug: string; name: string }[];
  nodes: { id: number; title: string; slug: string; topic: string; size: number }[];
  edges: { source: number; target: number; weight: number }[];
}

export interface SiteInput {
  name: string;
  author: string;
  description: string;
  /** Optional absolute site URL, e.g. https://aziz.vercel.app (no trailing slash). */
  siteUrl?: string;
  posts: SitePost[];
  topics: SiteTopic[];
  graph?: GraphData;
  /** Used to version caches. */
  buildId: string;
}

export const PAGE_SIZE = 20;
