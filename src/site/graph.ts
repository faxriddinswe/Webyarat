import { topNeighbors } from "@/core/similarity";
import type { GraphData, SiteInput } from "./model";

/** Computes related articles and the knowledge-map graph. Every post becomes a node. */
export function withSimilarity(site: SiteInput): SiteInput {
  const neighbors = topNeighbors(
    site.posts.map((p) => ({ id: p.id, title: p.title, text: p.plainText, topics: p.topics })),
  );
  const bySlug = new Map(site.topics.map((t) => [t.slug, t]));
  const degree = new Map<number, number>();
  const edgeMap = new Map<string, { source: number; target: number; weight: number }>();
  for (const p of site.posts) {
    for (const nb of neighbors.get(p.id) ?? []) {
      const [a, b] = p.id < nb.id ? [p.id, nb.id] : [nb.id, p.id];
      const key = `${a}-${b}`;
      if (!edgeMap.has(key)) {
        edgeMap.set(key, { source: a, target: b, weight: Math.round(nb.score * 1000) / 1000 });
        degree.set(a, (degree.get(a) ?? 0) + 1);
        degree.set(b, (degree.get(b) ?? 0) + 1);
      }
    }
  }
  const graph: GraphData = {
    nodes: site.posts.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      topic: p.topics.find((t) => bySlug.has(t)) ?? "",
      size: degree.get(p.id) ?? 0,
    })),
    edges: [...edgeMap.values()],
  };
  return {
    ...site,
    posts: site.posts.map((p) => ({ ...p, related: (neighbors.get(p.id) ?? []).map((n) => n.id) })),
    graph,
  };
}
