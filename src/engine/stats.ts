import type { ISODate } from '../data/types';
import type { Cycle, CycleModel } from './cycles';
import { addDays, diffDays, fmtLong } from './dates';

export interface CycleStats {
  n: number;
  mean: number;
  median: number;
  sd: number;
  min: number;
  max: number;
  /** Shortest-to-longest difference (FIGO regularity). */
  variation: number;
  periodMean: number;
  periodN: number;
  frequency: Verdict;
  regularity: Verdict;
  duration: Verdict;
  regularityLimit: number;
}

export interface Verdict {
  ok: boolean;
  label: string;
  detail: string;
}

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** FIGO 2018 normal limits. Regularity: shortest-to-longest variation of 7 days (ages 26 to 41) or 9 days (18 to 25 and 42 to 45). */
export function regularityLimitForAge(age: number | undefined): number {
  if (age === undefined) return 9;
  return age >= 26 && age <= 41 ? 7 : 9;
}

export function cycleStats(model: CycleModel, age: number | undefined, window = 12): CycleStats | null {
  const cs = model.included.slice(-window);
  if (!cs.length) return null;
  const lens = cs.map((c) => c.length);
  const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
  const sd = Math.sqrt(lens.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, lens.length - 1));
  const periodLens = model.periods
    .slice(-window)
    .filter((p) => !p.ongoing && p.length)
    .map((p) => p.length as number);
  const periodMean = periodLens.length ? periodLens.reduce((a, b) => a + b, 0) / periodLens.length : 5;
  const min = Math.min(...lens);
  const max = Math.max(...lens);
  const med = median(lens);
  const variation = max - min;
  const limit = regularityLimitForAge(age);
  const maxPeriod = periodLens.length ? Math.max(...periodLens) : 0;
  return {
    n: cs.length,
    mean,
    median: med,
    sd,
    min,
    max,
    variation,
    periodMean,
    periodN: periodLens.length,
    regularityLimit: limit,
    frequency:
      med < 24
        ? { ok: false, label: 'Frequent', detail: 'Typical cycles run 24 to 38 days. Yours are usually shorter.' }
        : med > 38
          ? { ok: false, label: 'Infrequent', detail: 'Typical cycles run 24 to 38 days. Yours are usually longer.' }
          : { ok: true, label: 'Typical', detail: 'Within the typical 24 to 38 day range.' },
    regularity:
      cs.length < 3
        ? { ok: true, label: 'Too early to tell', detail: 'Needs at least 3 cycles.' }
        : variation <= limit
          ? { ok: true, label: 'Regular', detail: `Your shortest and longest cycles differ by ${variation} days (typical at your age: ${limit} or fewer).` }
          : { ok: false, label: 'Variable', detail: `Your shortest and longest cycles differ by ${variation} days, more than the ${limit} days typical at your age.` },
    duration:
      maxPeriod > 8
        ? { ok: false, label: 'Some long periods', detail: 'At least one period lasted more than 8 days.' }
        : { ok: true, label: 'Typical', detail: 'Periods of 8 days or fewer.' },
  };
}

export interface StrawMarker {
  id: 'diff7' | 'gap60' | 'twelve';
  hit: boolean;
  title: string;
  detail: string;
  dates: ISODate[];
}

export interface StrawAssessment {
  stage: 'late-reproductive-a' | 'late-reproductive-b' | 'early-transition' | 'late-transition' | 'postmenopause' | 'unknown';
  label: string;
  explanation: string;
  markers: StrawMarker[];
}

/**
 * STRAW+10 (Harlow et al., 2012) bleeding-pattern markers.
 * Early transition: persistent 7+ day difference in length of consecutive cycles (recurring within 10 cycles).
 * Late transition: an interval of amenorrhea of 60+ days.
 * Menopause: 12 months after the final period.
 */
export function strawAssessment(model: CycleModel, todayISO: ISODate, age: number | undefined): StrawAssessment {
  const all = model.cycles.filter((c) => c.excluded !== 'life-event' && c.excluded !== 'untracked');
  // A variable-length cycle: 7+ days different from the one before. The cycle right after an outlier usually
  // swings back, which is the same event, so it is not counted twice.
  const events: number[] = [];
  for (let i = 1; i < all.length; i++) {
    if (Math.abs(all[i].length - all[i - 1].length) >= 7 && events[events.length - 1] !== i - 1) events.push(i);
  }
  // STRAW+10 persistence: a recurrence within 10 cycles of the first variable-length cycle.
  let persistent: number[] = [];
  for (let k = 1; k < events.length; k++) if (events[k] - events[k - 1] <= 9) persistent = [events[k - 1], events[k]];
  const recentFrom = Math.max(0, all.length - 13);
  const recentEvents = events.filter((i) => i >= recentFrom);
  const diffDates: ISODate[] = (persistent.length ? persistent : recentEvents).map((i) => all[i].start);
  const describe = (i: number) => `${fmtLong(all[i].start)} (${all[i].length} days after a ${all[i - 1].length}-day cycle)`;
  const oneYearAgo = addDays(todayISO, -365);
  const gaps = all.filter((c) => c.length >= 60);
  const recentGaps = gaps.filter((c) => c.end >= oneYearAgo);
  const lastStart = model.periods[model.periods.length - 1]?.start;
  const sinceLast = lastStart ? diffDays(lastStart, todayISO) : 0;

  const markers: StrawMarker[] = [
    {
      id: 'diff7',
      hit: persistent.length > 0,
      title: 'Cycle lengths changing by 7+ days',
      detail: persistent.length
        ? `${describe(persistent[0])} and ${describe(persistent[1])}, ${persistent[1] - persistent[0]} cycles apart. STRAW+10 marks the early transition when this recurs within 10 cycles.`
        : recentEvents.length
          ? `Seen once recently: ${describe(recentEvents[recentEvents.length - 1])}. It counts as a marker if it happens again within 10 cycles.`
          : 'Not seen in your recent cycles.',
      dates: diffDates,
    },
    {
      id: 'gap60',
      hit: recentGaps.length > 0 || sinceLast >= 60,
      title: 'A gap of 60+ days between periods',
      detail: gaps.length || sinceLast >= 60 ? `Longest gap: ${Math.max(sinceLast, ...gaps.map((g) => g.length))} days.` : 'No 60+ day gaps.',
      dates: gaps.map((g) => g.start),
    },
    {
      id: 'twelve',
      hit: sinceLast >= 365,
      title: '12 months without a period',
      detail: sinceLast >= 365 ? 'It has been over 12 months since your last period.' : 'Not reached.',
      dates: [],
    },
  ];

  if (!all.length) {
    return { stage: 'unknown', label: 'Gathering data', explanation: 'Log a few cycles to see where your pattern sits.', markers };
  }
  if (sinceLast >= 365) {
    return { stage: 'postmenopause', label: 'Consistent with menopause', explanation: 'Twelve months without a period is the definition of menopause. Any bleeding from here on is worth checking with a doctor.', markers };
  }
  if (markers[1].hit) {
    return { stage: 'late-transition', label: 'Consistent with the late transition', explanation: 'Gaps of 60 days or more are the hallmark of late perimenopause, usually within a few years of the final period.', markers };
  }
  if (markers[0].hit) {
    return { stage: 'early-transition', label: 'Consistent with early perimenopause', explanation: 'Recurring swings of 7+ days between consecutive cycles mark the early menopausal transition in STRAW+10. This stage can last several years.', markers };
  }
  if (recentEvents.length === 1 || (age !== undefined && age >= 40)) {
    return {
      stage: 'late-reproductive-b',
      label: 'Late reproductive stage',
      explanation:
        'Cycles are still within the regular range, but this is the stage where subtle shifts in cycle length, flow, sleep and mood often begin. Tide watches for the first STRAW+10 marker of the transition.',
      markers,
    };
  }
  return { stage: 'late-reproductive-a', label: 'Reproductive stage', explanation: 'Your cycle pattern shows no transition markers.', markers };
}

export interface YearCompare {
  thisYear: { mean: number; n: number; heavy: number } | null;
  lastYear: { mean: number; n: number; heavy: number } | null;
}

export function yearOverYear(model: CycleModel, todayISO: ISODate): YearCompare {
  const a = addDays(todayISO, -365);
  const b = addDays(todayISO, -730);
  const pick = (from: ISODate, to: ISODate) => {
    const cs = model.included.filter((c) => c.start >= from && c.start < to);
    if (!cs.length) return null;
    return {
      mean: cs.reduce((s, c) => s + c.length, 0) / cs.length,
      n: cs.length,
      heavy: cs.reduce((s, c) => s + c.period.heavyDays, 0) / cs.length,
    };
  };
  return { thisYear: pick(a, addDays(todayISO, 1)), lastYear: pick(b, a) };
}

export function cyclesInRange(cycles: Cycle[], from: ISODate, to: ISODate) {
  return cycles.filter((c) => c.start >= from && c.start <= to);
}
