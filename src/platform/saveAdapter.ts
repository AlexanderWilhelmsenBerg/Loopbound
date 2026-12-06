// ---------------------------------------------------------------------------
// SaveAdapter (spec §12.2): one interface, platform-selected implementation.
// Engine code never talks to storage directly.
//
//  - Web + Desktop (Tauri): IndexedDB. Tauri's webview persists IndexedDB in
//    the app's data directory, so the same adapter covers both.
//  - Mobile (Capacitor): Capacitor Preferences (native key-value store that
//    survives webview data clears), falling back to IndexedDB when the
//    plugin isn't present (e.g. running the web build in a mobile browser).
//  - Last-resort fallback: localStorage.
// ---------------------------------------------------------------------------

export interface SaveAdapter {
  name: string;
  load(key: string): Promise<string | null>;
  save(key: string, data: string): Promise<void>;
  clear(key: string): Promise<void>;
}

const DB_NAME = "loopbound";
const STORE = "saves";

class IndexedDbAdapter implements SaveAdapter {
  name = "indexeddb";
  private dbPromise: Promise<IDBDatabase> | null = null;

  private db(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return this.dbPromise;
  }

  private tx(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    return this.db().then((db) => db.transaction(STORE, mode).objectStore(STORE));
  }

  async load(key: string): Promise<string | null> {
    const store = await this.tx("readonly");
    return new Promise((resolve, reject) => {
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as string) ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  async save(key: string, data: string): Promise<void> {
    const store = await this.tx("readwrite");
    return new Promise((resolve, reject) => {
      const req = store.put(data, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async clear(key: string): Promise<void> {
    const store = await this.tx("readwrite");
    return new Promise((resolve, reject) => {
      const tx = store.transaction;
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
      store.delete(key);
    });
  }
}

class LocalStorageAdapter implements SaveAdapter {
  name = "localstorage";
  async load(key: string): Promise<string | null> {
    return localStorage.getItem(key);
  }
  async save(key: string, data: string): Promise<void> {
    localStorage.setItem(key, data);
  }
  async clear(key: string): Promise<void> {
    localStorage.removeItem(key);
  }
}

class CapacitorPreferencesAdapter implements SaveAdapter {
  name = "capacitor-preferences";
  constructor(private prefs: {
    get(o: { key: string }): Promise<{ value: string | null }>;
    set(o: { key: string; value: string }): Promise<void>;
    remove(o: { key: string }): Promise<void>;
  }) {}
  async load(key: string): Promise<string | null> {
    return (await this.prefs.get({ key })).value;
  }
  async save(key: string, data: string): Promise<void> {
    await this.prefs.set({ key, value: data });
  }
  async clear(key: string): Promise<void> {
    await this.prefs.remove({ key });
  }
}

function isCapacitorNative(): boolean {
  const cap = (globalThis as any).Capacitor;
  return !!cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform();
}

export async function detectSaveAdapter(): Promise<SaveAdapter> {
  if (isCapacitorNative()) {
    try {
      const mod = await import("@capacitor/preferences");
      return new CapacitorPreferencesAdapter(mod.Preferences);
    } catch {
      // plugin not installed — fall through to web storage
    }
  }
  if (typeof indexedDB !== "undefined") return new IndexedDbAdapter();
  return new LocalStorageAdapter();
}
