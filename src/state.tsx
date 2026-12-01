import { createContext } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useState } from 'preact/hooks';
import * as db from './data/store';
import type { AllData } from './data/store';
import type { Entry, Medication, MRSCheckin, Profile, SavedAnswer, Settings } from './data/types';
import { analyze, type Analysis } from './engine/analyze';
import { today } from './engine/dates';

export type Tab = 'today' | 'calendar' | 'insights' | 'journey' | 'more';

export interface Ctx {
  data: AllData;
  a: Analysis;
  tab: Tab;
  setTab: (t: Tab) => void;
  addEntries: (e: Entry[]) => Promise<void>;
  removeEntries: (ids: string[]) => Promise<void>;
  replaceEntries: (remove: string[], add: Entry[]) => Promise<void>;
  saveMed: (m: Medication) => Promise<void>;
  removeMed: (id: string) => Promise<void>;
  saveMRS: (m: MRSCheckin) => Promise<void>;
  saveAnswer: (a: SavedAnswer) => Promise<void>;
  removeAnswer: (id: string) => Promise<void>;
  setProfile: (p: Profile) => Promise<void>;
  setSettings: (s: Settings) => Promise<void>;
  reload: () => Promise<void>;
  toast: (msg: string, undo?: () => void) => void;
}

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => useContext(AppCtx) as Ctx;

export function useAppState(): { ctx: Ctx | null; toastEl: { msg: string; undo?: () => void } | null } {
  const [data, setData] = useState<AllData | null>(null);
  const [tab, setTab] = useState<Tab>('today');
  const [day, setDay] = useState(today());
  const [toastEl, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);

  const reload = useCallback(async () => setData(await db.loadAll()), []);
  useEffect(() => {
    reload();
    db.requestPersistence();
    // Roll the date over if the app stays open past midnight or is resumed the next day.
    const tick = () => setDay(today());
    const iv = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(iv);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const a = useMemo(() => (data ? analyze(data, day) : null), [data, day]);

  const toast = useCallback((msg: string, undo?: () => void) => {
    setToast({ msg, undo });
    setTimeout(() => setToast((t) => (t && t.msg === msg ? null : t)), 4200);
  }, []);

  const ctx = useMemo<Ctx | null>(() => {
    if (!data || !a) return null;
    const patch = (p: Partial<AllData>) => setData((d) => (d ? { ...d, ...p } : d));
    const sortEntries = (xs: Entry[]) => xs.sort((x, y) => (x.date === y.date ? x.at.localeCompare(y.at) : x.date.localeCompare(y.date)));
    return {
      data,
      a,
      tab,
      setTab: (t) => {
        setTab(t);
        window.scrollTo({ top: 0 });
      },
      addEntries: async (es) => {
        await db.putEntries(es);
        patch({ entries: sortEntries([...data.entries, ...es]) });
      },
      removeEntries: async (ids) => {
        await db.deleteEntries(ids);
        const s = new Set(ids);
        patch({ entries: data.entries.filter((e) => !s.has(e.id)) });
      },
      replaceEntries: async (remove, add) => {
        await db.deleteEntries(remove);
        await db.putEntries(add);
        const s = new Set(remove);
        patch({ entries: sortEntries([...data.entries.filter((e) => !s.has(e.id)), ...add]) });
      },
      saveMed: async (m) => {
        await db.putMed(m);
        patch({ meds: [...data.meds.filter((x) => x.id !== m.id), m] });
      },
      removeMed: async (id) => {
        await db.deleteMed(id);
        patch({ meds: data.meds.filter((x) => x.id !== id) });
      },
      saveMRS: async (m) => {
        await db.putMRS(m);
        patch({ mrs: [...data.mrs.filter((x) => x.id !== m.id), m].sort((x, y) => x.date.localeCompare(y.date)) });
      },
      saveAnswer: async (x) => {
        await db.putAnswer(x);
        patch({ answers: [x, ...data.answers.filter((y) => y.id !== x.id)] });
      },
      removeAnswer: async (id) => {
        await db.deleteAnswer(id);
        patch({ answers: data.answers.filter((y) => y.id !== id) });
      },
      setProfile: async (p) => {
        await db.saveProfile(p);
        patch({ profile: p });
      },
      setSettings: async (s) => {
        await db.saveSettings(s);
        patch({ settings: s });
      },
      reload,
      toast,
    };
  }, [data, a, tab]);

  return { ctx, toastEl };
}

export { AppCtx };
