import type { TopicRef } from "@/ai/schemas";
import type { Post } from "@/core/types";

export interface SavedMeta {
  name: string;
  author: string;
  description: string;
  siteUrl: string;
}

export interface SavedSession {
  meta: SavedMeta;
  posts: Post[];
  topics: TopicRef[];
  savedAt: number;
}

const DB = "blogen";
const STORE = "kv";
const KEY = "session";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(
  mode: IDBTransactionMode,
  fn: (s: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

/** Review state survives a page refresh. Failures (private mode, quota) are non-fatal. */
export async function saveSession(s: SavedSession): Promise<void> {
  try {
    await tx("readwrite", (st) => st.put(s, KEY));
  } catch {
    /* ignore */
  }
}

export async function loadSession(): Promise<SavedSession | null> {
  try {
    return ((await tx("readonly", (st) => st.get(KEY))) as SavedSession | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  try {
    await tx("readwrite", (st) => st.delete(KEY));
  } catch {
    /* ignore */
  }
}
