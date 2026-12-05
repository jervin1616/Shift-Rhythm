// Native (iOS/Android) store backed by expo-sqlite. Web uses kv.web.ts instead.
import * as SQLite from 'expo-sqlite';

import type { KeyValueStore } from './kv.types';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('turnaround.db').then(async (db) => {
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);',
      );
      return db;
    });
    // Let a failed open be retried on the next call.
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

export const kv: KeyValueStore = {
  async get(key) {
    const db = await getDb();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM kv WHERE key = ?',
      key,
    );
    return row ? row.value : null;
  },
  async set(key, value) {
    const db = await getDb();
    await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value);
  },
  async remove(key) {
    const db = await getDb();
    await db.runAsync('DELETE FROM kv WHERE key = ?', key);
  },
};
