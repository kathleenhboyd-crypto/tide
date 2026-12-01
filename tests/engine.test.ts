import { describe, expect, it } from 'vitest';
import type { AllData } from '../src/data/store';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../src/data/store';
import type { Entry, GroupId, Profile } from '../src/data/types';
import { analyze } from '../src/engine/analyze';
import { addDays } from '../src/engine/dates';
import { summarizeDays } from '../src/engine/days';
import { takenOn } from '../src/engine/meds';

let n = 0;
const e = (date: string, group: GroupId, key: string, extra: Partial<Entry> = {}): Entry => ({
  id: `e${n++}`,
  date,
  at: `${date}T12:00:00Z`,
  group,
  key,
  ...extra,
});

/** Periods of `plen` days starting at each cumulative cycle length. */
function history(start: string, lengths: number[], plen = 5): { entries: Entry[]; starts: string[] } {
  const entries: Entry[] = [];
  const starts: string[] = [];
  let d = start;
  for (const L of [...lengths, 0]) {
    starts.push(d);
    for (let i = 0; i < plen; i++) entries.push(e(addDays(d, i), 'flow', i < 2 ? 'heavy' : 'light', { source: 'clue' }));
    d = addDays(d, L);
    if (!L) break;
  }
  return { entries, starts };
}

const data = (entries: Entry[], profile: Partial<Profile> = {}): AllData => ({
  entries,
  meds: [],
  mrs: [],
  answers: [],
  profile: { ...DEFAULT_PROFILE, birthday: '1980-06-15', ...profile },
  settings: DEFAULT_SETTINGS,
});

describe('cycles and prediction', () => {
  it('regular 28-day cycles predict confidently', () => {
    const { entries, starts } = history('2026-01-01', Array(10).fill(28));
    const last = starts[starts.length - 1];
    const a = analyze(data(entries), addDays(last, 10));
    expect(a.model.cycles.length).toBe(10);
    expect(a.stats?.mean).toBe(28);
    expect(a.prediction?.date).toBe(addDays(last, 28));
    expect(a.prediction?.confidence).toBe('high');
    expect(a.prediction?.daysUntil).toBe(18);
    expect(a.phase?.phase).toBe('follicular');
    expect(a.accuracy?.meanError).toBe(0);
    expect(a.stats?.regularity.ok).toBe(true);
  });

  it('weights recent cycles more as cycles shorten', () => {
    const { entries, starts } = history('2025-01-01', [29, 29, 29, 28, 27, 26, 25, 25]);
    const a = analyze(data(entries), addDays(starts[starts.length - 1], 3));
    expect(a.prediction!.meanLength).toBeLessThan(27);
    expect(a.prediction!.meanLength).toBeGreaterThan(25);
  });

  it('flags the early transition when 7+ day swings recur', () => {
    const { entries, starts } = history('2025-01-01', [27, 35, 26, 34, 25, 28, 36]);
    const a = analyze(data(entries), addDays(starts[starts.length - 1], 2));
    expect(a.straw.stage).toBe('early-transition');
    expect(a.straw.markers[0].hit).toBe(true);
    expect(a.straw.markers[0].detail).toContain("cycles apart");
    expect(a.prediction?.confidence).not.toBe('high');
  });

  it('flags the late transition after a 70-day gap', () => {
    const { entries, starts } = history('2025-06-01', [28, 27, 70, 30]);
    const a = analyze(data(entries), addDays(starts[starts.length - 1], 2));
    expect(a.straw.stage).toBe('late-transition');
  });

  it('excludes a postpartum window from baseline', () => {
    const { entries, starts } = history('2021-06-01', [45, 50, 40, 28, 28, 28, 28]);
    const profile = { lifeEvents: [{ id: 'b', type: 'postpartum' as const, start: '2021-05-01', end: '2021-10-15', excludeFromBaseline: true }] };
    const a = analyze(data(entries, profile), addDays(starts[starts.length - 1], 1));
    expect(a.model.cycles.filter((c) => c.excluded === 'life-event').length).toBeGreaterThanOrEqual(2);
    expect(a.stats?.mean).toBeLessThan(33);
  });

  it('treats an explicit start today as an ongoing period', () => {
    const { entries } = history('2026-08-01', [29, 29, 29]);
    entries.push(e('2026-11-27', 'period', 'start', { part: 'night', note: 'woke-up' }));
    const a = analyze(data(entries), '2026-11-27');
    expect(a.lastPeriod?.start).toBe('2026-11-27');
    expect(a.lastPeriod?.ongoing).toBe(true);
    expect(a.phase?.phase).toBe('menstrual');
    expect(a.lastPeriod?.startPart).toBe('night');
  });

  it('does not turn mid-cycle spotting into a new period', () => {
    const { entries, starts } = history('2026-01-01', [28, 28, 28]);
    entries.push(e(addDays(starts[1], 12), 'flow', 'light'));
    const a = analyze(data(entries), addDays(starts[3], 1));
    expect(a.model.cycles.length).toBe(3);
    expect(a.model.bleeds.length).toBe(1);
  });
});

describe('daily rollups', () => {
  it('rolls several same-day mood taps into presence, peak, duration and parts of day', () => {
    const days = summarizeDays([
      e('2026-11-01', 'mind', 'anxious', { intensity: 1, duration: 'moment', part: 'morning' }),
      e('2026-11-01', 'mind', 'anxious', { intensity: 3, duration: 'hours', part: 'evening' }),
    ]);
    const s = days.get('2026-11-01')!.symptoms.get('mind:anxious')!;
    expect(s.peak).toBe(3);
    expect(s.duration).toBe('hours');
    expect(s.parts.sort()).toEqual(['evening', 'morning']);
    expect(s.count).toBe(2);
  });
});

describe('medications', () => {
  it('assumes regular meds are taken unless a miss is logged', () => {
    const m = { id: 'm1', name: 'Vitamin D', kind: 'supplement' as const, schedule: { type: 'daily' as const }, start: '2026-01-01', doses: [{ date: '2026-01-01', dose: '2000 IU' }] };
    expect(takenOn(m, '2026-11-01', [])).toBe(true);
    expect(takenOn(m, '2026-11-01', [e('2026-11-01', 'med', 'missed:m1')])).toBe(false);
    expect(takenOn(m, '2025-12-31', [])).toBe(false);
  });
});

describe('insights', () => {
  it('finds a late-luteal pattern and an early warning sign', () => {
    const { entries, starts } = history('2026-01-01', Array(8).fill(28));
    for (let i = 1; i < starts.length; i++) {
      for (let k = 4; k >= 1; k--) entries.push(e(addDays(starts[i], -k), 'pain', 'breasts', { intensity: 2 }));
      for (let k = 6; k <= 20; k += 2) entries.push(e(addDays(starts[i - 1], k), 'mind', 'calm'));
      entries.push(e(addDays(starts[i - 1], 10), 'sleep', 'poor'));
    }
    const last = starts[starts.length - 1];
    const a = analyze(data(entries), addDays(last, 24));
    expect(a.insights.insights.some((i) => i.id === 'pattern-pain:breasts')).toBe(true);
    expect(a.insights.signals[0]?.key).toBe('pain:breasts');
    // Logged on day 24: the signal should be active.
    const a2 = analyze(data([...entries, e(addDays(last, 23), 'pain', 'breasts')]), addDays(last, 24));
    expect(a2.insights.activeSignals.length).toBe(1);
  });

  it('compares prior-day exercise at period starts against the base rate', () => {
    const { entries, starts } = history('2026-01-01', Array(6).fill(28));
    entries.push(...starts.map((s) => e(s, 'period', 'start', { part: 'night' })));
    for (let d = '2026-01-01'; d < starts[starts.length - 1]; d = addDays(d, 1)) entries.push(e(d, 'exercise', 'run', { value: 30, intensity: 2 }));
    const a = analyze(data(entries), addDays(starts[starts.length - 1], 3));
    const t = a.insights.insights.find((i) => i.id === 'timing');
    expect(t).toBeTruthy();
    expect(t!.body).toContain('coincidence');
  });
});

describe('doctor flags', () => {
  it('flags long and heavy periods', () => {
    const { entries } = history('2026-06-01', [28, 28, 28], 10);
    entries.push(e('2026-08-25', 'clots', 'large'));
    const a = analyze(data(entries), '2026-09-01');
    const ids = a.flags.map((f) => f.id);
    expect(ids).toContain('long-period');
    expect(ids).toContain('heavy');
  });
});
