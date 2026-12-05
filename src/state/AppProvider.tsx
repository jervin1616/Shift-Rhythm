import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

import { createAppStateRepo } from '../db/appState';
import type { AppState } from '../db/appState';
import { kv } from '../db/kv';
import type { KeyValueStore } from '../db/kv.types';
import { toLocalDate } from '../engine';
import { defaultDraft } from './draft';
import type { Draft } from './draft';

interface AppContextValue {
  loading: boolean;
  /** Set when saved data could not be read. The app starts fresh. */
  loadError: string | null;
  appState: AppState | null;
  saveAppState: (s: Omit<AppState, 'version'>) => Promise<void>;
  resetAppState: () => Promise<void>;
  draft: Draft;
  updateDraft: (patch: Partial<Draft>) => void;
  resetDraft: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children, store = kv }: { children: ReactNode; store?: KeyValueStore }) {
  const repo = useMemo(() => createAppStateRepo(store), [store]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState | null>(null);
  const [draft, setDraft] = useState<Draft>(() => defaultDraft(toLocalDate(new Date())));

  useEffect(() => {
    let alive = true;
    repo
      .load()
      .then((s) => {
        if (alive) setAppState(s);
      })
      .catch(() => {
        if (alive) setLoadError('Saved settings could not be read. You can set up again.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [repo]);

  const saveAppState = useCallback(
    async (s: Omit<AppState, 'version'>) => {
      setAppState(await repo.save(s));
    },
    [repo],
  );
  const resetAppState = useCallback(async () => {
    await repo.clear();
    setAppState(null);
    setDraft(defaultDraft(toLocalDate(new Date())));
  }, [repo]);
  const updateDraft = useCallback((patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch })), []);
  const resetDraft = useCallback(() => setDraft(defaultDraft(toLocalDate(new Date()))), []);

  const value = useMemo(
    () => ({ loading, loadError, appState, saveAppState, resetAppState, draft, updateDraft, resetDraft }),
    [loading, loadError, appState, saveAppState, resetAppState, draft, updateDraft, resetDraft],
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
