/// <reference lib="webworker" />
import type { SiteInput } from "@/site/model";
import { buildZip, type IconRenderer } from "@/site/zip";

export type BuildIn = { type: "build"; site: SiteInput };
export type BuildOut =
  | { type: "progress"; done: number; total: number }
  | { type: "zip"; data: Uint8Array<ArrayBuffer> }
  | { type: "error"; message: string };

const post = (m: BuildOut, transfer: Transferable[] = []) => self.postMessage(m, transfer);

async function fetchAsset(path: string): Promise<Uint8Array> {
  const url = new URL("/site-assets/" + path.replace(/^assets\//, ""), self.location.origin);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Asset topilmadi: ${path}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** Author initials on the accent colour, drawn with OffscreenCanvas. */
const renderIcon: IconRenderer = async (size, initials, kind) => {
  const canvas = new OffscreenCanvas(size, size);
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#2F6F6A";
  if (kind === "any") {
    const r = size * 0.22;
    g.beginPath();
    g.roundRect(0, 0, size, size, r);
    g.fill();
  } else {
    g.fillRect(0, 0, size, size);
  }
  g.fillStyle = "#F6F1E7";
  const scale = (kind === "maskable" ? 0.3 : 0.42) / Math.max(1, initials.length / 1.6);
  g.font = `700 ${Math.round(size * scale * 1.45)}px Georgia, "Times New Roman", serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(initials, size / 2, size / 2 + size * 0.02);
  const blob = await canvas.convertToBlob({ type: "image/png" });
  return new Uint8Array(await blob.arrayBuffer());
};

self.onmessage = async (e: MessageEvent<BuildIn>) => {
  try {
    const data = await buildZip(
      e.data.site,
      fetchAsset,
      (done, total) => post({ type: "progress", done, total }),
      renderIcon,
    );
    const out = new Uint8Array(data.byteLength);
    out.set(data);
    post({ type: "zip", data: out }, [out.buffer]);
  } catch {
    post({ type: "error", message: "Saytni yasashda xatolik yuz berdi" });
  }
};
