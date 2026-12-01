import type { DayPart, Duration, Entry, ISODate } from '../data/types';
import { FLOW_LEVEL } from '../content/catalog';

export interface SymptomDay {
  /** Strongest intensity logged that day (1 to 3; 1 when no intensity given). */
  peak: number;
  /** Longest duration logged that day. */
  duration?: Duration;
  parts: DayPart[];
  count: number;
}

export interface DaySummary {
  date: ISODate;
  flow?: string;
  flowLevel: number;
  periodStart?: { part?: DayPart; wokeUp?: boolean };
  periodEnd?: boolean;
  /** Keys like "mind:anxious" -> rollup. */
  symptoms: Map<string, SymptomDay>;
  energy?: number;
  sleepHours?: number;
  weight?: number;
  exerciseMin: number;
  exerciseHard: boolean;
  exerciseKinds: string[];
  checkin?: { energy?: number; mood?: number };
  notes: string[];
  count: number;
}

const DUR_RANK: Record<Duration, number> = { moment: 1, hours: 2, day: 3 };

function blank(date: ISODate): DaySummary {
  return { date, flowLevel: 0, symptoms: new Map(), exerciseMin: 0, exerciseHard: false, exerciseKinds: [], notes: [], count: 0 };
}

/** Roll every tap into one summary per day: presence, peak intensity, longest duration, parts of day. */
export function summarizeDays(entries: Entry[]): Map<ISODate, DaySummary> {
  const out = new Map<ISODate, DaySummary>();
  for (const e of entries) {
    let d = out.get(e.date);
    if (!d) out.set(e.date, (d = blank(e.date)));
    d.count++;
    if (e.note && e.group === 'note') d.notes.push(e.note);
    switch (e.group) {
      case 'period':
        if (e.key === 'start') d.periodStart = { part: e.part, wokeUp: e.note === 'woke-up' };
        if (e.key === 'end') d.periodEnd = true;
        break;
      case 'flow': {
        const lvl = FLOW_LEVEL[e.key] ?? 0;
        if (lvl >= d.flowLevel) {
          d.flowLevel = lvl;
          d.flow = e.key;
        }
        break;
      }
      case 'energy':
        d.energy = Number(e.key);
        break;
      case 'weight':
        if (e.value) d.weight = e.value;
        break;
      case 'checkin':
        d.checkin = { ...d.checkin, [e.key]: e.value };
        break;
      case 'exercise':
        d.exerciseMin += e.value ?? 30;
        if ((e.intensity ?? 1) >= 3) d.exerciseHard = true;
        if (!d.exerciseKinds.includes(e.key)) d.exerciseKinds.push(e.key);
        break;
      case 'med':
      case 'note':
        break;
      default: {
        if (e.group === 'sleep' && e.value) d.sleepHours = e.value;
        if (e.group === 'sleep' && e.key === 'hours') break;
        const k = `${e.group}:${e.key}`;
        const s = d.symptoms.get(k) ?? { peak: 0, parts: [], count: 0 };
        s.peak = Math.max(s.peak, e.intensity ?? 1);
        if (e.duration && (!s.duration || DUR_RANK[e.duration] > DUR_RANK[s.duration])) s.duration = e.duration;
        if (e.part && !s.parts.includes(e.part)) s.parts.push(e.part);
        s.count++;
        d.symptoms.set(k, s);
      }
    }
  }
  return out;
}
