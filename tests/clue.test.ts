import { describe, expect, it } from 'vitest';
import { parseClue } from '../src/data/clue';

describe('Clue importer', () => {
  it('reads classic day-object backups', () => {
    const r = parseClue({
      data: [
        { day: '2026-01-01T00:00:00.000Z', period: 'heavy', pain: ['cramps', 'tender_breasts'], energy: 'exhausted' },
        { day: '2026-01-02T00:00:00.000Z', period: 'medium', emotion: ['sad'], exercise: ['running'], weight: 141.2 },
        { day: '2026-01-03T00:00:00.000Z', period: 'light', mystery: ['thing'] },
      ],
    });
    expect(r.days).toBe(3);
    expect(r.periodDays).toBe(3);
    expect(r.entries.find((e) => e.group === 'pain' && e.key === 'breasts')).toBeTruthy();
    expect(r.entries.find((e) => e.group === 'energy')?.key).toBe('1');
    expect(r.entries.find((e) => e.group === 'weight')?.value).toBe(141.2);
    expect(r.unmapped['mystery: thing']).toBe(1);
  });

  it('reads measurement rows', () => {
    const r = parseClue([
      { date: '2026-02-01', type: 'period', value: { option: 'heavy' } },
      { date: '2026-02-01', type: 'pain', value: [{ option: 'headache' }] },
      { date: '2026-02-02', type: 'sleep', value: { option: '3-6' } },
    ]);
    expect(r.entries.map((e) => `${e.group}:${e.key}`).sort()).toEqual(['flow:heavy', 'pain:headache', 'sleep:okay']);
  });
});

describe('Clue 2026 export format', () => {
  it('maps current categories, converts kg and sleep minutes, and creates custom chips', () => {
    const r = parseClue(
      [
        { type: 'period', id: 'a', date: '2026-03-01', value: { option: 'very_heavy' } },
        { type: 'feelings', id: 'b', date: '2026-03-01', value: [{ option: 'fine' }, { option: 'mood_swings' }, { option: 'insecure' }] },
        { type: 'sleep_quality', id: 'c', date: '2026-03-01', value: [{ option: 'woke_up_tired' }, { option: 'night_sweats' }] },
        { type: 'weight', id: 'd', date: '2026-03-01', value: { kilograms: 70 } },
        { type: 'sleep_duration', id: 'e', date: '2026-03-01', value: { minutes: 450 } },
        { type: 'ailments', id: 'f', date: '2026-03-01', value: [{ option: 'uti' }] },
        { type: 'exercise', id: 'g', date: '2026-03-01', value: [{ option: 'strength_training' }] },
      ],
      'lb',
    );
    const keys = r.entries.map((e) => `${e.group}:${e.key}`);
    expect(keys).toContain('flow:flooding');
    expect(keys).toContain('mind:mood-swings');
    expect(keys).toContain('mind:custom:Insecure');
    expect(keys).not.toContain('mind:fine');
    expect(keys).toContain('sleep:woke-tired');
    expect(keys).toContain('sick:uti');
    expect(keys).toContain('exercise:strength');
    expect(r.entries.find((e) => e.group === 'weight')?.value).toBe(154.3);
    expect(r.entries.find((e) => e.key === 'hours')?.value).toBe(7.5);
    expect(r.customChips.mind).toEqual(['Insecure']);
    expect(Object.keys(r.unmapped)).toHaveLength(0);
  });
});
