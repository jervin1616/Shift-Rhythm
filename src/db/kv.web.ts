// Web TEST build only. expo-sqlite web is alpha and needs special server headers,
// so the web harness stores the same data in localStorage.
import type { KeyValueStore } from './kv.types';

const PREFIX = 'turnaround:';

function storage(): Storage {
  if (typeof localStorage === 'undefined') throw new Error('Browser storage is not available.');
  return localStorage;
}

export const kv: KeyValueStore = {
  async get(key) {
    return storage().getItem(PREFIX + key);
  },
  async set(key, value) {
    storage().setItem(PREFIX + key, value);
  },
  async remove(key) {
    storage().removeItem(PREFIX + key);
  },
};
