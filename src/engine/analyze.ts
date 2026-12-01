import type { AllData } from '../data/store';
import type { ISODate } from '../data/types';
import { buildCycles, type CycleModel, type Period } from './cycles';
import { ageOn } from './dates';
import { summarizeDays, type DaySummary } from './days';
import { doctorFlags, type DoctorFlag } from './flags';
import { computeInsights, type Bucket, type InsightResult } from './insights';
import { accuracy, phaseNow, predict, type Accuracy, type PhaseNow, type Prediction } from './predict';
import { cycleStats, strawAssessment, yearOverYear, type CycleStats, type StrawAssessment, type YearCompare } from './stats';

export interface Analysis {
  today: ISODate;
  age?: number;
  days: Map<ISODate, DaySummary>;
  model: CycleModel;
  prediction: Prediction | null;
  accuracy: Accuracy | null;
  phase: PhaseNow | null;
  bucket: Bucket | null;
  stats: CycleStats | null;
  straw: StrawAssessment;
  yoy: YearCompare;
  flags: DoctorFlag[];
  insights: InsightResult;
  lastPeriod: Period | null;
}

export function analyze(data: AllData, todayISO: ISODate): Analysis {
  const days = summarizeDays(data.entries);
  const model = buildCycles(days, data.profile, todayISO);
  const age = ageOn(data.profile.birthday, todayISO);
  const stats = cycleStats(model, age);
  const prediction = predict(model, todayISO);
  const phase = phaseNow(model, prediction, stats?.periodMean ?? 5);
  let bucket: Bucket | null = null;
  if (phase) {
    if (phase.phase === 'luteal') bucket = prediction && prediction.daysUntil <= 5 ? 'late-luteal' : 'early-luteal';
    else bucket = phase.phase;
  }
  return {
    today: todayISO,
    age,
    days,
    model,
    prediction,
    accuracy: accuracy(model),
    phase,
    bucket,
    stats,
    straw: strawAssessment(model, todayISO, age),
    yoy: yearOverYear(model, todayISO),
    flags: doctorFlags(model, days, data.mrs, todayISO),
    insights: computeInsights(model, days, data.meds, todayISO),
    lastPeriod: model.periods[model.periods.length - 1] ?? null,
  };
}
