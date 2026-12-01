import type { DayPart, ISODate, Profile } from '../data/types';
import type { DaySummary } from './days';
import { addDays, diffDays } from './dates';

export interface Period {
  start: ISODate;
  /** Last bleeding day; null while ongoing with nothing logged yet. */
  end: ISODate | null;
  length: number | null;
  startPart?: DayPart;
  wokeUp?: boolean;
  explicit: boolean;
  endMarked: boolean;
  ongoing: boolean;
  /** Heaviest flow level logged during the period (0 to 4). */
  maxFlow: number;
  heavyDays: number;
}

export interface Cycle {
  index: number;
  start: ISODate;
  /** Day before the next period started. */
  end: ISODate;
  length: number;
  period: Period;
  /** Excluded from baseline statistics, with a reason. */
  excluded?: 'life-event' | 'untracked';
  excludedLabel?: string;
}

export interface IntermenstrualBleed {
  start: ISODate;
  end: ISODate;
}

export interface CycleModel {
  periods: Period[];
  cycles: Cycle[];
  included: Cycle[];
  bleeds: IntermenstrualBleed[];
  current: { start: ISODate; day: number; period: Period } | null;
}

/** A new period needs this many days since the previous start unless the user marked it explicitly. */
const MIN_IMPLICIT_GAP = 15;
const MIN_EXPLICIT_GAP = 8;

export function buildCycles(days: Map<ISODate, DaySummary>, profile: Profile, todayISO: ISODate): CycleModel {
  const sorted = [...days.values()].sort((a, b) => a.date.localeCompare(b.date));

  // 1. Runs of bleeding (light or heavier), allowing a one-day gap.
  type Run = { start: ISODate; end: ISODate; explicit: boolean; part?: DayPart; wokeUp?: boolean; explicitEnd?: ISODate };
  const runs: Run[] = [];
  for (const d of sorted) {
    const bleeding = d.flowLevel >= 1;
    if (d.periodStart) {
      const last = runs[runs.length - 1];
      if (last && !last.explicit && diffDays(last.end, d.date) <= 2 && diffDays(last.start, d.date) <= 2) {
        // An explicit start a day or two after unlabeled flow: treat the explicit day as the start.
        last.start = d.date;
        last.explicit = true;
        last.part = d.periodStart.part;
        last.wokeUp = d.periodStart.wokeUp;
        if (diffDays(last.end, d.date) > 0) last.end = d.date;
      } else {
        runs.push({ start: d.date, end: d.date, explicit: true, part: d.periodStart.part, wokeUp: d.periodStart.wokeUp });
      }
    } else if (bleeding) {
      const last = runs[runs.length - 1];
      if (last && diffDays(last.end, d.date) <= 2) last.end = d.date;
      else runs.push({ start: d.date, end: d.date, explicit: false });
    }
    if (d.periodEnd) {
      const last = runs[runs.length - 1];
      if (last && diffDays(last.start, d.date) >= 0 && diffDays(last.start, d.date) <= 15) {
        last.explicitEnd = d.date;
        if (diffDays(last.end, d.date) > 0) last.end = d.date;
      }
    }
  }

  // 2. Merge runs into periods; flag bleeding that is too close to be a new period.
  const periods: Period[] = [];
  const bleeds: IntermenstrualBleed[] = [];
  for (const r of runs) {
    const prev = periods[periods.length - 1];
    if (prev) {
      const sinceStart = diffDays(prev.start, r.start);
      const sinceEnd = diffDays(prev.end ?? prev.start, r.start);
      const isNew = r.explicit ? sinceStart >= MIN_EXPLICIT_GAP : sinceStart >= MIN_IMPLICIT_GAP;
      if (!isNew) {
        if (sinceEnd <= 3) {
          prev.end = r.end > (prev.end ?? prev.start) ? r.end : prev.end;
        } else {
          bleeds.push({ start: r.start, end: r.end });
        }
        continue;
      }
    }
    periods.push({
      start: r.start,
      end: r.end,
      length: null,
      startPart: r.part,
      wokeUp: r.wokeUp,
      explicit: r.explicit,
      endMarked: !!r.explicitEnd,
      ongoing: false,
      maxFlow: 0,
      heavyDays: 0,
    });
  }

  // 3. Period lengths, flow, ongoing state.
  for (let i = 0; i < periods.length; i++) {
    const p = periods[i];
    const isLast = i === periods.length - 1;
    let flowSeen = false;
    for (let d = p.start; d <= (p.end ?? p.start); d = addDays(d, 1)) {
      const s = days.get(d);
      if (s && s.flowLevel > 0) {
        flowSeen = true;
        p.maxFlow = Math.max(p.maxFlow, s.flowLevel);
        if (s.flowLevel >= 3) p.heavyDays++;
      }
    }
    const daysSince = diffDays(p.start, todayISO);
    if (isLast && daysSince >= 0 && daysSince < 8 && !p.endMarked && (!flowSeen || diffDays(p.end ?? p.start, todayISO) <= 2)) {
      p.ongoing = true;
    }
    if (!p.ongoing && p.explicit && !flowSeen && !p.endMarked) {
      // Explicit start with no flow or end logged: length unknown.
      p.end = null;
      p.length = null;
    } else {
      p.length = diffDays(p.start, p.end ?? p.start) + 1;
    }
  }

  // 4. Cycles between consecutive starts.
  const windows = profile.lifeEvents
    .filter((e) => e.excludeFromBaseline)
    .map((e) => ({ start: e.start, end: e.end ?? addDays(e.start, 365), label: e.type }));
  const trackedDates = sorted.filter((d) => d.count > 0).map((d) => d.date);

  const cycles: Cycle[] = [];
  for (let i = 0; i < periods.length - 1; i++) {
    const start = periods[i].start;
    const next = periods[i + 1].start;
    const c: Cycle = { index: i, start, end: addDays(next, -1), length: diffDays(start, next), period: periods[i] };
    const w = windows.find((w) => w.start <= c.end && w.end >= c.start);
    if (w) {
      c.excluded = 'life-event';
      c.excludedLabel = w.label;
    } else if (c.length > 100 && largestGap(trackedDates, start, next) > 60) {
      // A long cycle with no logging in the middle probably means untracked periods, not a real gap.
      c.excluded = 'untracked';
      c.excludedLabel = 'not tracked';
    }
    cycles.push(c);
  }

  const lastP = periods[periods.length - 1];
  const current = lastP && lastP.start <= todayISO ? { start: lastP.start, day: diffDays(lastP.start, todayISO) + 1, period: lastP } : null;

  return { periods, cycles, included: cycles.filter((c) => !c.excluded), bleeds, current };
}

function largestGap(dates: ISODate[], from: ISODate, to: ISODate): number {
  let prev = from;
  let gap = 0;
  for (const d of dates) {
    if (d <= from) continue;
    if (d >= to) break;
    gap = Math.max(gap, diffDays(prev, d));
    prev = d;
  }
  return Math.max(gap, diffDays(prev, to));
}
