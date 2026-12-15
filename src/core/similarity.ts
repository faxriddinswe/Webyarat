import { normalizeApostrophes } from "./text";

/** Small Uzbek stop-word list (Latin, apostrophes normalised). */
const STOP = new Set(
  (
    "va bilan uchun lekin ammo yoki ham bu shu u o'sha ular biz siz men sen deb degan " +
    "bo'lib bo'ladi bo'lgan bo'lsa edi emas edi bor yo'q juda eng har bir ikki endi hali " +
    "yana keyin oldin kabi uchun orqali bo'yicha haqida ya'ni chunki agar balki " +
    "nima nega qanday qaysi kim qachon qayerda shunday ana mana shuning bunday " +
    "lar dan ning ga ni da dir miz ngiz"
  ).split(/\s+/),
);

const SUFFIXES = [
  "larning",
  "larni",
  "larga",
  "lardan",
  "larda",
  "lari",
  "lar",
  "ning",
  "dagi",
  "dan",
  "ga",
  "ni",
  "da",
  "ki",
  "imiz",
  "ingiz",
  "ish",
  "ishi",
  "gan",
  "adi",
  "di",
].sort((a, b) => b.length - a.length);

function stem(w: string): string {
  for (const s of SUFFIXES)
    if (w.length >= s.length + 4 && w.endsWith(s)) return w.slice(0, -s.length);
  return w;
}

export function tokenize(text: string): string[] {
  const t = normalizeApostrophes(text.toLowerCase());
  const words = t.match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) ?? [];
  const out: string[] = [];
  for (const w of words) {
    if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue;
    const s = stem(w);
    if (s.length >= 3 && !STOP.has(s)) out.push(s);
  }
  return out;
}

export interface SimDoc {
  id: number;
  title: string;
  text: string;
  topics: string[];
}

export interface Neighbor {
  id: number;
  score: number;
}

export interface SimOptions {
  topK?: number;
  /** Minimum raw cosine similarity for a neighbour. */
  minCosine?: number;
  /** Added per shared topic (max 2 counted). */
  topicBoost?: number;
  /** Terms kept per document (strongest TF-IDF). */
  termsPerDoc?: number;
  /** Terms present in more than this share of documents are ignored. */
  maxDfShare?: number;
}

/** Sparse TF-IDF + inverted index; avoids O(n²) work on dense vectors. */
export function topNeighbors(docs: SimDoc[], opts: SimOptions = {}): Map<number, Neighbor[]> {
  const {
    topK = 3,
    minCosine = 0.08,
    topicBoost = 0.04,
    termsPerDoc = 40,
    maxDfShare = 0.2,
  } = opts;
  const n = docs.length;
  const termIds = new Map<string, number>();
  const tfs: Map<number, number>[] = [];
  const df: number[] = [];

  for (const d of docs) {
    const tf = new Map<number, number>();
    for (const tok of tokenize(`${d.title} ${d.title} ${d.text}`)) {
      let id = termIds.get(tok);
      if (id === undefined) {
        id = termIds.size;
        termIds.set(tok, id);
        df.push(0);
      }
      tf.set(id, (tf.get(id) ?? 0) + 1);
    }
    for (const id of tf.keys()) df[id]!++;
    tfs.push(tf);
  }

  const maxDf = Math.max(3, Math.floor(maxDfShare * n));
  const vecs: { terms: number[]; weights: number[] }[] = tfs.map((tf) => {
    const entries: [number, number][] = [];
    for (const [id, c] of tf) {
      const d = df[id]!;
      if (d < 2 || d > maxDf) continue; // unique or ubiquitous terms never help similarity
      entries.push([id, (1 + Math.log(c)) * (Math.log((n + 1) / (d + 1)) + 1)]);
    }
    entries.sort((a, b) => b[1] - a[1]);
    const top = entries.slice(0, termsPerDoc);
    const norm = Math.sqrt(top.reduce((s, [, w]) => s + w * w, 0)) || 1;
    return { terms: top.map(([id]) => id), weights: top.map(([, w]) => w / norm) };
  });

  const postings = new Map<number, { doc: number; w: number }[]>();
  vecs.forEach((v, doc) =>
    v.terms.forEach((t, k) => {
      let list = postings.get(t);
      if (!list) postings.set(t, (list = []));
      list.push({ doc, w: v.weights[k]! });
    }),
  );

  const result = new Map<number, Neighbor[]>();
  const acc = new Float64Array(n);
  const touched: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = vecs[i]!;
    v.terms.forEach((t, k) => {
      for (const p of postings.get(t)!) {
        if (p.doc === i) continue;
        if (acc[p.doc] === 0) touched.push(p.doc);
        acc[p.doc]! += v.weights[k]! * p.w;
      }
    });
    const cands: Neighbor[] = [];
    for (const j of touched) {
      const cos = acc[j]!;
      acc[j] = 0;
      if (cos < minCosine) continue;
      const shared = docs[i]!.topics.filter((t) => docs[j]!.topics.includes(t)).length;
      cands.push({ id: docs[j]!.id, score: cos + topicBoost * Math.min(2, shared) });
    }
    touched.length = 0;
    cands.sort((a, b) => b.score - a.score);
    result.set(docs[i]!.id, cands.slice(0, topK));
  }
  return result;
}
