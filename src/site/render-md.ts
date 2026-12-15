import { esc } from "./escape";

const SAFE_URL = /^(https?:|mailto:|tel:|tg:|\/|#)/i;

function link(text: string, href: string): string {
  const inner = inline(text);
  if (!SAFE_URL.test(href.trim())) return inner;
  const external = /^https?:/i.test(href);
  const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
  return `<a href="${esc(href.trim())}"${attrs}>${inner}</a>`;
}

/** Finds the next unescaped occurrence of `mark` from `from`. */
function findClose(s: string, mark: string, from: number): number {
  for (let i = from; i < s.length; i++) {
    if (s[i] === "\\") {
      i++;
      continue;
    }
    if (s.startsWith(mark, i)) return i;
  }
  return -1;
}

/** Safe inline markdown: **bold**, _italic_, `code`, [text](url), \-escapes. No raw HTML. */
export function inline(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (c === "\\" && i + 1 < s.length) {
      out += esc(s[++i]!);
    } else if (c === "*" && s[i + 1] === "*") {
      const j = findClose(s, "**", i + 2);
      if (j > i + 2) {
        out += `<strong>${inline(s.slice(i + 2, j))}</strong>`;
        i = j + 1;
      } else out += esc(c);
    } else if (c === "_") {
      const j = findClose(s, "_", i + 1);
      if (j > i + 1) {
        out += `<em>${inline(s.slice(i + 1, j))}</em>`;
        i = j;
      } else out += esc(c);
    } else if (c === "`") {
      const j = s.indexOf("`", i + 1);
      if (j > i + 1) {
        out += `<code>${esc(s.slice(i + 1, j))}</code>`;
        i = j;
      } else out += esc(c);
    } else if (c === "[") {
      const close = findClose(s, "](", i + 1);
      const end = close >= 0 ? s.indexOf(")", close + 2) : -1;
      if (close > i && end > close) {
        out += link(s.slice(i + 1, close), s.slice(close + 2, end));
        i = end;
      } else out += esc(c);
    } else out += esc(c);
  }
  return out;
}

/** Renders the limited markdown produced by the importer into safe HTML. */
export function renderMarkdown(md: string): string {
  const lines = md.replace(/\r/g, "").split("\n");
  const html: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (line.trim() === "") {
      i++;
    } else if (line.startsWith("> ")) {
      const q: string[] = [];
      while (i < lines.length && lines[i]!.startsWith("> ")) q.push(inline(lines[i++]!.slice(2)));
      html.push(`<blockquote><p>${q.join("<br>")}</p></blockquote>`);
    } else if (line.startsWith("    ")) {
      const c: string[] = [];
      while (i < lines.length && lines[i]!.startsWith("    ")) c.push(esc(lines[i++]!.slice(4)));
      html.push(`<pre><code>${c.join("\n")}</code></pre>`);
    } else {
      const p: string[] = [];
      while (
        i < lines.length &&
        lines[i]!.trim() !== "" &&
        !lines[i]!.startsWith("> ") &&
        !lines[i]!.startsWith("    ")
      )
        p.push(inline(lines[i++]!));
      html.push(`<p>${p.join("<br>")}</p>`);
    }
  }
  return html.join("\n");
}
