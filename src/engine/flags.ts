import type { ISODate, MRSCheckin } from '../data/types';
import type { CycleModel } from './cycles';
import type { DaySummary } from './days';
import { addDays, diffDays, fmtShort } from './dates';

export interface DoctorFlag {
  id: string;
  title: string;
  why: string;
  ask: string;
  dates: ISODate[];
  source: string;
}

/**
 * Thresholds drawn from NICE NG88 (heavy menstrual bleeding), ACOG guidance on abnormal uterine bleeding,
 * FIGO 2018 limits and the Menopause Society. Flags only appear when logged data crosses them.
 */
export function doctorFlags(model: CycleModel, days: Map<ISODate, DaySummary>, mrs: MRSCheckin[], todayISO: ISODate): DoctorFlag[] {
  const flags: DoctorFlag[] = [];
  const sixMonths = addDays(todayISO, -183);
  const recentPeriods = model.periods.filter((p) => p.start >= sixMonths);
  const recentDays = [...days.values()].filter((d) => d.date >= sixMonths);
  const has = (d: DaySummary, k: string) => d.symptoms.has(k);

  const long = recentPeriods.filter((p) => (p.length ?? 0) > 8);
  if (long.length) {
    flags.push({
      id: 'long-period',
      title: 'Periods lasting more than 8 days',
      why: 'Bleeding beyond 8 days is outside the typical range (FIGO). In perimenopause it is often hormonal, but fibroids, polyps and thyroid problems can also cause it.',
      ask: 'Ask whether an exam, ultrasound or blood tests (CBC, ferritin, TSH) make sense.',
      dates: long.map((p) => p.start),
      source: 'FIGO 2018; ACOG',
    });
  }

  const heavy = recentDays.filter((d) => d.flow === 'flooding' || has(d, 'clots:large') || has(d, 'clots:hourly') || has(d, 'clots:leak'));
  if (heavy.length) {
    flags.push({
      id: 'heavy',
      title: 'Signs of heavy bleeding',
      why: 'Flooding, soaking protection within 1 to 2 hours, leaking through, or clots larger than a quarter are the signs NICE uses to define heavy menstrual bleeding. Heavy periods are common in perimenopause and treatable, and they can lower iron over time.',
      ask: 'Ask about checking iron (CBC and ferritin) and about treatment options for heavy periods.',
      dates: heavy.map((d) => d.date),
      source: 'NICE NG88',
    });
  }

  const tired = recentDays.filter((d) => (d.energy ?? d.checkin?.energy ?? 5) <= 2 || has(d, 'body:dizzy') || has(d, 'body:palpitations'));
  const heavyPeriods = recentPeriods.filter((p) => p.maxFlow >= 3);
  if (heavyPeriods.length >= 2 && tired.length >= 8) {
    flags.push({
      id: 'iron',
      title: 'Heavy periods plus fatigue or dizziness',
      why: 'Low iron is common with heavy periods and can cause tiredness, dizziness, palpitations, hair shedding and brain fog, which overlap with perimenopause symptoms.',
      ask: 'Ask for a CBC and ferritin.',
      dates: heavyPeriods.map((p) => p.start),
      source: 'NICE NG88',
    });
  }

  const between = [
    ...model.bleeds.filter((b) => b.start >= sixMonths).map((b) => b.start),
    ...recentDays.filter((d) => has(d, 'clots:between')).map((d) => d.date),
  ];
  if (between.length) {
    flags.push({
      id: 'between',
      title: 'Bleeding between periods',
      why: 'Some spotting can happen with shifting hormones, but bleeding between periods should be checked to rule out polyps, infection or other causes.',
      ask: 'Mention the dates and whether it was spotting or flow.',
      dates: [...new Set(between)].sort(),
      source: 'ACOG',
    });
  }

  const afterSex = recentDays.filter((d) => has(d, 'clots:after-sex'));
  if (afterSex.length) {
    flags.push({
      id: 'after-sex',
      title: 'Bleeding after sex',
      why: 'Bleeding after sex is worth checking at any age, even when it is minor. It is often caused by something simple, like vaginal dryness or a cervical polyp.',
      ask: 'Ask whether a pelvic exam or cervical screening is due.',
      dates: afterSex.map((d) => d.date),
      source: 'ACOG',
    });
  }

  const short = model.included.slice(-13).filter((c) => c.length < 21);
  if (short.length >= 2) {
    flags.push({
      id: 'short',
      title: 'More than one cycle shorter than 21 days this year',
      why: 'Bleeding more often than every 21 days is outside the typical range. Occasional short cycles are common early in perimenopause, often when a cycle skips or rushes ovulation, but repeated ones can add to iron loss and are worth reviewing, along with thyroid function.',
      ask: 'Bring your cycle history and ask about TSH and iron.',
      dates: short.map((c) => c.start),
      source: 'FIGO 2018',
    });
  }

  const periods = model.periods;
  for (let i = 1; i < periods.length; i++) {
    if (diffDays(periods[i - 1].start, periods[i].start) >= 365) {
      flags.push({
        id: 'post-12',
        title: 'Bleeding after 12 months without a period',
        why: 'Any bleeding after a full year without periods is considered postmenopausal bleeding and should always be checked promptly.',
        ask: 'Contact your doctor soon.',
        dates: [periods[i].start],
        source: 'NICE; ACOG',
      });
    }
  }

  const latestMRS = mrs[mrs.length - 1];
  if (latestMRS) {
    const total = latestMRS.scores.reduce((a, b) => a + b, 0);
    if (total >= 16) {
      flags.push({
        id: 'mrs',
        title: 'High symptom score this month',
        why: `Your Menopause Rating Scale total was ${total} on ${fmtShort(latestMRS.date)}. Scores of 16 or more are in the severe range, which is a good reason to talk about treatment options, including hormone therapy.`,
        ask: 'Bring your monthly scores and top symptoms.',
        dates: [latestMRS.date],
        source: 'Menopause Rating Scale; Menopause Society 2022',
      });
    }
  }

  const twoWeeks = [...days.values()].filter((d) => d.date >= addDays(todayISO, -14));
  const lowDays = twoWeeks.filter((d) => has(d, 'mind:low') || has(d, 'mind:tearful') || (d.checkin?.mood ?? 5) <= 1);
  if (lowDays.length >= 10) {
    flags.push({
      id: 'mood',
      title: 'Low mood most days for two weeks',
      why: 'The risk of depression rises during perimenopause. Low mood most days for two weeks or more deserves support, whatever the cause.',
      ask: 'Mention how long it has lasted and how it affects daily life. If you ever feel unsafe, reach out right away (988 in the US).',
      dates: lowDays.map((d) => d.date),
      source: 'Menopause Society; SWAN',
    });
  }

  return flags;
}
