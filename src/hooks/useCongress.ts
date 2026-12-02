import { useEffect, useState } from 'react';
import type { CongressFile, CongressSummary } from '../types';

const BASE = `${import.meta.env.BASE_URL}data/`;
const cache = new Map<number, Promise<CongressFile>>();

function loadCongress(n: number): Promise<CongressFile> {
  let p = cache.get(n);
  if (!p) {
    p = fetch(`${BASE}congress-${n}.json`).then((r) => {
      if (!r.ok) throw new Error(`Could not load Congress ${n} (HTTP ${r.status})`);
      return r.json() as Promise<CongressFile>;
    });
    p.catch(() => cache.delete(n));
    cache.set(n, p);
  }
  return p;
}

export function useCongressIndex() {
  const [index, setIndex] = useState<CongressSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    fetch(`${BASE}index.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(setIndex)
      .catch((e: Error) => setError(e.message));
  }, []);
  return { index, error };
}

export function useCongress(n: number | null) {
  const [data, setData] = useState<CongressFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (n == null) return;
    let live = true;
    setError(null);
    loadCongress(n)
      .then((d) => {
        if (!live) return;
        setData(d);
        // Warm the neighbours so stepping through history feels instant.
        [n - 1, n + 1].forEach((m) => m >= 1 && loadCongress(m).catch(() => {}));
      })
      .catch((e: Error) => live && setError(e.message));
    return () => { live = false; };
  }, [n]);
  return { data, error };
}
