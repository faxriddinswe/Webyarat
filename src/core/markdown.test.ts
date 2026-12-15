import { describe, expect, it } from "vitest";
import { toLines } from "./markdown";

const md = (x: Parameters<typeof toLines>[0]) =>
  toLines(x)
    .map((l) => l.md)
    .join("\n");
const plain = (x: Parameters<typeof toLines>[0]) =>
  toLines(x)
    .map((l) => l.plain)
    .join("\n");

describe("toLines", () => {
  const arr = [
    { type: "bold", text: "Muhim" },
    " gap ",
    { type: "italic", text: "kursiv " },
    { type: "text_link", text: "havola", href: "https://a.uz" },
    "\n",
    { type: "link", text: "example.com" },
    " ",
    { type: "code", text: "x = 1" },
    "\n",
    { type: "hashtag", text: "#tag" },
  ];
  it("converts entities to markdown", () => {
    expect(md(arr)).toBe(
      "**Muhim** gap _kursiv_ [havola](https://a.uz)\n[example.com](https://example.com) `x = 1`\n#tag",
    );
  });
  it("keeps clean plain text", () => {
    expect(plain(arr)).toBe("Muhim gap kursiv havola\nexample.com x = 1\n#tag");
  });
  it("handles plain strings and escapes markdown characters", () => {
    expect(md("2 * 3 = 6")).toBe("2 \\* 3 = 6");
  });
  it("quotes and pre blocks", () => {
    expect(md([{ type: "blockquote", text: "a\nb" }])).toBe("> a\n> b");
    expect(md([{ type: "pre", text: "a\nb" }])).toBe("    a\n    b");
  });
});
