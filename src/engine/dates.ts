import type { DayPart, ISODate } from '../data/types';

const MS_DAY = 86_400_000;

export function toISO(d: Date): ISODate {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today(): ISODate {
  return toISO(new Date());
}

/** Parse YYYY-MM-DD as a UTC midnight timestamp so day arithmetic ignores DST. */
function utc(d: ISODate): number {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day);
}

export function addDays(d: ISODate, n: number): ISODate {
  const t = new Date(utc(d) + n * MS_DAY);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** Whole days from a to b (b - a). */
export function diffDays(a: ISODate, b: ISODate): number {
  return Math.round((utc(b) - utc(a)) / MS_DAY);
}

export function weekday(d: ISODate): number {
  return new Date(utc(d)).getUTCDay();
}

export function partOfDay(date = new Date()): DayPart {
  const h = date.getHours();
  if (h < 5) return 'night';
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  if (h < 22) return 'evening';
  return 'night';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function fmtShort(d: ISODate): string {
  const [, m, day] = d.split('-').map(Number);
  return `${MONTHS[m - 1]} ${day}`;
}

export function fmtLong(d: ISODate): string {
  const [y, m, day] = d.split('-').map(Number);
  return `${MONTHS[m - 1]} ${day}, ${y}`;
}

export function fmtWeekday(d: ISODate): string {
  return `${WEEKDAYS[weekday(d)]}, ${fmtShort(d)}`;
}

export function monthName(m: number): string {
  return MONTHS_LONG[m];
}

export function monthShort(m: number): string {
  return MONTHS[m];
}

export function fmtRange(a: ISODate, b: ISODate): string {
  if (a === b) return fmtShort(a);
  const [, ma] = a.split('-').map(Number);
  const [, mb, db] = b.split('-').map(Number);
  return ma === mb ? `${fmtShort(a)} to ${db}` : `${fmtShort(a)} to ${MONTHS[mb - 1]} ${db}`;
}

export function ageOn(birthday: ISODate | undefined, on: ISODate): number | undefined {
  if (!birthday) return undefined;
  const [by, bm, bd] = birthday.split('-').map(Number);
  const [y, m, d] = on.split('-').map(Number);
  let age = y - by;
  if (m < bm || (m === bm && d < bd)) age--;
  return age;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
