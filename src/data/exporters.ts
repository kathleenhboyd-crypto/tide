import type { Analysis } from '../engine/analyze';
import { chipLabel } from '../content/catalog';
import type { AllData } from './store';
import { makeBackup } from './store';

export function download(filename: string, content: string | Blob, type = 'application/json') {
  const blob = typeof content === 'string' ? new Blob([content], { type }) : content;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const csvCell = (v: unknown) => {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\n');

export function backupJSON(data: AllData): string {
  return JSON.stringify(makeBackup(data), null, 1);
}

export function entriesCSV(data: AllData): string {
  return csv([
    ['date', 'logged_at', 'category', 'item', 'label', 'intensity', 'duration', 'part_of_day', 'value', 'note', 'source'],
    ...data.entries.map((e) => [e.date, e.at, e.group, e.key, chipLabel(e.group, e.key), e.intensity, e.duration, e.part, e.value, e.note, e.source]),
  ]);
}

export function cyclesCSV(a: Analysis): string {
  return csv([
    ['cycle_start', 'cycle_length_days', 'period_length_days', 'heaviest_flow_0to4', 'heavy_days', 'period_start_time', 'excluded_from_baseline'],
    ...a.model.cycles.map((c) => [c.start, c.length, c.period.length, c.period.maxFlow, c.period.heavyDays, c.period.startPart, c.excludedLabel ?? '']),
    ...(a.model.current ? [[a.model.current.start, '(current)', a.model.current.period.length, a.model.current.period.maxFlow, a.model.current.period.heavyDays, a.model.current.period.startPart, '']] : []),
  ]);
}

export function stamp() {
  return new Date().toISOString().slice(0, 10);
}
