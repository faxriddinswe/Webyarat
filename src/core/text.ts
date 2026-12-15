const APOS = /[ʻʼ’‘`´′']/g;

export function normalizeApostrophes(s: string): string {
  return s.replace(APOS, "'");
}

export function capitalize(s: string): string {
  const m = /[\p{L}\p{N}]/u.exec(s);
  if (!m) return s;
  const i = m.index;
  return s.slice(0, i) + s.charAt(i).toLocaleUpperCase("uz") + s.slice(i + 1);
}

export function collapseWs(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}

/** Cut at a word boundary and append "…" if the text is longer than max. */
export function cutAtWord(s: string, max: number): string {
  if (s.length <= max) return s;
  let cut = s.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  if (sp > max * 0.5) cut = cut.slice(0, sp);
  cut = cut.replace(/[\s,;:\-–—.!?]+$/u, "");
  return cut + "…";
}

const ABBR = new Set([
  "m",
  "y",
  "t",
  "sh",
  "k",
  "b",
  "mas",
  "kv",
  "kg",
  "sm",
  "mln",
  "mlrd",
  "dr",
  "prof",
  "yil",
  "bet",
  "rasm",
  "jild",
  "no",
  "h.k",
  "v.b",
  "sh.k",
  "t.d",
  "t.p",
  "и",
  "т.д",
  "т.п",
  "г",
  "гг",
  "ул",
  "др",
  "проф",
  "тыс",
  "млн",
  "млрд",
  "ming",
  "so'm",
  "min",
  "soat",
  "tel",
]);

/** Splits off the first sentence. Terminators: . ! ? … followed by whitespace or end. */
export function firstSentence(text: string): { sentence: string; rest: string } {
  const re = /[.!?…]+["»”')\]]*(?=\s|$)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    if (m[0].startsWith(".") && !/[!?…]/.test(m[0])) {
      const before = /(\S+)$/u.exec(text.slice(0, m.index));
      const word = (before?.[1] ?? "").toLowerCase().replace(/^[("«“]+/u, "");
      const abbr = ABBR.has(word) || /^\p{L}$/u.test(word);
      const listMarker = /^\d+$/.test(word) && m.index <= 3;
      if (abbr || listMarker) continue;
    }
    return { sentence: text.slice(0, end).trim(), rest: text.slice(end).trim() };
  }
  return { sentence: text.trim(), rest: "" };
}

export function wordCount(s: string): number {
  const m = s.match(/[\p{L}\p{N}]+/gu);
  return m ? m.length : 0;
}
