import { experimental_createQueryPersister, type PersistedQuery } from "@tanstack/query-persist-client-core";
import { openDB, type DBSchema } from "idb";

const maxAge = 24 * 60 * 60 * 1000;
const limit = 80;

interface CatalogDB extends DBSchema {
  responses: { key: string; value: PersistedQuery; indexes: { updated: number } };
}

function openCatalog() {
  return openDB<CatalogDB>("goodfilms-catalog", 1, {
    upgrade(db) {
      db.createObjectStore("responses").createIndex("updated", "state.dataUpdatedAt");
    },
    terminated() { connection = undefined; },
  });
}

let connection: ReturnType<typeof openCatalog> | undefined;
const database = () => connection ??= openCatalog();

export const catalogCache = experimental_createQueryPersister<PersistedQuery>({
  maxAge,
  serialize: (entry) => entry,
  deserialize: (entry) => entry,
  storage: typeof indexedDB === "undefined" ? undefined : {
    getItem: async (key) => (await database()).get("responses", key),
    removeItem: async (key) => (await database()).delete("responses", key),
    async setItem(key, entry) {
      const tx = (await database()).transaction("responses", "readwrite");
      const done = tx.done.catch(() => undefined);
      await tx.store.put(entry, key);
      let count = await tx.store.count();
      const cutoff = Date.now() - maxAge;
      let cursor = await tx.store.index("updated").openKeyCursor();
      while (cursor && (count > limit || cursor.key < cutoff)) {
        await tx.store.delete(cursor.primaryKey);
        count--;
        cursor = await cursor.continue();
      }
      await done;
    },
  },
});
