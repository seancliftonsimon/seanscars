import { useCallback, useEffect, useRef, useState } from 'react';
import { loadWatchlist, STORAGE_KEY, type Watchlist } from './watchlist';

/** The saved list, kept in step across tabs. `saveFailed` means this browser blocks storage. */
export function useWatchlist() {
  const [list, setList] = useState(loadWatchlist);
  const [saveFailed, setSaveFailed] = useState(false);
  // The newest list, for changes that finish after a wait.
  const latest = useRef(list);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      latest.current = loadWatchlist();
      setList(latest.current);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const change = useCallback((next: Watchlist | ((now: Watchlist) => Watchlist)) => {
    latest.current = typeof next === 'function' ? next(latest.current) : next;
    setList(latest.current);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(latest.current));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, []);

  return { list, change, saveFailed };
}
