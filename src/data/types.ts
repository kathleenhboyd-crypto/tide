/** A calendar day in local time, formatted YYYY-MM-DD. */
export type ISODate = string;

export type DayPart = 'night' | 'morning' | 'afternoon' | 'evening';
export type Intensity = 1 | 2 | 3; // mild, moderate, strong
export type Duration = 'moment' | 'hours' | 'day';

/**
 * One tap. Several entries can exist for the same day and key: nothing is overwritten.
 * The engine rolls them up per day into presence, peak intensity, longest duration and parts of day.
 */
export interface Entry {
  id: string;
  date: ISODate;
  /** When it was logged (ISO timestamp). */
  at: string;
  group: GroupId;
  key: string;
  intensity?: Intensity;
  duration?: Duration;
  part?: DayPart;
  /** Numeric value for sliders/quick entries: sleep hours, weight lb, exercise minutes. */
  value?: number;
  note?: string;
  source?: 'tide' | 'clue';
}

export type GroupId =
  | 'period' // period-start, period-end
  | 'flow'
  | 'clots'
  | 'pain'
  | 'energy'
  | 'mind'
  | 'sleep'
  | 'body'
  | 'skin'
  | 'sex'
  | 'exercise'
  | 'weight'
  | 'sick'
  | 'event'
  | 'med'
  | 'checkin'
  | 'note';

export type MedSchedule =
  | { type: 'daily' }
  | { type: 'weekly'; weekday: number } // 0 = Sunday
  | { type: 'days'; weekdays: number[] }
  | { type: 'asNeeded' };

export interface Medication {
  id: string;
  name: string;
  kind: 'medication' | 'supplement';
  schedule: MedSchedule;
  start: ISODate;
  end?: ISODate;
  /** Dose history, oldest first. The newest entry whose date <= day applies. */
  doses: { date: ISODate; dose: string }[];
  /** Tags that matter for analysis (hormonal, thyroid, antidepressant, etc). */
  tags?: string[];
  note?: string;
}

export interface LifeEvent {
  id: string;
  type: 'pregnancy' | 'birth' | 'loss' | 'postpartum' | 'breastfeeding' | 'other';
  /** Approximate dates are fine. */
  start: ISODate;
  end?: ISODate;
  note?: string;
  /** Exclude cycles overlapping this window from baseline statistics. */
  excludeFromBaseline: boolean;
}

export interface Profile {
  birthday?: ISODate;
  units: 'lb' | 'kg';
  lifeEvents: LifeEvent[];
  motherMenopauseAge?: number;
  smoking?: 'never' | 'former' | 'current';
  /** Free text the user wants Ask Claude to know. */
  context?: string;
  onboarded: boolean;
}

export interface MRSCheckin {
  id: string;
  date: ISODate;
  /** 11 items, each 0 (none) to 4 (very severe). */
  scores: number[];
}

export interface SavedAnswer {
  id: string;
  at: string;
  question: string;
  answer: string;
  sources?: { title: string; url: string }[];
}

export interface Settings {
  theme: 'system' | 'light' | 'dark';
  lastBackupAt?: string;
  apiKey?: string;
  model: string;
  customChips: Partial<Record<GroupId, string[]>>;
  researchVersion?: string;
}

export interface BackupFile {
  app: 'tide';
  version: 1;
  exportedAt: string;
  entries: Entry[];
  meds: Medication[];
  profile: Profile;
  mrs: MRSCheckin[];
  answers: SavedAnswer[];
  settings: Omit<Settings, 'apiKey'>;
}
