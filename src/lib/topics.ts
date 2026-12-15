import { slugify, uniqueSlug } from "@/core/slug";
import type { Post } from "@/core/types";
import type { TopicRef } from "@/ai/schemas";

export function renameTopic(topics: TopicRef[], slug: string, name: string): TopicRef[] {
  const n = name.trim();
  return n ? topics.map((t) => (t.slug === slug ? { ...t, name: n } : t)) : topics;
}

export function mergeTopics(
  topics: TopicRef[],
  posts: Post[],
  from: string,
  into: string,
): { topics: TopicRef[]; posts: Post[] } {
  if (from === into) return { topics, posts };
  return {
    topics: topics.filter((t) => t.slug !== from),
    posts: posts.map((p) =>
      p.topics.includes(from)
        ? { ...p, topics: [...new Set(p.topics.map((t) => (t === from ? into : t)))] }
        : p,
    ),
  };
}

export function deleteTopic(
  topics: TopicRef[],
  posts: Post[],
  slug: string,
): { topics: TopicRef[]; posts: Post[] } {
  return {
    topics: topics.filter((t) => t.slug !== slug),
    posts: posts.map((p) =>
      p.topics.includes(slug) ? { ...p, topics: p.topics.filter((t) => t !== slug) } : p,
    ),
  };
}

export function addTopic(topics: TopicRef[], name: string): TopicRef[] {
  const n = name.trim();
  if (!n) return topics;
  const taken = new Set(topics.map((t) => t.slug));
  return [...topics, { slug: uniqueSlug(slugify(n, 50), taken), name: n }];
}

export function topicCounts(topics: TopicRef[], posts: Post[]): Map<string, number> {
  const m = new Map(topics.map((t) => [t.slug, 0]));
  for (const p of posts) if (!p.excluded) for (const t of p.topics) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
}
