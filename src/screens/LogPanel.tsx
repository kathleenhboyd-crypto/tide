import { useMemo, useState } from 'preact/hooks';
import { GROUPS, GROUP_BY_ID, chipIcon, chipLabel, type Group } from '../content/catalog';
import type { DayPart, Duration, Entry, GroupId, Intensity, ISODate } from '../data/types';
import { addDays, fmtWeekday, partOfDay, today, uid } from '../engine/dates';
import { doseOn, scheduledOn } from '../engine/meds';
import { useApp } from '../state';
import { Chip, Seg, Sheet } from '../ui/bits';
import { Icon } from '../ui/icons';

const OPEN_KEY = 'tide.openGroups';
const DEFAULT_OPEN = ['flow', 'energy', 'mind', 'body'];

function loadOpen(): string[] {
  try {
    const v = localStorage.getItem(OPEN_KEY);
    return v ? JSON.parse(v) : DEFAULT_OPEN;
  } catch {
    return DEFAULT_OPEN;
  }
}

const PARTS: { v: DayPart; label: string; icon: string }[] = [
  { v: 'night', label: 'Overnight', icon: 'moon' },
  { v: 'morning', label: 'Morning', icon: 'sunrise' },
  { v: 'afternoon', label: 'Afternoon', icon: 'sun' },
  { v: 'evening', label: 'Evening', icon: 'sunset' },
];

type Pending = { group: Group; key: string; label: string; icon: string } | null;

export function LogPanel({ date, openPeriodStart }: { date: ISODate; openPeriodStart?: boolean }) {
  const { data, addEntries, removeEntries, replaceEntries, toast, setSettings, a } = useApp();
  const [open, setOpen] = useState<string[]>(loadOpen);
  const [pending, setPending] = useState<Pending>(null);
  const [periodSheet, setPeriodSheet] = useState<'start' | 'end' | null>(openPeriodStart ? 'start' : null);
  const [other, setOther] = useState<GroupId | null>(null);
  const isToday = date === today();

  const dayEntries = useMemo(() => data.entries.filter((e) => e.date === date), [data.entries, date]);
  const count = (g: string, k: string) => dayEntries.filter((e) => e.group === g && e.key === k).length;
  const groupCount = (g: string) => dayEntries.filter((e) => e.group === g).length;

  const toggleOpen = (id: string) => {
    const next = open.includes(id) ? open.filter((x) => x !== id) : [...open, id];
    setOpen(next);
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const make = (group: GroupId, key: string, extra: Partial<Entry> = {}): Entry => ({
    id: uid(),
    date,
    at: new Date().toISOString(),
    group,
    key,
    part: isToday ? partOfDay() : undefined,
    source: 'tide',
    ...extra,
  });

  const save = async (es: Entry[], msg: string) => {
    await addEntries(es);
    toast(msg, () => removeEntries(es.map((e) => e.id)));
  };

  const tap = async (g: Group, key: string, label: string, icon: string) => {
    const existing = dayEntries.filter((e) => e.group === g.id && e.key === key);
    if (g.single) {
      const sameGroup = dayEntries.filter((e) => e.group === g.id);
      if (existing.length) {
        await removeEntries(existing.map((e) => e.id));
        return;
      }
      const e = make(g.id, key);
      await replaceEntries(sameGroup.map((x) => x.id), [e]);
      toast(`${label} logged`);
      return;
    }
    if (!g.detail || g.detail === 'none') {
      if (existing.length) {
        await removeEntries(existing.map((e) => e.id));
        return;
      }
      await save([make(g.id, key)], `${label} logged`);
      return;
    }
    setPending({ group: g, key, label, icon });
  };

  const periodStarted = dayEntries.find((e) => e.group === 'period' && e.key === 'start');
  const periodEnded = dayEntries.find((e) => e.group === 'period' && e.key === 'end');

  const medsToday = data.meds.filter((m) => m.schedule.type !== 'asNeeded' && scheduledOn(m, date));
  const asNeeded = data.meds.filter((m) => m.schedule.type === 'asNeeded' && (!m.end || m.end >= date));
  const sleepHours = dayEntries.find((e) => e.group === 'sleep' && e.key === 'hours');
  const weight = dayEntries.find((e) => e.group === 'weight');

  const loggedTags = dayEntries.filter((e) => e.group !== 'med' && !(e.group === 'sleep' && e.key === 'hours'));

  return (
    <div>
      {loggedTags.length > 0 && (
        <div class="card soft tight" style={{ marginBottom: 14 }}>
          <div class="eyebrow" style={{ marginBottom: 8 }}>Logged {isToday ? 'today' : fmtWeekday(date)}</div>
          <div class="logged">
            {loggedTags.map((e) => (
              <span class="tag">
                <Icon name={e.group === 'period' ? (e.key === 'start' ? 'periodStart' : 'periodEnd') : chipIcon(e.group, e.key)} size={14} />
                {e.group === 'weight' ? `${e.value} ${data.profile.units}` : chipLabel(e.group, e.key)}
                {e.intensity ? ` · ${['', 'mild', 'moderate', 'strong'][e.intensity]}` : ''}
                {e.duration ? ` · ${{ moment: 'brief', hours: '1 to 2 h', day: 'all day' }[e.duration]}` : ''}
                {e.group === 'exercise' && e.value ? ` · ${e.value} min` : ''}
                <button aria-label="Remove" onClick={() => removeEntries([e.id])}>
                  <Icon name="x" size={13} />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div class="card">
        {GROUPS.map((g) => {
          const isOpen = open.includes(g.id);
          const n = groupCount(g.id) + (g.id === 'flow' ? (periodStarted ? 1 : 0) + (periodEnded ? 1 : 0) : 0);
          const customs = data.settings.customChips[g.id] ?? [];
          return (
            <div class="log-group">
              <button class="log-group-head" style={{ width: '100%' }} onClick={() => toggleOpen(g.id)} aria-expanded={isOpen}>
                <span class="gi">
                  <Icon name={g.icon} size={18} />
                </span>
                <h3 class="grow" style={{ textAlign: 'left' }}>
                  {g.title}
                </h3>
                {n > 0 && <span class="chip sm on" style={{ minHeight: 24, padding: '0 9px' }}>{n}</span>}
                <Icon name="chevronDown" size={18} class="faint" />
              </button>
              {isOpen && (
                <>
                  {g.hint && <p class="hint">{g.hint}</p>}
                  <div class="chips" style={{ paddingBottom: 12 }}>
                    {g.id === 'flow' && (
                      <>
                        <Chip icon="periodStart" label="Period started" tone="rose" on={!!periodStarted} onClick={() => (periodStarted ? removeEntries([periodStarted.id]) : setPeriodSheet('start'))} />
                        <Chip icon="periodEnd" label="Period ended" tone="rose" on={!!periodEnded} onClick={() => (periodEnded ? removeEntries([periodEnded.id]) : setPeriodSheet('end'))} />
                      </>
                    )}
                    {g.chips.map((c) => (
                      <Chip icon={c.icon} label={c.label} tone={g.id === 'flow' ? 'rose' : undefined} on={count(g.id, c.key) > 0} badge={count(g.id, c.key)} onClick={() => tap(g, c.key, c.label, c.icon)} />
                    ))}
                    {customs.map((label) => (
                      <Chip icon={g.icon} label={label} on={count(g.id, `custom:${label}`) > 0} badge={count(g.id, `custom:${label}`)} onClick={() => tap(g, `custom:${label}`, label, g.icon)} />
                    ))}
                    {!g.noOther && (
                      <button class="chip dashed" onClick={() => setOther(g.id)}>
                        <Icon name="plus" size={16} />
                        Other
                      </button>
                    )}
                  </div>
                  {g.id === 'sleep' && (
                    <SleepHours
                      value={sleepHours?.value}
                      onChange={async (v) => {
                        const e = make('sleep', 'hours', { value: v });
                        await replaceEntries(sleepHours ? [sleepHours.id] : [], [e]);
                      }}
                    />
                  )}
                  {g.id === 'body' && (
                    <WeightRow
                      units={data.profile.units}
                      value={weight?.value}
                      last={lastWeight(data.entries, date)}
                      onSave={async (v) => {
                        const e = make('weight', 'weight', { value: v });
                        await replaceEntries(weight ? [weight.id] : [], [e]);
                        toast('Weight saved');
                      }}
                    />
                  )}
                </>
              )}
            </div>
          );
        })}

        {(medsToday.length > 0 || asNeeded.length > 0) && (
          <div class="log-group">
            <button class="log-group-head" style={{ width: '100%' }} onClick={() => toggleOpen('med')}>
              <span class="gi">
                <Icon name="pill" size={18} />
              </span>
              <h3 class="grow" style={{ textAlign: 'left' }}>
                Medications
              </h3>
              <Icon name="chevronDown" size={18} class="faint" />
            </button>
            {open.includes('med') && (
              <div style={{ paddingBottom: 12 }}>
                {medsToday.length > 0 && <p class="hint">Regular doses count as taken automatically. Tap one only if you missed it.</p>}
                <div class="chips">
                  {medsToday.map((m) => {
                    const missed = dayEntries.find((e) => e.group === 'med' && e.key === `missed:${m.id}`);
                    return (
                      <Chip
                        icon={missed ? 'x' : 'check'}
                        label={`${m.name}${doseOn(m, date) ? ` ${doseOn(m, date)}` : ''}${missed ? ' (missed)' : ''}`}
                        on={!missed}
                        onClick={() => (missed ? removeEntries([missed.id]) : save([make('med', `missed:${m.id}`)], `${m.name} marked missed`))}
                      />
                    );
                  })}
                </div>
                {asNeeded.length > 0 && (
                  <>
                    <p class="hint" style={{ marginTop: 12 }}>As needed: tap each time you take one.</p>
                    <div class="chips">
                      {asNeeded.map((m) => (
                        <Chip icon="pill" label={m.name} badge={count('med', `took:${m.id}`)} on={count('med', `took:${m.id}`) > 0} onClick={() => save([make('med', `took:${m.id}`)], `${m.name} logged`)} />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <DetailSheet
        pending={pending}
        onClose={() => setPending(null)}
        onSave={async (extra) => {
          if (!pending) return;
          await save([make(pending.group.id, pending.key, extra)], `${pending.label} logged`);
          setPending(null);
        }}
      />

      <PeriodSheet
        kind={periodSheet}
        date={date}
        onClose={() => setPeriodSheet(null)}
        onSave={async (d, part, woke) => {
          const e = make('period', periodSheet === 'start' ? 'start' : 'end', { date: d, part: periodSheet === 'start' ? part : undefined, note: woke ? 'woke-up' : undefined });
          await save([e], periodSheet === 'start' ? 'Period start saved' : 'Period end saved');
          setPeriodSheet(null);
        }}
        avg={a.stats?.periodMean}
      />

      <OtherSheet
        group={other}
        onClose={() => setOther(null)}
        onSave={async (label) => {
          if (!other) return;
          const list = data.settings.customChips[other] ?? [];
          if (!list.includes(label)) await setSettings({ ...data.settings, customChips: { ...data.settings.customChips, [other]: [...list, label] } });
          const g = GROUP_BY_ID[other];
          setOther(null);
          if (g.detail && g.detail !== 'none') setPending({ group: g, key: `custom:${label}`, label, icon: g.icon });
          else await save([make(other, `custom:${label}`)], `${label} logged`);
        }}
      />
    </div>
  );
}

function lastWeight(entries: Entry[], before: ISODate) {
  for (let i = entries.length - 1; i >= 0; i--) if (entries[i].group === 'weight' && entries[i].date < before) return entries[i].value;
  return undefined;
}

function SleepHours({ value, onChange }: { value?: number; onChange: (v: number) => void }) {
  const [v, setV] = useState(value ?? 7);
  return (
    <div class="card soft tight" style={{ marginBottom: 12 }}>
      <div class="row between small">
        <span class="muted">Hours slept</span>
        <b class="num">{value !== undefined ? `${v} h` : `${v} h?`}</b>
      </div>
      <input type="range" min={2} max={11} step={0.5} value={v} onInput={(e) => setV(Number((e.target as HTMLInputElement).value))} onChange={(e) => onChange(Number((e.target as HTMLInputElement).value))} aria-label="Hours slept" />
    </div>
  );
}

function WeightRow({ units, value, last, onSave }: { units: string; value?: number; last?: number; onSave: (v: number) => void }) {
  const [v, setV] = useState(value ? String(value) : '');
  return (
    <div class="card soft tight row" style={{ marginBottom: 12 }}>
      <Icon name="scale" size={20} class="faint" />
      <input class="input" style={{ minHeight: 40 }} inputMode="decimal" placeholder={last ? `Weight (last ${last} ${units})` : `Weight (${units})`} value={v} onInput={(e) => setV((e.target as HTMLInputElement).value)} aria-label="Weight" />
      <button class="btn secondary" style={{ minHeight: 40 }} disabled={!Number(v)} onClick={() => onSave(Number(v))}>
        Save
      </button>
    </div>
  );
}

function DetailSheet({ pending, onClose, onSave }: { pending: Pending; onClose: () => void; onSave: (e: Partial<Entry>) => void }) {
  const [intensity, setIntensity] = useState<Intensity>(2);
  const [duration, setDuration] = useState<Duration>('moment');
  const [minutes, setMinutes] = useState(30);
  if (!pending) return null;
  const d = pending.group.detail;
  const isSick = pending.group.id === 'sick';
  return (
    <Sheet open onClose={onClose} title={pending.label} sub={d === 'intensity+duration' ? 'Log it even if it passed quickly. That is useful data.' : undefined}>
      {(d === 'intensity' || d === 'intensity+duration') && (
        <div class="field">
          <span>{isSick ? 'How unwell?' : 'How strong?'}</span>
          <Seg<string>
            value={String(intensity)}
            onChange={(v) => setIntensity(Number(v) as Intensity)}
            options={[
              { v: '1', label: 'Mild' },
              { v: '2', label: 'Moderate' },
              { v: '3', label: isSick ? 'Rough' : 'Strong' },
            ]}
          />
        </div>
      )}
      {d === 'intensity+duration' && (
        <div class="field">
          <span>How long did it last?</span>
          <Seg<Duration>
            value={duration}
            onChange={setDuration}
            options={[
              { v: 'moment', label: 'Passing' },
              { v: 'hours', label: '1 to 2 hours' },
              { v: 'day', label: 'Most of the day' },
            ]}
          />
        </div>
      )}
      {d === 'minutes+effort' && (
        <>
          <div class="field">
            <span>How long?</span>
            <div class="chips">
              {[15, 20, 30, 45, 60, 90].map((m) => (
                <Chip label={`${m} min`} size="sm" on={minutes === m} onClick={() => setMinutes(m)} />
              ))}
            </div>
          </div>
          <div class="field">
            <span>Effort</span>
            <Seg<string>
              value={String(intensity)}
              onChange={(v) => setIntensity(Number(v) as Intensity)}
              options={[
                { v: '1', label: 'Easy' },
                { v: '2', label: 'Moderate' },
                { v: '3', label: 'Hard' },
              ]}
            />
          </div>
        </>
      )}
      <button
        class="btn block"
        onClick={() => onSave(d === 'minutes+effort' ? { intensity, value: minutes } : d === 'intensity+duration' ? { intensity, duration } : { intensity })}
      >
        <Icon name="check" size={18} />
        Save
      </button>
    </Sheet>
  );
}

function PeriodSheet({ kind, date, onClose, onSave, avg }: { kind: 'start' | 'end' | null; date: ISODate; onClose: () => void; onSave: (d: ISODate, part?: DayPart, woke?: boolean) => void; avg?: number }) {
  const [which, setWhich] = useState<'d' | 'y'>('d');
  const [part, setPart] = useState<DayPart>(partOfDay());
  const [woke, setWoke] = useState(false);
  if (!kind) return null;
  const d = which === 'd' ? date : addDays(date, -1);
  const isToday = date === today();
  return (
    <Sheet open onClose={onClose} title={kind === 'start' ? 'Period started' : 'Period ended'} sub={kind === 'end' && avg ? `Your periods usually last about ${Math.round(avg)} days.` : undefined}>
      <div class="field">
        <span>When?</span>
        <Seg<'d' | 'y'>
          value={which}
          onChange={setWhich}
          options={[
            { v: 'd', label: isToday ? 'Today' : fmtWeekday(date) },
            { v: 'y', label: isToday ? 'Yesterday' : fmtWeekday(addDays(date, -1)) },
          ]}
        />
      </div>
      {kind === 'start' && (
        <>
          <div class="field">
            <span>What time of day did it start?</span>
            <div class="chips">
              {PARTS.map((p) => (
                <Chip icon={p.icon} label={p.label} on={part === p.v} onClick={() => setPart(p.v)} />
              ))}
            </div>
          </div>
          <div class="field">
            <Chip icon="eye" label="Woke up to it" on={woke} onClick={() => { setWoke(!woke); if (!woke) setPart('night'); }} />
            <p class="hint" style={{ marginTop: 8 }}>Tide is tracking night versus day starts to look for what tends to come before them.</p>
          </div>
        </>
      )}
      <button class="btn block" onClick={() => onSave(d, part, woke)}>
        <Icon name="check" size={18} />
        Save
      </button>
    </Sheet>
  );
}

function OtherSheet({ group, onClose, onSave }: { group: GroupId | null; onClose: () => void; onSave: (label: string) => void }) {
  const [v, setV] = useState('');
  if (!group) return null;
  return (
    <Sheet open onClose={onClose} title={`Add to ${GROUP_BY_ID[group].title}`} sub="It becomes a chip you can tap again next time.">
      <label class="field">
        <span>Name</span>
        <input class="input" value={v} autoFocus maxLength={40} onInput={(e) => setV((e.target as HTMLInputElement).value)} placeholder="For example: jaw tension" />
      </label>
      <button
        class="btn block"
        disabled={!v.trim()}
        onClick={() => {
          onSave(v.trim().replace(/^\w/, (c) => c.toUpperCase()));
          setV('');
        }}
      >
        Add and log
      </button>
    </Sheet>
  );
}
