import type { GroupId } from '../data/types';

export interface Chip {
  key: string;
  label: string;
  icon: string;
}

export interface Group {
  id: GroupId;
  title: string;
  icon: string;
  /** What a tap asks next. */
  detail?: 'intensity' | 'intensity+duration' | 'minutes+effort' | 'number' | 'none';
  /** Only one chip per day (replaces earlier choice), like energy level or flow. */
  single?: boolean;
  /** A fixed scale: no custom chips. */
  noOther?: boolean;
  chips: Chip[];
  hint?: string;
}

export const GROUPS: Group[] = [
  {
    id: 'flow',
    title: 'Bleeding',
    icon: 'drop',
    single: true,
    noOther: true,
    chips: [
      { key: 'spotting', label: 'Spotting', icon: 'dot' },
      { key: 'light', label: 'Light', icon: 'drop1' },
      { key: 'medium', label: 'Medium', icon: 'drop2' },
      { key: 'heavy', label: 'Heavy', icon: 'drop3' },
      { key: 'flooding', label: 'Flooding', icon: 'wave' },
    ],
  },
  {
    id: 'clots',
    title: 'Clots and leaks',
    icon: 'circle',
    chips: [
      { key: 'small', label: 'Small clots', icon: 'dot' },
      { key: 'large', label: 'Clots larger than a quarter', icon: 'circle' },
      { key: 'leak', label: 'Leaked through', icon: 'alert' },
      { key: 'hourly', label: 'Soaked within 1 to 2 hours', icon: 'clock' },
      { key: 'between', label: 'Bleeding between periods', icon: 'between' },
      { key: 'after-sex', label: 'Bleeding after sex', icon: 'heart' },
    ],
  },
  {
    id: 'pain',
    title: 'Pain',
    icon: 'bolt',
    detail: 'intensity',
    chips: [
      { key: 'cramps', label: 'Cramps', icon: 'cramp' },
      { key: 'back', label: 'Lower back', icon: 'back' },
      { key: 'headache', label: 'Headache', icon: 'head' },
      { key: 'migraine', label: 'Migraine', icon: 'migraine' },
      { key: 'breasts', label: 'Breast tenderness', icon: 'breast' },
      { key: 'joints', label: 'Joint or muscle aches', icon: 'joint' },
      { key: 'pelvic', label: 'Pelvic pain', icon: 'pelvic' },
      { key: 'ovulation', label: 'Mid-cycle twinge', icon: 'spark' },
    ],
  },
  {
    id: 'energy',
    title: 'Energy',
    icon: 'battery',
    single: true,
    noOther: true,
    hint: 'Your overall energy today. Log a dip separately below if it came and went.',
    chips: [
      { key: '1', label: 'Drained', icon: 'battery0' },
      { key: '2', label: 'Low', icon: 'battery1' },
      { key: '3', label: 'Okay', icon: 'battery2' },
      { key: '4', label: 'Good', icon: 'battery3' },
      { key: '5', label: 'Great', icon: 'battery4' },
    ],
  },
  {
    id: 'mind',
    title: 'Mind and mood',
    icon: 'mind',
    detail: 'intensity+duration',
    hint: 'Tap whenever it happens, even if it passes quickly.',
    chips: [
      { key: 'calm', label: 'Calm', icon: 'leaf' },
      { key: 'happy', label: 'Content', icon: 'sun' },
      { key: 'sharp', label: 'Sharp', icon: 'spark' },
      { key: 'anxious', label: 'Anxious', icon: 'anxious' },
      { key: 'irritable', label: 'Irritable', icon: 'thorn' },
      { key: 'low', label: 'Low mood', icon: 'cloud' },
      { key: 'tearful', label: 'Tearful', icon: 'tear' },
      { key: 'fog', label: 'Brain fog', icon: 'fog' },
      { key: 'overwhelmed', label: 'Overwhelmed', icon: 'waves' },
      { key: 'rage', label: 'Anger or rage', icon: 'flame' },
      { key: 'mood-swings', label: 'Mood swings', icon: 'wave' },
      { key: 'unmotivated', label: 'Low motivation', icon: 'battery0' },
      { key: 'energy-dip', label: 'Energy dip', icon: 'battery1' },
    ],
  },
  {
    id: 'sleep',
    title: 'Sleep',
    icon: 'moon',
    detail: 'none',
    chips: [
      { key: 'great', label: 'Slept well', icon: 'moon' },
      { key: 'okay', label: 'Okay sleep', icon: 'moonHalf' },
      { key: 'poor', label: 'Poor sleep', icon: 'moonCloud' },
      { key: 'restless', label: 'Restless sleep', icon: 'waves' },
      { key: 'woke-tired', label: 'Woke up tired', icon: 'battery1' },
      { key: 'falling-asleep', label: 'Trouble falling asleep', icon: 'clock' },
      { key: '3am', label: 'Woke at 3am', icon: 'eye' },
      { key: 'night-sweats', label: 'Night sweats', icon: 'droplets' },
      { key: 'vivid-dreams', label: 'Vivid dreams', icon: 'star' },
    ],
  },
  {
    id: 'body',
    title: 'Body',
    icon: 'body',
    detail: 'intensity',
    chips: [
      { key: 'hot-flash', label: 'Hot flash', icon: 'flame' },
      { key: 'palpitations', label: 'Palpitations', icon: 'heartbeat' },
      { key: 'bloating', label: 'Bloating', icon: 'bloat' },
      { key: 'dizzy', label: 'Dizziness', icon: 'spiral' },
      { key: 'itchy', label: 'Itchy or crawly skin', icon: 'itch' },
      { key: 'dry-eyes', label: 'Dry eyes', icon: 'eye' },
      { key: 'tinnitus', label: 'Ringing ears', icon: 'ear' },
      { key: 'bladder', label: 'Bladder urgency', icon: 'drop' },
      { key: 'cravings', label: 'Cravings', icon: 'cookie' },
      { key: 'nausea', label: 'Nausea', icon: 'nausea' },
      { key: 'chills', label: 'Chills', icon: 'snow' },
    ],
  },
  {
    id: 'skin',
    title: 'Skin and hair',
    icon: 'sparkle',
    chips: [
      { key: 'clear', label: 'Clear skin', icon: 'sparkle' },
      { key: 'breakout', label: 'Breakout', icon: 'dots' },
      { key: 'dry', label: 'Dry skin', icon: 'crack' },
      { key: 'oily', label: 'Oily skin', icon: 'drop' },
      { key: 'shedding', label: 'Hair shedding', icon: 'hair' },
    ],
  },
  {
    id: 'sex',
    title: 'Sex and libido',
    icon: 'heart',
    chips: [
      { key: 'libido-low', label: 'Low libido', icon: 'heartLow' },
      { key: 'libido-normal', label: 'Usual libido', icon: 'heart' },
      { key: 'libido-high', label: 'High libido', icon: 'heartHigh' },
      { key: 'sex', label: 'Had sex', icon: 'hearts' },
      { key: 'dryness', label: 'Vaginal dryness', icon: 'crack' },
      { key: 'discomfort', label: 'Discomfort during sex', icon: 'bolt' },
    ],
  },
  {
    id: 'exercise',
    title: 'Movement',
    icon: 'run',
    detail: 'minutes+effort',
    chips: [
      { key: 'walk', label: 'Walk', icon: 'walk' },
      { key: 'run', label: 'Run', icon: 'run' },
      { key: 'strength', label: 'Strength', icon: 'dumbbell' },
      { key: 'yoga', label: 'Yoga or Pilates', icon: 'lotus' },
      { key: 'cycle', label: 'Cycling', icon: 'bike' },
      { key: 'hiit', label: 'HIIT', icon: 'bolt' },
      { key: 'swim', label: 'Swim', icon: 'waves' },
      { key: 'sport', label: 'Sport or class', icon: 'ball' },
    ],
  },
  {
    id: 'sick',
    title: 'Sickness',
    icon: 'thermo',
    detail: 'intensity',
    chips: [
      { key: 'cold', label: 'Cold', icon: 'tissue' },
      { key: 'flu', label: 'Flu', icon: 'thermo' },
      { key: 'covid', label: 'COVID', icon: 'virus' },
      { key: 'stomach', label: 'Stomach bug', icon: 'nausea' },
      { key: 'infection', label: 'Infection', icon: 'virus' },
      { key: 'uti', label: 'UTI', icon: 'drop' },
      { key: 'fever', label: 'Fever', icon: 'thermo' },
      { key: 'allergies', label: 'Allergies', icon: 'flower' },
    ],
  },
  {
    id: 'event',
    title: 'Life and events',
    icon: 'calendar',
    chips: [
      { key: 'vaccine', label: 'Vaccination', icon: 'syringe' },
      { key: 'stress', label: 'High stress', icon: 'waves' },
      { key: 'travel', label: 'Travel', icon: 'plane' },
      { key: 'alcohol', label: 'Alcohol', icon: 'glass' },
      { key: 'diet', label: 'Big diet change', icon: 'leaf' },
      { key: 'poor-food', label: 'Under-ate', icon: 'plate' },
      { key: 'caffeine', label: 'Extra caffeine', icon: 'cup' },
      { key: 'doctor', label: 'Doctor visit', icon: 'stetho' },
    ],
  },
];

export const GROUP_BY_ID: Record<string, Group> = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

export function chipLabel(group: string, key: string): string {
  if (group === 'period') return key === 'start' ? 'Period started' : 'Period ended';
  if (group === 'weight') return 'Weight';
  const g = GROUP_BY_ID[group];
  const c = g?.chips.find((c) => c.key === key);
  if (c) return c.label;
  return key.replace(/^custom:/, '');
}

export function chipIcon(group: string, key: string): string {
  const g = GROUP_BY_ID[group];
  return g?.chips.find((c) => c.key === key)?.icon ?? g?.icon ?? 'dot';
}

/** Symptoms the analysis treats as potentially hormone-linked and worth pattern-finding. */
export const ANALYZED_GROUPS: GroupId[] = ['pain', 'mind', 'sleep', 'body', 'skin', 'sex'];

/** Positive states are not "symptoms" for phase-pattern alerts. */
export const POSITIVE_KEYS = new Set(['mind:calm', 'mind:happy', 'mind:sharp', 'skin:clear', 'sleep:great', 'sex:libido-normal', 'sex:libido-high', 'sex:sex', 'sleep:okay']);

export const FLOW_LEVEL: Record<string, number> = { spotting: 0.5, light: 1, medium: 2, heavy: 3, flooding: 4 };

/** Menopause Rating Scale (Heinemann et al.), 11 items scored 0 to 4. */
export const MRS_ITEMS = [
  { label: 'Hot flashes and sweating', hint: 'Episodes of sweating or feeling hot' },
  { label: 'Heart discomfort', hint: 'Unusual awareness of heartbeat, skipping, racing, tightness' },
  { label: 'Sleep problems', hint: 'Trouble falling asleep, staying asleep, waking early' },
  { label: 'Depressive mood', hint: 'Feeling down, sad, on the verge of tears, lack of drive' },
  { label: 'Irritability', hint: 'Feeling nervous, inner tension, aggressive' },
  { label: 'Anxiety', hint: 'Inner restlessness, feeling panicky' },
  { label: 'Physical and mental exhaustion', hint: 'Lower performance, poor memory and concentration, forgetfulness' },
  { label: 'Sexual problems', hint: 'Change in desire, activity and satisfaction' },
  { label: 'Bladder problems', hint: 'Difficulty urinating, increased need, leaking' },
  { label: 'Vaginal dryness', hint: 'Sensation of dryness or burning, difficulty with intercourse' },
  { label: 'Joint and muscle discomfort', hint: 'Pain in joints, rheumatoid-like complaints' },
];
export const MRS_LEVELS = ['None', 'Mild', 'Moderate', 'Severe', 'Very severe'];
