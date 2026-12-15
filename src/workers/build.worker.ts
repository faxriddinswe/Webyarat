/// <reference lib="webworker" />
import type { SiteInput } from "@/site/model";
import { buildZip } from "@/site/zip";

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

self.onmessage = async (e: MessageEvent<BuildIn>) => {
  try {
    const data = await buildZip(e.data.site, fetchAsset, (done, total) =>
      post({ type: "progress", done, total }),
    );
    const out = new Uint8Array(data.byteLength);
    out.set(data);
    post({ type: "zip", data: out }, [out.buffer]);
  } catch {
    post({ type: "error", message: "Saytni yasashda xatolik yuz berdi" });
  }
};
