import type { AllData } from '../data/store';
import { chipLabel } from '../content/catalog';
import { mrsBand, mrsTotal } from '../screens/Checkin';
import type { Analysis } from '../engine/analyze';
import { addDays, fmtLong } from '../engine/dates';
import { doseOn } from '../engine/meds';
import { PHASE_NAME } from '../engine/predict';

/**
 * A plain-text summary of the user's data for Ask Claude and the analysis packet.
 * It holds patterns and statistics, not every raw tap, and the user can edit it before anything is sent.
 */
export function buildSummary(data: AllData, a: Analysis): string {
  const L: string[] = [];
  const p = data.profile;
  L.push(`# Tide summary (${fmtLong(a.today)})`);
  L.push('');
  L.push('## About me');
  if (a.age !== undefined) L.push(`- Age: ${a.age}`);
  for (const e of p.lifeEvents) L.push(`- ${e.type}${e.start ? ` around ${e.start.slice(0, 7)}` : ''}${e.end ? ` to ${e.end.slice(0, 7)}` : ''}${e.note ? `: ${e.note}` : ''}`);
  if (p.motherMenopauseAge) L.push(`- Mother's age at menopause: ${p.motherMenopauseAge}`);
  if (p.smoking) L.push(`- Smoking: ${p.smoking}`);
  if (p.context) L.push(`- Context: ${p.context}`);

  L.push('');
  L.push('## Right now');
  if (a.phase && a.prediction) {
    L.push(`- Cycle day ${a.phase.day}, ${PHASE_NAME[a.phase.phase]} phase (estimated)`);
    L.push(`- Next period predicted ${a.prediction.date} (range ${a.prediction.early} to ${a.prediction.late}), confidence ${a.prediction.confidence}`);
  }
  if (a.lastPeriod) L.push(`- Last period started ${a.lastPeriod.start}${a.lastPeriod.startPart ? ` (${a.lastPeriod.startPart === 'night' ? 'overnight' : a.lastPeriod.startPart})` : ''}`);
  if (a.accuracy) L.push(`- Prediction error over recent cycles: ±${a.accuracy.meanError.toFixed(1)} days`);

  if (a.stats) {
    const s = a.stats;
    L.push('');
    L.push(`## Cycle statistics (last ${s.n} cycles, excluding postpartum/untracked)`);
    L.push(`- Mean ${s.mean.toFixed(1)} days, median ${s.median}, SD ${s.sd.toFixed(1)}, range ${s.min} to ${s.max} (variation ${s.variation}, ${s.regularity.label.toLowerCase()})`);
    L.push(`- Average period length ${s.periodMean.toFixed(1)} days`);
  }
  L.push(`- STRAW+10 pattern: ${a.straw.label}. ${a.straw.markers.map((m) => `${m.title}: ${m.hit ? 'yes' : 'no'}`).join('; ')}`);
  if (a.yoy.thisYear && a.yoy.lastYear) L.push(`- Year over year: mean cycle ${a.yoy.lastYear.mean.toFixed(1)} → ${a.yoy.thisYear.mean.toFixed(1)} days; heavy days per period ${a.yoy.lastYear.heavy.toFixed(1)} → ${a.yoy.thisYear.heavy.toFixed(1)}`);

  L.push('');
  L.push('## Recent cycles (start, length, period days, heaviest flow 0-4, start time)');
  for (const c of a.model.cycles.slice(-12)) {
    L.push(`- ${c.start}: ${c.length}d, period ${c.period.length ?? '?'}d, flow ${c.period.maxFlow}${c.period.startPart ? `, ${c.period.startPart}` : ''}${c.excluded ? ` [excluded: ${c.excludedLabel}]` : ''}`);
  }

  const since = addDays(a.today, -90);
  const counts = new Map<string, number>();
  let tracked = 0;
  for (const d of a.days.values()) {
    if (d.date < since || !d.count) continue;
    tracked++;
    for (const k of d.symptoms.keys()) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  if (counts.size) {
    L.push('');
    L.push(`## Most logged in the last 90 days (${tracked} logged days)`);
    [...counts.entries()]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 18)
      .forEach(([k, n]) => {
        const [g, ...rest] = k.split(':');
        L.push(`- ${chipLabel(g, rest.join(':'))}: ${n} days`);
      });
  }

  const pats = a.insights.patterns.filter((x) => x.cycles >= 2).slice(0, 12);
  if (pats.length) {
    L.push('');
    L.push('## Symptom rates by phase (share of days: period / follicular / mid-cycle / early luteal / last 5 days)');
    for (const x of pats) L.push(`- ${x.label}: ${(['menstrual', 'follicular', 'ovulatory', 'early-luteal', 'late-luteal'] as const).map((b) => `${Math.round(x.rates[b] * 100)}%`).join(' / ')} (${x.cycles} cycles${x.key.startsWith('mind:') && x.durKnown >= 3 ? `, ${Math.round(x.lingering * 100)}% all-day` : ''})`);
  }

  const st = a.insights.startTimes;
  if (st.timed.length) {
    L.push('');
    L.push(`## Period start times: ${Object.entries(st.counts).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    L.push(`- Worked out the day before ${Math.round(st.exerciseBeforeRate * 100)}% of starts vs ${Math.round(st.baseExerciseRate * 100)}% of all days`);
  }

  if (data.meds.length) {
    L.push('');
    L.push('## Medications and supplements');
    for (const m of data.meds) L.push(`- ${m.name} ${doseOn(m, a.today) ?? ''} (${m.schedule.type}${m.schedule.type === 'asNeeded' ? '' : ' schedule'}), since ${m.start}${m.end ? `, stopped ${m.end}` : ''}${m.doses.length > 1 ? `; dose changes: ${m.doses.map((d) => `${d.date} ${d.dose}`).join(', ')}` : ''}`);
  }

  if (data.mrs.length) {
    L.push('');
    L.push('## Menopause Rating Scale (monthly)');
    for (const m of data.mrs.slice(-12)) L.push(`- ${m.date}: ${mrsTotal(m.scores)} (${mrsBand(mrsTotal(m.scores)).toLowerCase()}); items ${m.scores.join(',')}`);
  }

  const w = [...a.days.values()].filter((d) => d.weight).slice(-12);
  if (w.length) {
    L.push('');
    L.push(`## Weight (${data.profile.units}): ${w.map((d) => `${d.date} ${d.weight}`).join('; ')}`);
  }

  if (a.flags.length) {
    L.push('');
    L.push('## Doctor flags Tide raised');
    for (const f of a.flags) L.push(`- ${f.title} (${f.dates.slice(-4).join(', ')})`);
  }
  if (a.insights.insights.length) {
    L.push('');
    L.push("## Tide's own insights");
    for (const i of a.insights.insights) L.push(`- ${i.title}: ${i.body} [${i.basis}, ${i.confidence} confidence]`);
  }

  const notes = data.entries.filter((e) => e.group === 'note' && e.date >= addDays(a.today, -60) && e.source !== 'clue');
  if (notes.length) {
    L.push('');
    L.push('## Recent notes');
    for (const n of notes) L.push(`- ${n.date}: ${n.note}`);
  }
  return L.join('\n');
}
