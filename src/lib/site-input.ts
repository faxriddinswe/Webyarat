import { slugify, uniqueSlug } from "@/core/slug";
import type { Post } from "@/core/types";
import type { SiteInput, SitePost, SiteTopic } from "@/site/model";

export interface SiteMetaInput {
  name: string;
  author: string;
  description: string;
  siteUrl?: string;
}

/** Converts reviewed posts into generator input. Only non-excluded posts are published. */
export function toSiteInput(
  meta: SiteMetaInput,
  posts: Post[],
  topics: SiteTopic[] = [],
  buildId = Date.now().toString(36),
): SiteInput {
  const used = new Set<string>();
  const published = posts.filter((p) => !p.excluded).sort((a, b) => a.ts - b.ts);
  const topicSet = new Set(topics.map((t) => t.slug));
  const sitePosts: SitePost[] = published.map((p) => ({
    id: p.id,
    slug: uniqueSlug(slugify(p.title), used),
    title: p.title,
    bodyMd: p.bodyMd,
    excerpt: p.excerpt,
    plainText: p.plainText,
    ts: p.ts,
    minutes: p.minutes,
    topics: p.topics.filter((t) => topicSet.has(t)),
    related: [],
  }));
  return {
    name: meta.name,
    author: meta.author,
    description: meta.description,
    siteUrl: meta.siteUrl?.trim() || undefined,
    posts: sitePosts,
    topics,
    buildId,
  };
}

export function zipFileName(siteName: string): string {
  return `${slugify(siteName, 40)}-sayt.zip`;
}
