import type { TgEntity } from "./telegram";

export interface Line {
  md: string;
  plain: string;
}

function escapeMd(s: string): string {
  return s.replace(/([\\*_`[\]])/g, "\\$1");
}

function wrap(text: string, mark: string): string {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text)!;
  return m[2] ? `${m[1]}${mark}${escapeMd(m[2])}${mark}${m[3]}` : text;
}

function absUrl(u: string): string {
  return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`;
}

function segment(e: TgEntity): { md: string; plain: string } {
  if (typeof e === "string") return { md: escapeMd(e), plain: e };
  const t = e.text;
  switch (e.type) {
    case "bold":
      return { md: wrap(t, "**"), plain: t };
    case "italic":
      return { md: wrap(t, "_"), plain: t };
    case "text_link":
      return { md: e.href ? `[${escapeMd(t)}](${e.href})` : escapeMd(t), plain: t };
    case "link":
      return { md: `[${escapeMd(t)}](${absUrl(t)})`, plain: t };
    case "email":
      return { md: `[${escapeMd(t)}](mailto:${t})`, plain: t };
    case "code":
      return { md: "`" + t.replace(/`/g, "'") + "`", plain: t };
    case "pre":
      return t.includes("\n")
        ? {
            md: t
              .split("\n")
              .map((l) => "    " + l)
              .join("\n"),
            plain: t,
          }
        : { md: "`" + t.replace(/`/g, "'") + "`", plain: t };
    case "blockquote":
      return {
        md: t
          .split("\n")
          .map((l) => "> " + escapeMd(l))
          .join("\n"),
        plain: t,
      };
    default:
      return { md: escapeMd(t), plain: t };
  }
}

/** Converts Telegram text (string or entity array) into line-aligned markdown + plain text. */
export function toLines(text: string | TgEntity[]): Line[] {
  const parts = typeof text === "string" ? [text] : text;
  const lines: Line[] = [{ md: "", plain: "" }];
  for (const part of parts) {
    const seg = segment(part);
    const md = seg.md.split("\n");
    const pl = seg.plain.split("\n");
    for (let i = 0; i < md.length; i++) {
      if (i > 0) lines.push({ md: "", plain: "" });
      const cur = lines[lines.length - 1]!;
      cur.md += md[i]!;
      cur.plain += pl[i] ?? "";
    }
  }
  return lines;
}
