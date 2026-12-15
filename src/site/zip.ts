import { strToU8, zipSync, type Zippable } from "fflate";
import { STATIC_ASSETS, buildSiteFiles } from "./build";
import { withSimilarity } from "./graph";
import type { SiteInput } from "./model";

export type AssetFetcher = (path: string) => Promise<Uint8Array>;

export async function buildZip(
  site: SiteInput,
  fetchAsset: AssetFetcher,
  onProgress: (done: number, total: number) => void = () => {},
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
  return zipSync(entries, { level: 6 });
}
