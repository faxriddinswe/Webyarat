import { slugify, uniqueSlug } from "@/core/slug";
import type { Post } from "@/core/types";
import type { SiteInput, SitePost, SiteTopic } from "@/site/model";
import type { TopicRef } from "@/ai/schemas";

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
  topicRefs: TopicRef[] = [],
  buildId = Date.now().toString(36),
): SiteInput {
  const used = new Set<string>();
  const published = posts.filter((p) => !p.excluded).sort((a, b) => a.ts - b.ts);
  // Final topic slugs come from (possibly renamed) names; unused topics are dropped.
  const usedTopics = new Set(published.flatMap((p) => p.topics));
  const topicSlugs = new Set<string>();
  const slugOf = new Map<string, string>();
  const topics: SiteTopic[] = [];
  for (const t of topicRefs) {
    if (!usedTopics.has(t.slug)) continue;
    const slug = uniqueSlug(slugify(t.name, 50), topicSlugs);
    slugOf.set(t.slug, slug);
    topics.push({ slug, name: t.name, description: t.description });
  }
  const sitePosts: SitePost[] = published.map((p) => ({
    id: p.id,
    slug: uniqueSlug(slugify(p.title), used),
    title: p.title,
    bodyMd: p.bodyMd,
    excerpt: p.excerpt,
    plainText: p.plainText,
    ts: p.ts,
    minutes: p.minutes,
    topics: p.topics.map((t) => slugOf.get(t)).filter((t): t is string => Boolean(t)),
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
