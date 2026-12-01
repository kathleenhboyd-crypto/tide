import type { Entry, ISODate, Medication } from '../data/types';
import { weekday } from './dates';

export function scheduledOn(m: Medication, d: ISODate): boolean {
  if (d < m.start || (m.end && d > m.end)) return false;
  switch (m.schedule.type) {
    case 'daily':
      return true;
    case 'weekly':
      return weekday(d) === m.schedule.weekday;
    case 'days':
      return m.schedule.weekdays.includes(weekday(d));
    case 'asNeeded':
      return false;
  }
}

export function doseOn(m: Medication, d: ISODate): string | undefined {
  let dose: string | undefined;
  for (const x of m.doses) if (x.date <= d) dose = x.dose;
  return dose ?? m.doses[0]?.dose;
}

/** Regular meds are assumed taken unless a missed dose is logged. As-needed meds count only when logged. */
export function takenOn(m: Medication, d: ISODate, entries: Entry[]): boolean {
  const forDay = entries.filter((e) => e.group === 'med' && e.date === d);
  if (m.schedule.type === 'asNeeded') return forDay.some((e) => e.key === `took:${m.id}`);
  return scheduledOn(m, d) && !forDay.some((e) => e.key === `missed:${m.id}`);
}

/** Dates when something changed: started, stopped, or the dose changed. */
export function medChanges(meds: Medication[]): { date: ISODate; med: Medication; what: string }[] {
  const out: { date: ISODate; med: Medication; what: string }[] = [];
  for (const m of meds) {
    if (m.schedule.type === 'asNeeded') continue;
    out.push({ date: m.start, med: m, what: `Started ${m.name}` });
    m.doses.slice(1).forEach((d) => out.push({ date: d.date, med: m, what: `${m.name} changed to ${d.dose}` }));
    if (m.end) out.push({ date: m.end, med: m, what: `Stopped ${m.name}` });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
