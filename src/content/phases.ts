import type { Bucket } from '../engine/insights';

export const PHASE_INFO: Record<Bucket, { title: string; hormones: string; typical: string; peri: string }> = {
  menstrual: {
    title: 'Menstrual',
    hormones: 'Estrogen and progesterone are at their lowest. Prostaglandins drive the uterine contractions that cause cramps.',
    typical: 'Lower energy for the first day or two, cramps, back ache, and sometimes loose stools or headaches. Many people feel relief from premenstrual tension.',
    peri: 'In perimenopause, periods can get heavier or longer, especially after a cycle with no ovulation, when the lining has built up longer.',
  },
  follicular: {
    title: 'Follicular',
    hormones: 'Estrogen climbs as follicles grow. FSH starts the cycle; in your 40s it often rises earlier, which can shorten this phase.',
    typical: 'Rising energy, mood and motivation. Often the best-feeling stretch for workouts, focus and social plans.',
    peri: 'A shorter follicular phase is the main reason cycles shorten in the late reproductive years. Estrogen can also spike higher than before, which some people feel as breast tenderness or irritability.',
  },
  ovulatory: {
    title: 'Ovulatory (estimated)',
    hormones: 'Estrogen peaks, then an LH surge triggers ovulation. Testosterone also rises briefly.',
    typical: 'Peak energy and libido for many, sometimes a one-sided twinge or light spotting.',
    peri: 'Some cycles in perimenopause are anovulatory (no ovulation). Tide estimates this window from your cycle length, so treat it as approximate.',
  },
  'early-luteal': {
    title: 'Luteal',
    hormones: 'Progesterone rises after ovulation and dominates this phase; it is calming for many and raises body temperature slightly.',
    typical: 'Steady, sometimes sleepier. Appetite can increase.',
    peri: 'Progesterone often declines first in perimenopause, which can bring more sleep trouble, anxiety and spotting before a period.',
  },
  'late-luteal': {
    title: 'Late luteal (premenstrual)',
    hormones: 'Progesterone and estrogen fall in the days before bleeding starts. That drop is what triggers your period.',
    typical: 'Premenstrual symptoms: breast tenderness, bloating, irritability, low mood, cravings, poorer sleep, headaches.',
    peri: 'Premenstrual symptoms often intensify in perimenopause. If mood symptoms are severe and lift within a few days of bleeding, it is worth asking about PMDD.',
  },
};
