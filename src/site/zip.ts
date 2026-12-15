import { strToU8, zipSync, type Zippable } from "fflate";
import { STATIC_ASSETS, buildSiteFiles } from "./build";
import { initialsOf } from "./initials";
import { withSimilarity } from "./graph";
import type { SiteInput } from "./model";

export type AssetFetcher = (path: string) => Promise<Uint8Array>;
/** Renders a PNG icon (browser: OffscreenCanvas). */
export type IconRenderer = (
  size: number,
  initials: string,
  kind: "any" | "maskable" | "apple",
) => Promise<Uint8Array>;

export async function buildZip(
  site: SiteInput,
  fetchAsset: AssetFetcher,
  onProgress: (done: number, total: number) => void = () => {},
  renderIcon?: IconRenderer,
): Promise<Uint8Array> {
  const text = buildSiteFiles(withSimilarity(site));
  const entries: Zippable = {};
  const names = Object.keys(text);
  const total = names.length + STATIC_ASSETS.length;
  let done = 0;
  for (const n of names) {
    entries[n] = strToU8(text[n]!);
    if (++done % 200 === 0) onProgress(done, total);
  }
  for (const a of STATIC_ASSETS) {
    entries[a] = await fetchAsset(a);
    onProgress(++done, total);
  }
  if (renderIcon) {
    const ini = initialsOf(site.author);
    entries["icons/icon-192.png"] = await renderIcon(192, ini, "any");
    entries["icons/icon-512.png"] = await renderIcon(512, ini, "any");
    entries["icons/maskable-512.png"] = await renderIcon(512, ini, "maskable");
    entries["icons/apple-touch-icon.png"] = await renderIcon(180, ini, "apple");
  }
  return zipSync(entries, { level: 6 });
}
