import type { ISODate } from '../data/types';
import type { Cycle, CycleModel } from './cycles';
import { addDays, diffDays } from './dates';

export type Confidence = 'high' | 'medium' | 'low';

export interface Prediction {
  /** Most likely next start. */
  date: ISODate;
  early: ISODate;
  late: ISODate;
  meanLength: number;
  sd: number;
  basedOn: number;
  confidence: Confidence;
  /** Days until the most likely date (negative = late). */
  daysUntil: number;
  /** Past the late end of the range. */
  overdue: boolean;
  daysPastRange: number;
}

export interface Accuracy {
  meanError: number;
  withinRange: number;
  n: number;
}

/** Recent cycles count more: weight 1, 0.85, 0.72 ... over the last six. */
export function weightedLength(cycles: Cycle[]): { mean: number; sd: number; n: number } {
  const recent = cycles.slice(-6).reverse();
  if (!recent.length) return { mean: 28, sd: 4, n: 0 };
  let wSum = 0;
  let sum = 0;
  recent.forEach((c, i) => {
    const w = Math.pow(0.85, i);
    wSum += w;
    sum += w * c.length;
  });
  const mean = sum / wSum;
  let v = 0;
  recent.forEach((c, i) => {
    v += Math.pow(0.85, i) * (c.length - mean) ** 2;
  });
  const sd = recent.length > 1 ? Math.sqrt(v / wSum) : 4;
  return { mean, sd, n: recent.length };
}

export function confidenceFor(sd: number, n: number): Confidence {
  if (n < 3) return 'low';
  if (sd <= 2) return 'high';
  if (sd <= 4.5) return 'medium';
  return 'low';
}

export function predict(model: CycleModel, todayISO: ISODate): Prediction | null {
  if (!model.current) return null;
  const { mean, sd, n } = weightedLength(model.included);
  const len = Math.round(mean);
  const spread = Math.min(10, Math.max(1, Math.round(sd)));
  const date = addDays(model.current.start, len);
  const late = addDays(date, spread);
  const daysUntil = diffDays(todayISO, date);
  const daysPastRange = diffDays(late, todayISO);
  return {
    date,
    early: addDays(date, -spread),
    late,
    meanLength: mean,
    sd,
    basedOn: n,
    confidence: confidenceFor(sd, n),
    daysUntil,
    overdue: daysPastRange > 0,
    daysPastRange: Math.max(0, daysPastRange),
  };
}

/** How well the method would have predicted each past cycle using only the cycles before it. */
export function accuracy(model: CycleModel): Accuracy | null {
  const inc = model.included;
  const errs: { e: number; inRange: boolean }[] = [];
  for (let k = 3; k < inc.length; k++) {
    const { mean, sd } = weightedLength(inc.slice(0, k));
    const spread = Math.min(10, Math.max(1, Math.round(sd)));
    const e = Math.abs(Math.round(mean) - inc[k].length);
    errs.push({ e, inRange: e <= spread });
  }
  const last = errs.slice(-6);
  if (!last.length) return null;
  return {
    meanError: last.reduce((s, x) => s + x.e, 0) / last.length,
    withinRange: last.filter((x) => x.inRange).length / last.length,
    n: last.length,
  };
}

export type PhaseId = 'menstrual' | 'follicular' | 'ovulatory' | 'luteal';

export interface PhaseSpan {
  id: PhaseId;
  from: number; // cycle day, 1-based, inclusive
  to: number;
}

/** Phase layout for a cycle of a given length. Ovulation is placed about 14 days before the next period. */
export function phaseLayout(length: number, periodLength: number): PhaseSpan[] {
  const L = Math.max(18, Math.round(length));
  const p = Math.max(2, Math.min(periodLength, L - 10));
  const ov = Math.min(Math.max(L - 14, p + 3), L - 8);
  return [
    { id: 'menstrual', from: 1, to: p },
    { id: 'follicular', from: p + 1, to: ov - 2 },
    { id: 'ovulatory', from: ov - 1, to: ov + 1 },
    { id: 'luteal', from: ov + 2, to: L },
  ];
}

export function phaseOnDay(layout: PhaseSpan[], day: number): PhaseId {
  for (const s of layout) if (day >= s.from && day <= s.to) return s.id;
  return 'luteal';
}

export interface PhaseNow {
  phase: PhaseId;
  day: number;
  layout: PhaseSpan[];
  length: number;
  next: PhaseId;
  daysToNext: number;
  late: boolean;
}

export function phaseNow(model: CycleModel, pred: Prediction | null, avgPeriodLength: number): PhaseNow | null {
  if (!model.current || !pred) return null;
  const { day, period } = model.current;
  const length = Math.max(diffDays(model.current.start, pred.date), day);
  const pLen = period.ongoing ? Math.max(day, Math.round(avgPeriodLength)) : period.length ?? Math.round(avgPeriodLength);
  const layout = phaseLayout(Math.round(pred.meanLength), pLen);
  let phase = phaseOnDay(layout, day);
  if (period.ongoing) phase = 'menstrual';
  else if (phase === 'menstrual' && period.length && day > period.length) phase = 'follicular';
  const late = day > Math.round(pred.meanLength);
  const idx = layout.findIndex((s) => s.id === phase);
  const next: PhaseId = idx === layout.length - 1 ? 'menstrual' : layout[idx + 1].id;
  const daysToNext = next === 'menstrual' ? Math.max(0, pred.daysUntil) : layout[idx + 1].from - day;
  return { phase, day, layout, length, next, daysToNext, late };
}

export const PHASE_NAME: Record<PhaseId, string> = {
  menstrual: 'Menstrual',
  follicular: 'Follicular',
  ovulatory: 'Ovulatory',
  luteal: 'Luteal',
};
