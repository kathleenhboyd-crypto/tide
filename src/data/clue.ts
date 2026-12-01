import type { Entry, GroupId } from './types';
import { uid } from '../engine/dates';

/**
 * Clue export importer. Clue has changed its export format over the years, so this parser is deliberately
 * tolerant: it accepts day-objects ({day, period, pain: [...]}) and measurement rows ({date, type, value}).
 * Anything it cannot map is kept as a note so nothing is lost.
 */

/** [group, key, extra]. 'skip' drops the option; keys starting with custom: become the user's own chips. */
type Map2 = [GroupId | 'skip', string, Partial<Entry>?];

const MAP: Record<string, Record<string, Map2>> = {
  period: { spotting: ['flow', 'spotting'], light: ['flow', 'light'], medium: ['flow', 'medium'], heavy: ['flow', 'heavy'], very_heavy: ['flow', 'flooding'] },
  spotting: { '*': ['flow', 'spotting'] },
  pain: {
    pain_free: ['skip', ''],
    leg: ['pain', 'custom:Leg pain'],
    vulvar: ['pain', 'custom:Vulvar pain'],
    joint: ['pain', 'joints'],
    cramps: ['pain', 'cramps'],
    period_cramps: ['pain', 'cramps'],
    headache: ['pain', 'headache'],
    migraine: ['pain', 'migraine'],
    ovulation: ['pain', 'ovulation'],
    ovulation_pain: ['pain', 'ovulation'],
    tender_breasts: ['pain', 'breasts'],
    breast_tenderness: ['pain', 'breasts'],
    lower_back: ['pain', 'back'],
    back_pain: ['pain', 'back'],
    joint_pain: ['pain', 'joints'],
    muscle_pain: ['pain', 'joints'],
    pelvic_pain: ['pain', 'pelvic'],
  },
  emotion: { happy: ['mind', 'happy'], sensitive: ['mind', 'tearful'], sad: ['mind', 'low'], pms: ['mind', 'irritable'], irritable: ['mind', 'irritable'], anxious: ['mind', 'anxious'], angry: ['mind', 'rage'] },
  emotions: {},
  mood: {},
  mental: { focused: ['mind', 'sharp'], distracted: ['mind', 'fog'], calm: ['mind', 'calm'], stressed: ['event', 'stress'], anxious: ['mind', 'anxious'], foggy: ['mind', 'fog'] },
  energy: { exhausted: ['energy', '1'], tired: ['energy', '2'], ok: ['energy', '3'], energetic: ['energy', '4'], energized: ['energy', '4'], fully_energized: ['energy', '5'], low_energy: ['energy', '2'], high_energy: ['energy', '4'] },
  sleep: {
    '0_3': ['sleep', 'poor', { value: 2 }],
    '3_6': ['sleep', 'okay', { value: 5 }],
    '6_9': ['sleep', 'great', { value: 7.5 }],
    '>9': ['sleep', 'great', { value: 9.5 }],
    '0_3_hours': ['sleep', 'poor', { value: 2 }],
    '3_6_hours': ['sleep', 'okay', { value: 5 }],
    '6_9_hours': ['sleep', 'great', { value: 7.5 }],
    more_than_9_hours: ['sleep', 'great', { value: 9.5 }],
    trouble_falling_asleep: ['sleep', 'falling-asleep'],
    woke_up_tired: ['sleep', 'woke-tired'],
    woke_up_refreshed: ['sleep', 'great'],
    restless: ['sleep', 'restless'],
    restless_sleep: ['sleep', 'restless'],
    vivid_dreams: ['sleep', 'vivid-dreams'],
    night_sweats: ['sleep', 'night-sweats'],
  },
  sex: {
    protected: ['sex', 'sex'],
    unprotected: ['sex', 'sex'],
    withdrawal: ['sex', 'sex'],
    sex: ['sex', 'sex'],
    high_sex_drive: ['sex', 'libido-high'],
    low_sex_drive: ['sex', 'libido-low'],
    high_drive: ['sex', 'libido-high'],
    low_drive: ['sex', 'libido-low'],
    masturbation: ['sex', 'libido-normal'],
    no_sex_today: ['skip', ''],
    orgasm: ['skip', ''],
    no_orgasm: ['skip', ''],
    sex_toys: ['skip', ''],
    fantasies: ['skip', ''],
  },
  skin: { ok: ['skin', 'clear'], good: ['skin', 'clear'], oily: ['skin', 'oily'], dry: ['skin', 'dry'], acne: ['skin', 'breakout'], breakout: ['skin', 'breakout'] },
  hair: { bad: ['skin', 'shedding'], dry: ['skin', 'shedding'], hair_loss: ['skin', 'shedding'] },
  digestion: { bloated: ['body', 'bloating'], gassy: ['body', 'bloating'], nauseated: ['body', 'nausea'], nauseous: ['body', 'nausea'], nausea: ['body', 'nausea'], vomiting: ['body', 'nausea'], great: ['skip', ''] },
  stool: { diarrhea: ['body', 'custom:Diarrhea'], constipation: ['body', 'custom:Constipation'], great: ['skip', ''], normal: ['skip', ''] },
  urine: { leaks_or_dribbles: ['body', 'bladder'], '*': ['body', 'bladder'] },
  cravings: { '*': ['body', 'cravings'] },
  craving: { '*': ['body', 'cravings'] },
  exercise: {
    running: ['exercise', 'run', { value: 30 }],
    cycling: ['exercise', 'cycle', { value: 30 }],
    yoga: ['exercise', 'yoga', { value: 30 }],
    swimming: ['exercise', 'swim', { value: 30 }],
    walking: ['exercise', 'walk', { value: 30 }],
    strength: ['exercise', 'strength', { value: 30 }],
    strength_training: ['exercise', 'strength', { value: 30 }],
    stretching: ['exercise', 'yoga', { value: 20 }],
    pilates: ['exercise', 'yoga', { value: 30 }],
    team_sports: ['exercise', 'sport', { value: 45 }],
    '*': ['exercise', 'sport', { value: 30 }],
  },
  ailment: { uti: ['sick', 'uti'], cold_flu_ailment: ['sick', 'cold'], cold_flu: ['sick', 'cold'], allergy_ailment: ['sick', 'allergies'], allergy: ['sick', 'allergies'], fever: ['sick', 'fever'], fever_ailment: ['sick', 'fever'] },
  ailments: {},
  hot_flashes: { '*': ['body', 'hot-flash'] },
  symptoms: { hot_flashes: ['body', 'hot-flash'], night_sweats: ['sleep', 'night-sweats'], brain_fog: ['mind', 'fog'], dizziness: ['body', 'dizzy'], palpitations: ['body', 'palpitations'], vaginal_dryness: ['sex', 'dryness'] },
  party: { drinks_party: ['event', 'alcohol'], hangover: ['event', 'alcohol'], drinks: ['event', 'alcohol'], alcohol: ['event', 'alcohol'], big_night: ['event', 'alcohol'] },
  social: { '*': ['skip', ''] },
  travel: { '*': ['event', 'travel'] },
  leisure: { travel: ['event', 'travel'], vacation: ['event', 'travel'], '*': ['skip', ''] },
  appointments: { '*': ['event', 'doctor'] },
  feelings: {
    fine: ['skip', ''],
    happy: ['mind', 'happy'],
    grateful: ['mind', 'happy'],
    excited: ['mind', 'happy'],
    confident: ['mind', 'sharp'],
    irritable: ['mind', 'irritable'],
    sensitive: ['mind', 'tearful'],
    sad: ['mind', 'low'],
    anxious: ['mind', 'anxious'],
    insecure: ['mind', 'custom:Insecure'],
    mood_swings: ['mind', 'mood-swings'],
    indifferent: ['mind', 'custom:Indifferent'],
    angry: ['mind', 'rage'],
    not_in_control: ['mind', 'overwhelmed'],
  },
  mind: {
    calm: ['mind', 'calm'],
    productive: ['mind', 'sharp'],
    focused: ['mind', 'sharp'],
    motivated: ['mind', 'sharp'],
    creative: ['mind', 'happy'],
    brain_fog: ['mind', 'fog'],
    forgetful: ['mind', 'fog'],
    distracted: ['mind', 'fog'],
    unmotivated: ['mind', 'unmotivated'],
    unproductive: ['mind', 'unmotivated'],
    stressed: ['event', 'stress'],
  },
  pms: { '*': ['mind', 'custom:PMS'] },
};
MAP.sleep_quality = MAP.sleep;
MAP.sex_life = MAP.sex;
MAP.partying = MAP.party;
MAP.social_life = MAP.social;
MAP.emotions = MAP.emotion;
MAP.mood = MAP.emotion;
MAP.ailments = MAP.ailment;
MAP.perimenopause = MAP.symptoms;

const SKIP = new Set(['day', 'date', 'id', 'created', 'updated', 'timestamp', 'source']);

const norm = (s: unknown) =>
  String(s)
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

function toDate(v: unknown): string | null {
  if (typeof v !== 'string' && typeof v !== 'number') return null;
  const s = String(v);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  const t = new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
  if (isNaN(t.getTime())) return null;
  return t.toISOString().slice(0, 10);
}

/** Pull option strings out of the many shapes Clue values take. */
function options(v: unknown): string[] {
  if (v === null || v === undefined || v === false) return [];
  if (v === true) return ['*'];
  if (typeof v === 'string') return [v];
  if (typeof v === 'number') return [String(v)];
  if (Array.isArray(v)) return v.flatMap(options);
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    for (const k of ['option', 'options', 'value', 'values', 'type', 'name', 'selected']) if (k in o) return options(o[k]);
    return Object.entries(o)
      .filter(([, x]) => x === true)
      .map(([k]) => k);
  }
  return [];
}

export interface ClueImport {
  entries: Entry[];
  days: number;
  from: string | null;
  to: string | null;
  periodDays: number;
  unmapped: Record<string, number>;
  weights: number;
  /** Chips created for Clue options Tide has no built-in chip for. */
  customChips: Partial<Record<GroupId, string[]>>;
}

interface Ctx {
  out: Entry[];
  unmapped: Record<string, number>;
  customs: Map<GroupId, Set<string>>;
  units: 'lb' | 'kg';
}

function num(raw: unknown, keys: string[]): number | null {
  if (raw && typeof raw === 'object') {
    for (const k of keys) {
      const v = (raw as Record<string, unknown>)[k];
      if (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v)))) return Number(v);
    }
  }
  return null;
}

const plainNum = (raw: unknown) => (typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' && !isNaN(Number(raw)) ? Number(raw) : null);

function mapOne(date: string, category: string, opt: string, raw: unknown, ctx: Ctx) {
  const { out, unmapped } = ctx;
  const cat = norm(category);
  const o = norm(opt);
  if (cat === 'weight' || cat === 'body_weight') {
    const kg = num(raw, ['kilograms', 'kg']);
    const lb = num(raw, ['pounds', 'lb', 'lbs']);
    const plain = plainNum(raw) ?? num(raw, ['value', 'weight']);
    let v: number | null = null;
    if (kg !== null) v = ctx.units === 'kg' ? kg : kg * 2.20462;
    else if (lb !== null) v = ctx.units === 'lb' ? lb : lb / 2.20462;
    else v = plain;
    if (v && v > 0) out.push(mk(date, 'weight', 'weight', { value: Math.round(v * 10) / 10 }));
    return;
  }
  if (cat === 'sleep_duration') {
    const minutes = num(raw, ['minutes']);
    const hours = num(raw, ['hours']);
    const h = minutes !== null ? minutes / 60 : hours;
    if (h && h > 0) out.push(mk(date, 'sleep', 'hours', { value: Math.round(h * 2) / 2 }));
    return;
  }
  if (cat === 'bbt' || cat === 'temperature' || cat === 'collection_method' || cat === 'tests' || cat === 'pill' || cat === 'birth_control') return;
  const table = MAP[cat];
  const m = table?.[o] ?? table?.['*'];
  if (m) {
    if (m[0] === 'skip') return;
    if (m[1].startsWith('custom:')) {
      const set = ctx.customs.get(m[0]) ?? new Set<string>();
      set.add(m[1].slice(7));
      ctx.customs.set(m[0], set);
    }
    out.push(mk(date, m[0], m[1], m[2]));
    return;
  }
  if (cat === 'medication' || cat === 'medications' || cat === 'supplements') {
    out.push(mk(date, 'note', 'clue', { note: `Medication: ${opt.replace(/_/g, ' ')}` }));
    return;
  }
  if (cat === 'note' || cat === 'notes' || cat === 'tags') {
    out.push(mk(date, 'note', 'clue', { note: String(opt) }));
    return;
  }
  const label = `${cat}: ${o}`;
  unmapped[label] = (unmapped[label] ?? 0) + 1;
  out.push(mk(date, 'note', 'clue', { note: `Clue ${cat.replace(/_/g, ' ')}: ${o.replace(/_/g, ' ')}` }));
}

function mk(date: string, group: GroupId, key: string, extra: Partial<Entry> = {}): Entry {
  return { id: uid(), date, at: `${date}T12:00:00.000Z`, group, key, source: 'clue', ...(extra as object) } as Entry;
}

export function parseClue(json: unknown, units: 'lb' | 'kg' = 'lb'): ClueImport {
  const out: Entry[] = [];
  const unmapped: Record<string, number> = {};
  const ctx: Ctx = { out, unmapped, customs: new Map(), units };
  let rows: unknown[] = [];
  if (Array.isArray(json)) rows = json;
  else if (json && typeof json === 'object') {
    const o = json as Record<string, unknown>;
    for (const k of ['data', 'measurements', 'days', 'tracking', 'entries', 'logs']) {
      if (Array.isArray(o[k])) {
        rows = o[k] as unknown[];
        break;
      }
    }
  }
  for (const r of rows) {
    if (!r || typeof r !== 'object') continue;
    const row = r as Record<string, unknown>;
    const date = toDate(row.day ?? row.date ?? row.timestamp);
    if (!date) continue;
    if (typeof row.type === 'string' && ('value' in row || 'option' in row)) {
      // Measurement row: { date, type, value }
      const raw = row.value ?? row.option;
      const opts = options(raw);
      for (const opt of opts.length ? opts : ['*']) mapOne(date, row.type, opt, raw, ctx);
      continue;
    }
    for (const [cat, v] of Object.entries(row)) {
      if (SKIP.has(cat)) continue;
      if (norm(cat) === 'weight') {
        mapOne(date, cat, '', v, ctx);
        continue;
      }
      for (const opt of options(v)) mapOne(date, cat, opt, v, ctx);
    }
  }
  // De-duplicate identical taps (exports sometimes repeat a value per sub-field).
  const seen = new Set<string>();
  const entries = out.filter((e) => {
    const k = `${e.date}|${e.group}|${e.key}|${e.note ?? ''}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const dates = [...new Set(entries.map((e) => e.date))].sort();
  return {
    entries,
    days: dates.length,
    from: dates[0] ?? null,
    to: dates[dates.length - 1] ?? null,
    periodDays: new Set(entries.filter((e) => e.group === 'flow' && e.key !== 'spotting').map((e) => e.date)).size,
    unmapped,
    weights: entries.filter((e) => e.group === 'weight').length,
    customChips: Object.fromEntries([...ctx.customs.entries()].map(([g, set]) => [g, [...set]])),
  };
}

/** Read a Clue export: plain JSON, or a (possibly password-protected) zip of JSON files. */
export async function readClueFile(file: File, password?: string): Promise<unknown[]> {
  const isZip = file.name.toLowerCase().endsWith('.zip') || file.type.includes('zip');
  if (!isZip) return [JSON.parse(await file.text())];
  const { ZipReader, BlobReader, TextWriter } = await import('@zip.js/zip.js');
  const reader = new ZipReader(new BlobReader(file), password ? { password } : {});
  const files = await reader.getEntries();
  const out: unknown[] = [];
  // Current Clue exports hold tracking in measurements.json alongside account files; use it when present.
  const tracking = files.filter((f) => /(^|\/)measurements\.json$/i.test(f.filename));
  for (const f of tracking.length ? tracking : files) {
    if (f.directory || !/\.(json|cluedata)$/i.test(f.filename) || !('getData' in f)) continue;
    const text = await (f as { getData: (w: InstanceType<typeof TextWriter>) => Promise<string> }).getData(new TextWriter());
    try {
      out.push(JSON.parse(text));
    } catch {
      /* skip non-JSON */
    }
  }
  await reader.close();
  return out;
}

export function mergeImports(parts: unknown[], units: 'lb' | 'kg' = 'lb'): ClueImport {
  const all = parts.map((p) => parseClue(p, units));
  const entries = all.flatMap((p) => p.entries);
  const dates = [...new Set(entries.map((e) => e.date))].sort();
  const unmapped: Record<string, number> = {};
  all.forEach((p) => Object.entries(p.unmapped).forEach(([k, v]) => (unmapped[k] = (unmapped[k] ?? 0) + v)));
  return {
    entries,
    days: dates.length,
    from: dates[0] ?? null,
    to: dates[dates.length - 1] ?? null,
    periodDays: new Set(entries.filter((e) => e.group === 'flow' && e.key !== 'spotting').map((e) => e.date)).size,
    unmapped,
    weights: entries.filter((e) => e.group === 'weight').length,
    customChips: all.reduce<Partial<Record<GroupId, string[]>>>((acc, p) => {
      for (const [g, list] of Object.entries(p.customChips) as [GroupId, string[]][]) acc[g] = [...new Set([...(acc[g] ?? []), ...list])];
      return acc;
    }, {}),
  };
}
