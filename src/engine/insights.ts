import type { ISODate, Medication } from '../data/types';
import { ANALYZED_GROUPS, POSITIVE_KEYS, chipIcon, chipLabel } from '../content/catalog';
import type { Cycle, CycleModel } from './cycles';
import type { DaySummary } from './days';
import { addDays, diffDays, fmtShort } from './dates';
import { medChanges } from './meds';
import { phaseLayout, phaseOnDay, type Confidence } from './predict';

export type Bucket = 'menstrual' | 'follicular' | 'ovulatory' | 'early-luteal' | 'late-luteal';
export const BUCKET_LABEL: Record<Bucket, string> = {
  menstrual: 'during your period',
  follicular: 'in your follicular phase',
  ovulatory: 'around mid-cycle',
  'early-luteal': 'in your early luteal phase',
  'late-luteal': 'in the 5 days before your period',
};

export interface Insight {
  id: string;
  kind: 'pattern' | 'signal' | 'trend' | 'compare' | 'link' | 'timing' | 'steady' | 'gathering';
  title: string;
  body: string;
  basis: string;
  confidence: Confidence;
  icon: string;
  research?: string[];
}

export interface EarlySignal {
  key: string;
  label: string;
  share: number;
  cycles: number;
  minDays: number;
  maxDays: number;
}

export interface PatternTable {
  key: string;
  label: string;
  rates: Record<Bucket, number>;
  cycles: number;
  lingering: number;
  /** How many logged occurrences recorded a duration (Clue imports do not). */
  durKnown: number;
}

export interface InsightResult {
  insights: Insight[];
  signals: EarlySignal[];
  patterns: PatternTable[];
  activeSignals: { signal: EarlySignal; seen: ISODate }[];
  trackedCycles: number;
  startTimes: StartTimeAnalysis;
  /** Cycle-day x symptom matrix for the heatmap: rate per cycle day (1..35, aligned from the start). */
  heat: { key: string; label: string; byDay: number[] }[];
}

export interface StartTimeAnalysis {
  timed: { date: ISODate; part: string; wokeUp?: boolean; exerciseBefore: boolean; hardBefore: boolean }[];
  counts: Record<string, number>;
  baseExerciseRate: number;
  exerciseBeforeRate: number;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

function bucketFor(c: Cycle, date: ISODate): Bucket {
  const day = diffDays(c.start, date) + 1;
  if (c.length - day < 5) return 'late-luteal';
  const ph = phaseOnDay(phaseLayout(c.length, c.period.length ?? 5), day);
  if (ph === 'luteal') return 'early-luteal';
  return ph;
}

function isTracked(c: Cycle, days: Map<ISODate, DaySummary>): boolean {
  let n = 0;
  for (let d = c.start; d <= c.end; d = addDays(d, 1)) {
    const s = days.get(d);
    if (s && s.symptoms.size) n++;
  }
  return n >= 5;
}

function symptomKeys(days: Map<ISODate, DaySummary>): string[] {
  const keys = new Set<string>();
  for (const d of days.values())
    for (const k of d.symptoms.keys()) {
      const g = k.split(':')[0];
      if ((ANALYZED_GROUPS as string[]).includes(g) && !POSITIVE_KEYS.has(k)) keys.add(k);
    }
  return [...keys];
}

const labelOf = (k: string) => chipLabel(k.split(':')[0], k.split(':').slice(1).join(':'));
const iconOf = (k: string) => chipIcon(k.split(':')[0], k.split(':').slice(1).join(':'));

export function computeInsights(
  model: CycleModel,
  days: Map<ISODate, DaySummary>,
  meds: Medication[],
  todayISO: ISODate,
): InsightResult {
  const insights: Insight[] = [];
  const tracked = model.included.filter((c) => isTracked(c, days));
  const keys = symptomKeys(days);

  // ---------- Phase patterns ----------
  const buckets: Bucket[] = ['menstrual', 'follicular', 'ovulatory', 'early-luteal', 'late-luteal'];
  const patterns: PatternTable[] = [];
  for (const key of keys) {
    const tot: Record<string, number> = {};
    const hit: Record<string, number> = {};
    let cyclesWith = 0;
    let lingering = 0;
    let durKnown = 0;
    let hits = 0;
    for (const c of tracked) {
      let any = false;
      for (let d = c.start; d <= c.end; d = addDays(d, 1)) {
        // Only days with something logged count: an unlogged day is unknown, not symptom-free.
        if (!days.get(d)?.count) continue;
        const b = bucketFor(c, d);
        tot[b] = (tot[b] ?? 0) + 1;
        const s = days.get(d)?.symptoms.get(key);
        if (s) {
          hit[b] = (hit[b] ?? 0) + 1;
          any = true;
          hits++;
          if (s.duration) durKnown++;
          if (s.duration === 'day') lingering++;
        }
      }
      if (any) cyclesWith++;
    }
    if (!cyclesWith) continue;
    const rates = Object.fromEntries(buckets.map((b) => [b, tot[b] ? (hit[b] ?? 0) / tot[b] : 0])) as Record<Bucket, number>;
    patterns.push({ key, label: labelOf(key), rates, cycles: cyclesWith, lingering: durKnown ? lingering / durKnown : 0, durKnown });
  }

  const cyclical: { p: PatternTable; top: Bucket; ratio: number }[] = [];
  const steady: PatternTable[] = [];
  for (const p of patterns) {
    if (p.cycles < 3) continue;
    const sorted = buckets.map((b) => [b, p.rates[b]] as const).sort((a, b) => b[1] - a[1]);
    const [top, topRate] = sorted[0];
    const rest = sorted.slice(1).map((x) => x[1]);
    const restRate = rest.reduce((a, b) => a + b, 0) / rest.length;
    // Common symptoms need a 2x difference; occasional ones need a clearer 3x difference across at least 4 cycles.
    const strong = topRate >= 0.25 && topRate >= 2 * restRate + 0.05;
    const sparse = topRate >= 0.08 && topRate >= 3 * restRate + 0.02 && p.cycles >= 4;
    if ((strong || sparse) && p.key !== 'mind:custom:PMS') cyclical.push({ p, top, ratio: topRate / Math.max(restRate, 0.02) });
    else {
      const vals = buckets.map((b) => p.rates[b]);
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      if (avg >= 0.3 && Math.max(...vals) <= 1.6 * Math.min(...vals) + 0.05) steady.push(p);
    }
  }
  cyclical.sort((a, b) => b.ratio - a.ratio);
  for (const { p, top } of cyclical.slice(0, 5)) {
    const others = buckets.filter((b) => b !== top);
    const otherAvg = others.reduce((s, b) => s + p.rates[b], 0) / others.length;
    const brief = p.key.startsWith('mind:') && p.durKnown >= 3 ? (p.lingering < 0.35 ? ' It is usually brief rather than all-day.' : ' It often lasts most of the day.') : '';
    insights.push({
      id: `pattern-${p.key}`,
      kind: 'pattern',
      title: `${p.label}: mostly ${BUCKET_LABEL[top]}`,
      body: `On days you logged, it showed up ${pct(p.rates[top])} of the time ${BUCKET_LABEL[top]}, compared with ${pct(otherAvg)} at other times.${brief} A pattern tied to your cycle points toward hormonal shifts as a likely driver.`,
      basis: `${plural(p.cycles, 'cycle')} with this symptom, ${plural(tracked.length, 'tracked cycle')}`,
      confidence: p.cycles >= 6 ? 'high' : p.cycles >= 4 ? 'medium' : 'low',
      icon: iconOf(p.key),
      research: ['luteal-symptoms'],
    });
  }
  if (steady.length) {
    insights.push({
      id: 'steady',
      kind: 'steady',
      title: `Not following your cycle: ${steady.map((s) => s.label.toLowerCase()).join(', ')}`,
      body: 'These show up at a similar rate across your whole cycle. Symptoms that do not track your hormones are worth looking at from other angles too: sleep, stress, thyroid, iron, medications, or a steady perimenopausal shift.',
      basis: plural(tracked.length, 'tracked cycle'),
      confidence: tracked.length >= 5 ? 'medium' : 'low',
      icon: 'waves',
      research: ['lookalikes'],
    });
  }

  // ---------- Early signals ----------
  const signals: EarlySignal[] = [];
  for (const key of keys) {
    const usable = tracked.filter((c) => c.length >= 18);
    if (usable.length < 4) continue;
    const offsets: number[] = [];
    let winHits = 0;
    let winDays = 0;
    let baseHits = 0;
    let baseDays = 0;
    for (const c of usable) {
      const next = addDays(c.end, 1);
      let first = 0;
      for (let k = 7; k >= 1; k--) {
        if (!days.get(addDays(next, -k))?.count) continue;
        winDays++;
        if (days.get(addDays(next, -k))?.symptoms.has(key)) {
          winHits++;
          if (!first) first = k;
        }
      }
      if (first) offsets.push(first);
      for (let d = addDays(c.start, (c.period.length ?? 5) + 1); d <= addDays(c.end, -8); d = addDays(d, 1)) {
        if (!days.get(d)?.count) continue;
        baseDays++;
        if (days.get(d)?.symptoms.has(key)) baseHits++;
      }
    }
    const share = offsets.length / usable.length;
    const winRate = winHits / Math.max(1, winDays);
    const baseRate = baseHits / Math.max(1, baseDays);
    if (share >= 0.6 && winRate >= 2 * baseRate + 0.05) {
      offsets.sort((a, b) => a - b);
      const lo = offsets[Math.floor(offsets.length * 0.2)];
      const hi = offsets[Math.ceil(offsets.length * 0.8) - 1];
      signals.push({ key, label: labelOf(key), share, cycles: usable.length, minDays: Math.min(lo, hi), maxDays: Math.max(lo, hi) });
    }
  }
  signals.sort((a, b) => b.share - a.share);
  for (const s of signals.slice(0, 3)) {
    insights.push({
      id: `signal-${s.key}`,
      kind: 'signal',
      title: `${s.label} is one of your early warning signs`,
      body: `It showed up before your period in ${Math.round(s.share * s.cycles)} of your last ${s.cycles} cycles, usually ${s.minDays === s.maxDays ? `${s.minDays} days` : `${s.minDays} to ${s.maxDays} days`} ahead. When it appears late in your cycle, Tide uses it to sharpen the countdown.`,
      basis: plural(s.cycles, 'cycle'),
      confidence: s.cycles >= 6 && s.share >= 0.75 ? 'high' : 'medium',
      icon: iconOf(s.key),
    });
  }
  const activeSignals: { signal: EarlySignal; seen: ISODate }[] = [];
  if (model.current && !model.current.period.ongoing && model.current.day >= 10) {
    for (const s of signals) {
      for (let k = 0; k < 3; k++) {
        const d = addDays(todayISO, -k);
        if (d >= model.current.start && days.get(d)?.symptoms.has(s.key)) {
          activeSignals.push({ signal: s, seen: d });
          break;
        }
      }
    }
  }

  // ---------- Trends: last 90 days vs the 90 before ----------
  const trackedDays = (from: ISODate, to: ISODate) => [...days.values()].filter((d) => d.date >= from && d.date < to && d.count > 0);
  const recent = trackedDays(addDays(todayISO, -90), addDays(todayISO, 1));
  const prior = trackedDays(addDays(todayISO, -180), addDays(todayISO, -90));
  if (recent.length >= 30 && prior.length >= 30) {
    for (const key of ['body:hot-flash', 'sleep:night-sweats', 'sleep:3am', 'mind:fog', 'mind:anxious', 'mind:irritable', 'mind:low', 'pain:joints', 'pain:migraine', 'body:palpitations', 'sleep:poor']) {
      const a = recent.filter((d) => d.symptoms.has(key)).length;
      const b = prior.filter((d) => d.symptoms.has(key)).length;
      const ra = a / recent.length;
      const rb = b / prior.length;
      if (a - b >= 3 && ra >= 1.5 * rb) {
        insights.push({
          id: `trend-up-${key}`,
          kind: 'trend',
          title: `${labelOf(key)} is becoming more frequent`,
          body: `${plural(a, 'day')} in the last 3 months, up from ${b} in the 3 months before. Gradual increases like this are how perimenopausal changes usually show up: slowly, then noticeably.`,
          basis: `${recent.length + prior.length} logged days`,
          confidence: a + b >= 12 ? 'medium' : 'low',
          icon: iconOf(key),
          research: key.includes('hot') || key.includes('sweats') ? ['vasomotor'] : key.includes('sleep') || key.includes('3am') ? ['sleep'] : undefined,
        });
      } else if (b - a >= 3 && ra <= rb / 1.5) {
        insights.push({
          id: `trend-down-${key}`,
          kind: 'trend',
          title: `${labelOf(key)} is easing`,
          body: `${plural(a, 'day')} in the last 3 months, down from ${b} the 3 months before. Worth noting what changed: sleep, stress, training, a medication or the season.`,
          basis: `${recent.length + prior.length} logged days`,
          confidence: 'low',
          icon: iconOf(key),
        });
      }
    }
  }

  // ---------- Cycle length trend ----------
  const inc = model.included;
  if (inc.length >= 8) {
    const last = inc.slice(-6);
    const before = inc.slice(-12, -6);
    const ma = last.reduce((s, c) => s + c.length, 0) / last.length;
    const mb = before.reduce((s, c) => s + c.length, 0) / before.length;
    if (Math.abs(ma - mb) >= 2) {
      const shorter = ma < mb;
      insights.push({
        id: 'length-trend',
        kind: 'trend',
        title: `Your cycles have ${shorter ? 'shortened' : 'lengthened'} by about ${Math.round(Math.abs(ma - mb))} days`,
        body: shorter
          ? `Your last ${last.length} cycles averaged ${ma.toFixed(1)} days, compared with ${mb.toFixed(1)} before. Slightly shorter cycles are one of the earliest and most common changes in the late reproductive years, as the follicular phase speeds up.`
          : `Your last ${last.length} cycles averaged ${ma.toFixed(1)} days, compared with ${mb.toFixed(1)} before. Longer cycles can follow skipped ovulation, stress, illness, heavy training, or the early menopausal transition.`,
        basis: plural(last.length + before.length, 'cycle'),
        confidence: 'medium',
        icon: 'chart',
        research: ['cycle-shortening'],
      });
    }
  }

  // ---------- Before and after: vaccines, illness, stress ----------
  const baselineFor = (c: Cycle) => {
    const prev = inc.filter((x) => x.start < c.start).slice(-6);
    if (prev.length < 2) return null;
    const lens = prev.map((x) => x.length).sort((a, b) => a - b);
    return lens[Math.floor(lens.length / 2)];
  };
  const eventCycles = (key: string) =>
    inc
      .map((c) => {
        let first: ISODate | null = null;
        for (let d = c.start; d <= c.end; d = addDays(d, 1)) if (days.get(d)?.symptoms.has(key)) { first = d; break; }
        return first ? { c, date: first } : null;
      })
      .filter(Boolean) as { c: Cycle; date: ISODate }[];

  const vacc = eventCycles('event:vaccine');
  if (vacc.length) {
    const rows = vacc
      .map(({ c, date }) => ({ c, date, base: baselineFor(c) }))
      .filter((r) => r.base !== null) as { c: Cycle; date: ISODate; base: number }[];
    if (rows.length) {
      const deltas = rows.map((r) => r.c.length - r.base);
      const avg = deltas.reduce((a, b) => a + b, 0) / deltas.length;
      insights.push({
        id: 'vaccine',
        kind: 'compare',
        title: 'Vaccinations and your cycle',
        body: `${rows.map((r) => `After the vaccine on ${fmtShort(r.date)}, that cycle ran ${r.c.length} days (${r.c.length - r.base >= 0 ? '+' : ''}${r.c.length - r.base} vs. your usual ${r.base})`).join('. ')}. On average: ${avg >= 0 ? '+' : ''}${avg.toFixed(1)} days. Large studies found COVID vaccines lengthened the next cycle by less than a day on average, returning to normal the cycle after.`,
        basis: plural(rows.length, 'vaccinated cycle'),
        confidence: rows.length >= 3 ? 'medium' : 'low',
        icon: 'syringe',
        research: ['vaccines'],
      });
    }
  }

  for (const [key, label, icon] of [
    ['sick', 'illness', 'thermo'],
    ['event:stress', 'high stress', 'waves'],
  ] as const) {
    const rows = (key === 'sick'
      ? inc
          .map((c) => {
            for (let d = c.start; d <= addDays(c.start, 16) && d <= c.end; d = addDays(d, 1)) {
              const s = days.get(d);
              if (s && [...s.symptoms.keys()].some((k) => k.startsWith('sick:'))) return { c, date: d };
            }
            return null;
          })
          .filter(Boolean)
      : eventCycles(key)) as { c: Cycle; date: ISODate }[];
    const withBase = rows.map((r) => ({ ...r, base: baselineFor(r.c) })).filter((r) => r.base !== null) as { c: Cycle; date: ISODate; base: number }[];
    if (withBase.length >= 2) {
      const avg = withBase.reduce((s, r) => s + (r.c.length - r.base), 0) / withBase.length;
      if (Math.abs(avg) >= 1.5) {
        insights.push({
          id: `compare-${key}`,
          kind: 'compare',
          title: `Cycles with ${label} ran ${avg > 0 ? 'longer' : 'shorter'}`,
          body: `In ${plural(withBase.length, 'cycle')} where you logged ${label}${key === 'sick' ? ' in the first half' : ''}, the cycle was ${Math.abs(avg).toFixed(1)} days ${avg > 0 ? 'longer' : 'shorter'} than your usual on average. Illness and stress in the first half of a cycle can delay ovulation, which pushes the period later.`,
          basis: plural(withBase.length, 'cycle'),
          confidence: withBase.length >= 4 ? 'medium' : 'low',
          icon,
          research: ['stress-illness'],
        });
      }
    }
  }

  // ---------- Exercise load vs cycle length ----------
  const exCycles = tracked
    .map((c) => {
      let min = 0;
      let hard = 0;
      for (let d = c.start; d <= addDays(c.start, 13) && d <= c.end; d = addDays(d, 1)) {
        const s = days.get(d);
        if (s) {
          min += s.exerciseMin;
          if (s.exerciseHard) hard++;
        }
      }
      return { c, min, hard };
    })
    .filter((x) => x.min > 0);
  if (exCycles.length >= 6) {
    const sorted = [...exCycles].sort((a, b) => a.min - b.min);
    const lo = sorted.slice(0, Math.floor(sorted.length / 2));
    const hi = sorted.slice(Math.ceil(sorted.length / 2));
    const ml = lo.reduce((s, x) => s + x.c.length, 0) / lo.length;
    const mh = hi.reduce((s, x) => s + x.c.length, 0) / hi.length;
    const diff = mh - ml;
    insights.push({
      id: 'exercise-length',
      kind: 'compare',
      title: Math.abs(diff) >= 2 ? `Heavier training months, ${diff > 0 ? 'longer' : 'shorter'} cycles` : 'Training load and cycle length: no clear link yet',
      body:
        Math.abs(diff) >= 2
          ? `When you trained more in the first two weeks of a cycle, that cycle averaged ${mh.toFixed(1)} days, versus ${ml.toFixed(1)} in lighter cycles. High training without enough fuel can delay ovulation; it is worth checking that you eat enough on big training weeks.`
          : `Your busier and lighter training cycles were within ${Math.abs(diff).toFixed(1)} days of each other. Tide keeps watching as more cycles come in.`,
      basis: plural(exCycles.length, 'cycle'),
      confidence: exCycles.length >= 10 ? 'medium' : 'low',
      icon: 'run',
      research: ['exercise'],
    });
  }

  // ---------- Links between things (same night to next day) ----------
  const allDays = [...days.values()].filter((d) => d.count > 0);
  const pairs: [string, string, number, string][] = [
    ['sleep:night-sweats', 'mind:low', 1, 'low mood the next day'],
    ['sleep:night-sweats', 'mind:fog', 1, 'brain fog the next day'],
    ['sleep:night-sweats', 'mind:irritable', 1, 'irritability the next day'],
    ['sleep:poor', 'mind:anxious', 1, 'anxiety the next day'],
    ['sleep:poor', 'mind:fog', 1, 'brain fog the next day'],
    ['sleep:3am', 'mind:fog', 0, 'brain fog the same day'],
    ['event:alcohol', 'sleep:night-sweats', 1, 'night sweats that night'],
    ['event:alcohol', 'sleep:3am', 1, '3am waking that night'],
    ['event:alcohol', 'body:hot-flash', 1, 'hot flashes the next day'],
    ['event:stress', 'pain:headache', 0, 'headaches the same day'],
    ['event:caffeine', 'body:palpitations', 0, 'palpitations the same day'],
  ];
  for (const [a, b, lag, phrase] of pairs) {
    let nA = 0;
    let bGivenA = 0;
    let nNot = 0;
    let bGivenNot = 0;
    for (const d of allDays) {
      const t = days.get(addDays(d.date, lag));
      if (!t || t.count === 0) continue;
      if (d.symptoms.has(a)) {
        nA++;
        if (t.symptoms.has(b)) bGivenA++;
      } else {
        nNot++;
        if (t.symptoms.has(b)) bGivenNot++;
      }
    }
    if (nA < 5 || nNot < 10) continue;
    const p1 = bGivenA / nA;
    const p0 = bGivenNot / nNot;
    if (p1 >= 0.3 && p1 >= 2 * p0) {
      insights.push({
        id: `link-${a}-${b}`,
        kind: 'link',
        title: `${labelOf(a)} and ${phrase}`,
        body: `After ${labelOf(a).toLowerCase()}, you logged ${phrase.replace(/ (the next day|the same day|that night)$/, '')} ${pct(p1)} of the time, compared with ${pct(p0)} otherwise${p0 > 0 ? ` (${(p1 / p0).toFixed(1)}x)` : ''}. This is a link, not proof of cause, but it suggests where to focus.`,
        basis: `${nA} times`,
        confidence: nA >= 12 ? 'medium' : 'low',
        icon: iconOf(a),
      });
    }
  }

  // ---------- When periods start ----------
  const timedPeriods = model.periods.filter((p) => p.startPart);
  const exDays = allDays.filter((d) => d.exerciseMin > 0).length;
  const baseExerciseRate = allDays.length ? exDays / allDays.length : 0;
  const timed = timedPeriods.map((p) => {
    const prev = days.get(addDays(p.start, -1));
    const same = days.get(p.start);
    // An overnight or morning start follows "yesterday's" workout; a later start can follow same-day exercise too.
    const early = p.startPart === 'night' || p.startPart === 'morning';
    const ex = !!(prev && prev.exerciseMin > 0) || (!early && !!(same && same.exerciseMin > 0));
    const hard = !!(prev && prev.exerciseHard) || (!early && !!(same && same.exerciseHard));
    return { date: p.start, part: p.startPart as string, wokeUp: p.wokeUp, exerciseBefore: ex, hardBefore: hard };
  });
  const counts: Record<string, number> = { night: 0, morning: 0, afternoon: 0, evening: 0 };
  timed.forEach((t) => counts[t.part]++);
  const exerciseBeforeRate = timed.length ? timed.filter((t) => t.exerciseBefore).length / timed.length : 0;
  if (timed.length < 4) {
    insights.push({
      id: 'timing-gathering',
      kind: 'gathering',
      title: 'Night or day: your period start-time experiment',
      body: timed.length
        ? `${plural(timed.length, 'start')} timed so far (${Object.entries(counts).filter(([, v]) => v).map(([k, v]) => `${v} ${k === 'night' ? 'overnight' : k}`).join(', ')}). After 4, Tide compares workouts, sleep and alcohol before each start against your usual days.`
        : 'Choose overnight, morning, afternoon or evening when you tap Period started. After 4 starts, Tide looks for what tends to come before them.',
      basis: `${timed.length} of 4`,
      confidence: 'low',
      icon: 'clock',
      research: ['onset-timing'],
    });
  } else {
    const overnight = counts.night;
    const exDiff = exerciseBeforeRate - baseExerciseRate;
    insights.push({
      id: 'timing',
      kind: 'timing',
      title: `${overnight} of your last ${timed.length} periods started overnight`,
      body:
        `You worked out the day before ${pct(exerciseBeforeRate)} of period starts, and on ${pct(baseExerciseRate)} of days overall. ` +
        (Math.abs(exDiff) < 0.2
          ? 'That is close to your normal rate, so so far a workout the day before looks like coincidence rather than a trigger.'
          : exDiff > 0
            ? 'That is noticeably higher than your normal rate. It is an early hint worth watching; it may also reflect that you feel better and move more just before a period.'
            : 'You actually tend to work out less right before a period starts, which may reflect pre-period fatigue.'),
      basis: plural(timed.length, 'timed start'),
      confidence: timed.length >= 8 ? 'medium' : 'low',
      icon: 'clock',
      research: ['onset-timing'],
    });
  }

  // ---------- Weight ----------
  const weights = allDays.filter((d) => d.weight).map((d) => ({ date: d.date, w: d.weight as number }));
  if (weights.length >= 4) {
    const avgIn = (from: ISODate, to: ISODate) => {
      const xs = weights.filter((x) => x.date >= from && x.date <= to);
      return xs.length ? xs.reduce((s, x) => s + x.w, 0) / xs.length : null;
    };
    const now = avgIn(addDays(todayISO, -28), todayISO);
    const then = avgIn(addDays(todayISO, -120), addDays(todayISO, -60));
    if (now !== null && then !== null && Math.abs(now - then) >= 3) {
      insights.push({
        id: 'weight',
        kind: 'trend',
        title: `Weight ${now > then ? 'up' : 'down'} about ${Math.abs(now - then).toFixed(0)} over 3 months`,
        body:
          now > then
            ? 'Weight tends to rise steadily through midlife. SWAN found that during the transition fat gain speeds up and muscle starts to decline even when weight changes little, so strength training and protein matter more now.'
            : 'Worth noting alongside appetite, training, stress and sleep.',
        basis: `${weights.length} weigh-ins`,
        confidence: 'low',
        icon: 'scale',
        research: ['weight'],
      });
    }
  }

  // ---------- Medication changes ----------
  for (const ch of medChanges(meds)) {
    if (ch.date < addDays(todayISO, -730)) continue;
    const before = inc.filter((c) => c.end < ch.date).slice(-3);
    const after = inc.filter((c) => c.start >= ch.date).slice(0, 3);
    if (before.length >= 2 && after.length >= 2) {
      const mb = before.reduce((s, c) => s + c.length, 0) / before.length;
      const ma = after.reduce((s, c) => s + c.length, 0) / after.length;
      insights.push({
        id: `med-${ch.med.id}-${ch.date}`,
        kind: 'compare',
        title: `${ch.what}: before and after`,
        body: `Cycles averaged ${mb.toFixed(1)} days before (${fmtShort(ch.date)}) and ${ma.toFixed(1)} after. ${Math.abs(ma - mb) >= 2 ? 'That is a meaningful shift worth mentioning to whoever prescribed it.' : 'No meaningful change in cycle length.'}`,
        basis: plural(before.length + after.length, 'cycle'),
        confidence: 'low',
        icon: 'pill',
      });
    }
  }

  if (tracked.length < 3) {
    insights.unshift({
      id: 'gathering',
      kind: 'gathering',
      title: 'Patterns unlock as you log',
      body: `Tide needs about 3 cycles with symptoms logged to spot phase patterns and early warning signs (${tracked.length} so far). Your imported history already powers the cycle statistics.`,
      basis: `${tracked.length} of 3`,
      confidence: 'low',
      icon: 'sparkle',
    });
  }

  // ---------- Heatmap ----------
  const heatKeys = [...cyclical.map((c) => c.p), ...patterns.filter((p) => !cyclical.some((c) => c.p.key === p.key))]
    .filter((p) => p.cycles >= 2)
    .slice(0, 10);
  const heat = heatKeys.map((p) => {
    const byDay: number[] = [];
    for (let day = 1; day <= 35; day++) {
      let n = 0;
      let h = 0;
      for (const c of tracked) {
        if (day > c.length || !days.get(addDays(c.start, day - 1))?.count) continue;
        n++;
        if (days.get(addDays(c.start, day - 1))?.symptoms.has(p.key)) h++;
      }
      byDay.push(n ? h / n : -1);
    }
    return { key: p.key, label: p.label, byDay };
  });

  return {
    insights,
    signals,
    patterns,
    activeSignals,
    trackedCycles: tracked.length,
    startTimes: { timed, counts, baseExerciseRate, exerciseBeforeRate },
    heat,
  };
}

/** What you usually notice in a phase: top logged symptoms by rate. */
export function usualIn(patterns: PatternTable[], bucket: Bucket, n = 3): { label: string; rate: number; key: string }[] {
  // Symptoms that are more common in this phase than the rest of your cycle, not just common overall.
  const elsewhere = (p: PatternTable) => {
    const others = (Object.keys(p.rates) as Bucket[]).filter((b) => b !== bucket);
    return others.reduce((s, b) => s + p.rates[b], 0) / others.length;
  };
  return patterns
    .filter((p) => p.cycles >= 3 && p.rates[bucket] >= 0.08 && p.rates[bucket] >= 1.5 * elsewhere(p))
    .sort((a, b) => b.rates[bucket] - elsewhere(b) - (a.rates[bucket] - elsewhere(a)))
    .slice(0, n)
    .map((p) => ({ label: p.label, rate: p.rates[bucket], key: p.key }));
}
