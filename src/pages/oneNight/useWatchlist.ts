import { useCallback, useEffect, useState } from 'react';
import { parseWatchlist, STORAGE_KEY, type Watchlist } from './watchlist';

function load() {
  try {
    return parseWatchlist(localStorage.getItem(STORAGE_KEY));
  } catch {
    return parseWatchlist(null);
  }
}

/** The saved list, kept in step across tabs. `saveFailed` means this browser blocks storage. */
export function useWatchlist() {
  const [list, setList] = useState(load);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) setList(load());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const change = useCallback((next: Watchlist) => {
    setList(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, []);

  return { list, change, saveFailed };
}
