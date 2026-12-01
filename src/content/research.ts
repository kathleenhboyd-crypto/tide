import { useEffect, useState } from 'preact/hooks';
import bundled from './research.json';

export interface ResearchNote {
  id: string;
  title: string;
  grade: 'Strong' | 'Moderate' | 'Early' | 'Weak';
  summary: string;
  points: string[];
  meaning: string;
  sources: { title: string; url: string }[];
}
export interface ResearchLibrary {
  version: string;
  updated: string;
  notes: ResearchNote[];
}

const KEY = 'tide.research';

function cached(): ResearchLibrary {
  try {
    const v = localStorage.getItem(KEY);
    if (v) {
      const lib = JSON.parse(v) as ResearchLibrary;
      if (lib.version >= (bundled as ResearchLibrary).version) return lib;
    }
  } catch {
    /* ignore */
  }
  return bundled as ResearchLibrary;
}

let lib = cached();
let checked = false;

/** Offline-first: start from the cached or bundled library, then quietly fetch a newer one when online. */
export function useResearch(): ResearchLibrary {
  const [l, setL] = useState(lib);
  useEffect(() => {
    if (checked || !navigator.onLine) return;
    checked = true;
    fetch(`${import.meta.env.BASE_URL}research.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((next: ResearchLibrary | null) => {
        if (next && next.version > lib.version) {
          lib = next;
          try {
            localStorage.setItem(KEY, JSON.stringify(next));
          } catch {
            /* ignore */
          }
          setL(next);
        }
      })
      .catch(() => {});
  }, []);
  return l;
}

export function noteById(l: ResearchLibrary, id: string) {
  return l.notes.find((n) => n.id === id);
}
