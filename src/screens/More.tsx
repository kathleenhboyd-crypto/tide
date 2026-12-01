import { useEffect, useState } from 'preact/hooks';
import { mergeImports, readClueFile, type ClueImport } from '../data/clue';
import { backupJSON, cyclesCSV, download, entriesCSV, stamp } from '../data/exporters';
import { isBackup, restoreBackup, wipeAll } from '../data/store';
import type { LifeEvent, Medication, MedSchedule } from '../data/types';
import { fmtLong, fmtShort, today, uid } from '../engine/dates';
import { useApp } from '../state';
import { Chip, Seg, SectionTitle, Sheet } from '../ui/bits';
import { Icon } from '../ui/icons';
import { Report } from './Report';
import { AskClaude } from './AskClaude';

export function More() {
  const { data, setSettings, toast } = useApp();
  const [view, setView] = useState<'main' | 'report'>('main');
  const [profileOpen, setProfileOpen] = useState(false);
  const [med, setMed] = useState<Medication | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
  }, []);

  if (view === 'report') return <Report onBack={() => setView('main')} />;

  const backup = async () => {
    download(`tide-backup-${stamp()}.json`, backupJSON(data));
    await setSettings({ ...data.settings, lastBackupAt: new Date().toISOString() });
    toast('Backup downloaded. Save it to Google Drive.');
  };

  return (
    <div class="screen">
      <div class="topbar">
        <div>
          <div class="eyebrow">Tide</div>
          <h1>You and your data</h1>
        </div>
      </div>

      <div class="card">
        <button class="list-row" onClick={() => setProfileOpen(true)}>
          <span class="card-icon"><Icon name="user" size={20} /></span>
          <div class="grow">
            <div class="t">Profile and history</div>
            <div class="tiny faint">Birthday, pregnancies, family history, context for analysis</div>
          </div>
          <Icon name="chevronRight" size={18} class="faint" />
        </button>
        <button class="list-row" onClick={() => setView('report')}>
          <span class="card-icon"><Icon name="stetho" size={20} /></span>
          <div class="grow">
            <div class="t">Doctor report</div>
            <div class="tiny faint">One printable page for appointments</div>
          </div>
          <Icon name="chevronRight" size={18} class="faint" />
        </button>
        <button class="list-row" onClick={() => setAskOpen(true)}>
          <span class="card-icon"><Icon name="ai" size={20} /></span>
          <div class="grow">
            <div class="t">Analyze with Claude</div>
            <div class="tiny faint">Copy your patterns into a Claude chat, free with your plan</div>
          </div>
          <Icon name="chevronRight" size={18} class="faint" />
        </button>
        <button class="list-row" onClick={() => setKeyOpen(true)}>
          <span class="card-icon"><Icon name="ai" size={20} /></span>
          <div class="grow">
            <div class="t">Ask Claude in Tide (optional)</div>
            <div class="tiny faint">{data.settings.apiKey ? `Key saved on this phone · ${data.settings.model === 'claude-opus-5-5' ? 'Opus 5.5' : 'Sonnet 5.5'}` : 'Add your Anthropic API key'}</div>
          </div>
          <Icon name="chevronRight" size={18} class="faint" />
        </button>
      </div>

      <SectionTitle title="Medications and supplements" action={<button class="link-btn" onClick={() => setMed(newMed())}>Add</button>} />
      <div class="card">
        {data.meds.length === 0 && <p class="small muted" style={{ margin: 0 }}>Add what you take regularly once. Tide counts it as taken every day, so you only tap when you miss a dose.</p>}
        {data.meds.map((m) => (
          <button class="list-row" onClick={() => setMed(m)}>
            <span class="card-icon"><Icon name="pill" size={20} /></span>
            <div class="grow">
              <div class="t">{m.name} <span class="faint" style={{ fontWeight: 400 }}>{m.doses[m.doses.length - 1]?.dose}</span></div>
              <div class="tiny faint">{scheduleLabel(m.schedule)} · since {fmtShort(m.start)}{m.end ? ` · stopped ${fmtShort(m.end)}` : ''}</div>
            </div>
            <Icon name="chevronRight" size={18} class="faint" />
          </button>
        ))}
      </div>

      <SectionTitle title="Your data" />
      <div class="card">
        <div class="notice plum" style={{ marginBottom: 6 }}>
          <Icon name="lock" size={20} />
          <div class="small">
            Everything you log stays on this phone. Nothing is sent anywhere unless you use Ask Claude.
            {persisted === true ? ' Storage is protected from automatic clearing.' : ''}
            {data.settings.lastBackupAt ? ` Last backup ${fmtLong(data.settings.lastBackupAt.slice(0, 10))}.` : ' No backup yet.'}
          </div>
        </div>
        <button class="list-row" onClick={backup}>
          <Icon name="download" size={20} class="faint" />
          <div class="grow">
            <div class="t">Download full backup</div>
            <div class="tiny faint">Every log, imported history, meds, profile and saved answers in one file</div>
          </div>
        </button>
        <button class="list-row" onClick={() => setImportOpen(true)}>
          <Icon name="upload" size={20} class="faint" />
          <div class="grow">
            <div class="t">Import from Clue</div>
            <div class="tiny faint">Your Clue export zip or JSON file</div>
          </div>
        </button>
        <button class="list-row" onClick={() => setRestoreOpen(true)}>
          <Icon name="upload" size={20} class="faint" />
          <div class="grow">
            <div class="t">Restore from a Tide backup</div>
            <div class="tiny faint">For a new phone</div>
          </div>
        </button>
        <ExportCSV />
      </div>

      <SectionTitle title="Appearance" />
      <div class="card">
        <Seg
          value={data.settings.theme}
          onChange={(t) => setSettings({ ...data.settings, theme: t })}
          options={[
            { v: 'system', label: 'Auto' },
            { v: 'light', label: 'Light', icon: 'sun' },
            { v: 'dark', label: 'Dark', icon: 'moon' },
          ]}
        />
      </div>

      <div style={{ marginTop: 28, textAlign: 'center' }}>
        <button class="btn ghost small" onClick={() => setWipeOpen(true)}>Delete all data on this phone</button>
        <p class="tiny faint">Tide · works offline · {navigator.onLine ? 'online now' : 'offline now'}</p>
      </div>

      <ProfileSheet open={profileOpen} onClose={() => setProfileOpen(false)} />
      <MedSheet med={med} onClose={() => setMed(null)} />
      <ImportSheet open={importOpen} onClose={() => setImportOpen(false)} />
      <KeySheet open={keyOpen} onClose={() => setKeyOpen(false)} />
      <AskClaude open={askOpen} onClose={() => setAskOpen(false)} />
      <RestoreSheet open={restoreOpen} onClose={() => setRestoreOpen(false)} />
      <WipeSheet open={wipeOpen} onClose={() => setWipeOpen(false)} />
    </div>
  );
}

function ExportCSV() {
  const { data, a } = useApp();
  return (
    <div class="list-row">
      <Icon name="doc" size={20} class="faint" />
      <div class="grow">
        <div class="t">Spreadsheet exports</div>
        <div class="row" style={{ marginTop: 6 }}>
          <button class="chip sm" onClick={() => download(`tide-daily-logs-${stamp()}.csv`, entriesCSV(data), 'text/csv')}>Daily logs CSV</button>
          <button class="chip sm" onClick={() => download(`tide-cycles-${stamp()}.csv`, cyclesCSV(a), 'text/csv')}>Cycles CSV</button>
        </div>
      </div>
    </div>
  );
}

function scheduleLabel(s: MedSchedule) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  if (s.type === 'daily') return 'Every day';
  if (s.type === 'weekly') return `Weekly on ${days[s.weekday]}`;
  if (s.type === 'days') return s.weekdays.map((d) => days[d]).join(', ');
  return 'As needed';
}

function newMed(): Medication {
  return { id: uid(), name: '', kind: 'medication', schedule: { type: 'daily' }, start: today(), doses: [{ date: today(), dose: '' }] };
}

const MED_TAGS = ['Hormonal', 'Birth control', 'Thyroid', 'Antidepressant', 'Sleep', 'Pain relief', 'Iron', 'Vitamin D', 'Magnesium'];

function MedSheet({ med, onClose }: { med: Medication | null; onClose: () => void }) {
  const { saveMed, removeMed, data, toast } = useApp();
  const [m, setM] = useState<Medication | null>(med);
  const [newDose, setNewDose] = useState('');
  useEffect(() => {
    setM(med);
    setNewDose('');
  }, [med]);
  if (!m) return null;
  const exists = data.meds.some((x) => x.id === m.id);
  const curDose = m.doses[m.doses.length - 1]?.dose ?? '';
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return (
    <Sheet open onClose={onClose} title={exists ? m.name : 'Add medication or supplement'}>
      <label class="field">
        <span>Name</span>
        <input class="input" value={m.name} onInput={(e) => setM({ ...m, name: (e.target as HTMLInputElement).value })} placeholder="For example: Vitamin D" />
      </label>
      <div class="field">
        <span>Type</span>
        <Seg value={m.kind} onChange={(k) => setM({ ...m, kind: k })} options={[{ v: 'medication', label: 'Medication' }, { v: 'supplement', label: 'Supplement' }]} />
      </div>
      {!exists ? (
        <label class="field">
          <span>Dose</span>
          <input class="input" value={curDose} onInput={(e) => setM({ ...m, doses: [{ date: m.start, dose: (e.target as HTMLInputElement).value }] })} placeholder="For example: 2000 IU" />
        </label>
      ) : (
        <div class="field">
          <span>Dose: {curDose || 'not set'}</span>
          <div class="row">
            <input class="input" value={newDose} onInput={(e) => setNewDose((e.target as HTMLInputElement).value)} placeholder="New dose from today" />
            <button class="btn secondary" disabled={!newDose.trim()} onClick={() => { setM({ ...m, doses: [...m.doses.filter((d) => d.date !== today()), { date: today(), dose: newDose.trim() }] }); setNewDose(''); }}>
              Change
            </button>
          </div>
          {m.doses.length > 1 && <div class="tiny faint" style={{ marginTop: 6 }}>History: {m.doses.map((d) => `${fmtShort(d.date)} ${d.dose}`).join(' → ')}</div>}
        </div>
      )}
      <div class="field">
        <span>When do you take it?</span>
        <Seg<MedSchedule['type']>
          value={m.schedule.type}
          onChange={(t) => setM({ ...m, schedule: t === 'daily' ? { type: 'daily' } : t === 'weekly' ? { type: 'weekly', weekday: 0 } : t === 'days' ? { type: 'days', weekdays: [1, 3, 5] } : { type: 'asNeeded' } })}
          options={[
            { v: 'daily', label: 'Daily' },
            { v: 'weekly', label: 'Weekly' },
            { v: 'days', label: 'Some days' },
            { v: 'asNeeded', label: 'As needed' },
          ]}
        />
        {(m.schedule.type === 'weekly' || m.schedule.type === 'days') && (
          <div class="row" style={{ marginTop: 10, gap: 6 }}>
            {days.map((d, i) => {
              const s = m.schedule;
              const on = s.type === 'weekly' ? s.weekday === i : s.type === 'days' ? s.weekdays.includes(i) : false;
              return (
                <button
                  class={`chip sm ${on ? 'on' : ''}`}
                  style={{ padding: 0, width: 38, justifyContent: 'center' }}
                  onClick={() => {
                    if (s.type === 'weekly') setM({ ...m, schedule: { type: 'weekly', weekday: i } });
                    if (s.type === 'days') setM({ ...m, schedule: { type: 'days', weekdays: on ? s.weekdays.filter((x) => x !== i) : [...s.weekdays, i].sort() } });
                  }}
                >
                  {d}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div class="row">
        <label class="field grow">
          <span>Started</span>
          <input class="input" type="date" value={m.start} max={today()} onInput={(e) => { const v = (e.target as HTMLInputElement).value; setM({ ...m, start: v, doses: m.doses.map((d, i) => (i === 0 ? { ...d, date: v } : d)) }); }} />
        </label>
        <label class="field grow">
          <span>Stopped (optional)</span>
          <input class="input" type="date" value={m.end ?? ''} onInput={(e) => setM({ ...m, end: (e.target as HTMLInputElement).value || undefined })} />
        </label>
      </div>
      <div class="field">
        <span>Helps the analysis (optional)</span>
        <div class="chips">
          {MED_TAGS.map((t) => (
            <Chip size="sm" label={t} on={m.tags?.includes(t)} onClick={() => setM({ ...m, tags: m.tags?.includes(t) ? m.tags.filter((x) => x !== t) : [...(m.tags ?? []), t] })} />
          ))}
        </div>
      </div>
      <button class="btn block" disabled={!m.name.trim()} onClick={async () => { await saveMed({ ...m, name: m.name.trim() }); toast(`${m.name} saved`); onClose(); }}>
        Save
      </button>
      {exists && (
        <button class="btn ghost block" style={{ marginTop: 8 }} onClick={async () => { await removeMed(m.id); onClose(); }}>
          Remove (keeps past logs)
        </button>
      )}
    </Sheet>
  );
}

function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setProfile, toast } = useApp();
  const [p, setP] = useState(data.profile);
  useEffect(() => setP(data.profile), [open]);
  const setEvent = (id: string, patch: Partial<LifeEvent>) => setP({ ...p, lifeEvents: p.lifeEvents.map((e) => (e.id === id ? { ...e, ...patch } : e)) });
  return (
    <Sheet open={open} onClose={onClose} title="Profile and history" sub="Stored only on this phone. Used to make your baseline and analysis more accurate.">
      <div class="row">
        <label class="field grow">
          <span>Birthday</span>
          <input class="input" type="date" value={p.birthday ?? ''} onInput={(e) => setP({ ...p, birthday: (e.target as HTMLInputElement).value || undefined })} />
        </label>
        <div class="field" style={{ width: 130 }}>
          <span>Weight units</span>
          <Seg value={p.units} onChange={(u) => setP({ ...p, units: u })} options={[{ v: 'lb', label: 'lb' }, { v: 'kg', label: 'kg' }]} />
        </div>
      </div>

      <div class="field">
        <span>Pregnancies, births and postpartum</span>
        <p class="hint" style={{ margin: '0 0 8px' }}>Approximate months are fine. Windows marked "leave out of averages" keep irregular postpartum or breastfeeding cycles from skewing your baseline.</p>
        {p.lifeEvents.map((e) => (
          <div class="card soft tight" style={{ marginBottom: 8 }}>
            <div class="row between">
              <select class="input" style={{ minHeight: 38, width: 'auto' }} value={e.type} onChange={(ev) => setEvent(e.id, { type: (ev.target as HTMLSelectElement).value as LifeEvent['type'] })}>
                <option value="pregnancy">Pregnancy</option>
                <option value="birth">Birth</option>
                <option value="loss">Pregnancy loss</option>
                <option value="postpartum">Postpartum</option>
                <option value="breastfeeding">Breastfeeding</option>
                <option value="other">Other</option>
              </select>
              <button class="icon-btn" aria-label="Remove" onClick={() => setP({ ...p, lifeEvents: p.lifeEvents.filter((x) => x.id !== e.id) })}>
                <Icon name="trash" size={16} />
              </button>
            </div>
            <div class="row" style={{ marginTop: 8 }}>
              <label class="grow small">From <input class="input" type="month" value={e.start.slice(0, 7)} onInput={(ev) => setEvent(e.id, { start: `${(ev.target as HTMLInputElement).value}-01` })} /></label>
              <label class="grow small">To <input class="input" type="month" value={e.end?.slice(0, 7) ?? ''} onInput={(ev) => { const v = (ev.target as HTMLInputElement).value; setEvent(e.id, { end: v ? `${v}-28` : undefined }); }} /></label>
            </div>
            <input class="input" style={{ marginTop: 8, minHeight: 38 }} placeholder="Note (optional), e.g. postpartum anxiety" value={e.note ?? ''} onInput={(ev) => setEvent(e.id, { note: (ev.target as HTMLInputElement).value })} />
            <div style={{ marginTop: 8 }}>
              <Chip size="sm" icon={e.excludeFromBaseline ? 'check' : 'x'} label="Leave out of averages" on={e.excludeFromBaseline} onClick={() => setEvent(e.id, { excludeFromBaseline: !e.excludeFromBaseline })} />
            </div>
          </div>
        ))}
        <button class="chip dashed" onClick={() => setP({ ...p, lifeEvents: [...p.lifeEvents, { id: uid(), type: 'postpartum', start: today().slice(0, 7) + '-01', excludeFromBaseline: true }] })}>
          <Icon name="plus" size={16} /> Add
        </button>
      </div>

      <div class="row">
        <label class="field grow">
          <span>Mother's age at menopause</span>
          <input class="input" inputMode="numeric" placeholder="If known" value={p.motherMenopauseAge ?? ''} onInput={(e) => setP({ ...p, motherMenopauseAge: Number((e.target as HTMLInputElement).value) || undefined })} />
        </label>
        <label class="field grow">
          <span>Smoking</span>
          <select class="input" value={p.smoking ?? ''} onChange={(e) => setP({ ...p, smoking: ((e.target as HTMLSelectElement).value || undefined) as typeof p.smoking })}>
            <option value="">Prefer not to say</option>
            <option value="never">Never</option>
            <option value="former">Former</option>
            <option value="current">Current</option>
          </select>
        </label>
      </div>
      <label class="field">
        <span>Anything else Ask Claude should know</span>
        <textarea class="input" value={p.context ?? ''} onInput={(e) => setP({ ...p, context: (e.target as HTMLTextAreaElement).value })} placeholder="For example: training for a half marathon; family history of thyroid disease" />
      </label>
      <button class="btn block" onClick={async () => { await setProfile({ ...p, onboarded: true }); toast('Profile saved'); onClose(); }}>Save</button>
    </Sheet>
  );
}

function ImportSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, addEntries, removeEntries, setSettings, toast } = useApp();
  const [file, setFile] = useState<File | null>(null);
  const [pw, setPw] = useState('');
  const [res, setRes] = useState<ClueImport | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const priorClue = data.entries.filter((e) => e.source === 'clue');
  const read = async () => {
    if (!file) return;
    setBusy(true);
    setErr('');
    try {
      const parts = await readClueFile(file, pw || undefined);
      const r = mergeImports(parts, data.profile.units);
      if (!r.entries.length) setErr('No Clue tracking data was found in that file. If it is a zip, check the password, or send the file to Claude to inspect.');
      setRes(r);
    } catch (e) {
      const msg = String((e as Error)?.message ?? e);
      setErr(/password|encrypt/i.test(msg) ? 'This zip is password protected. Enter the password from Clue’s email.' : `Could not read that file (${msg}).`);
    }
    setBusy(false);
  };
  const confirm = async () => {
    if (!res) return;
    if (priorClue.length) await removeEntries(priorClue.map((e) => e.id));
    await addEntries(res.entries);
    const chips = { ...data.settings.customChips };
    for (const [g, list] of Object.entries(res.customChips) as [keyof typeof chips, string[]][]) chips[g] = [...new Set([...(chips[g] ?? []), ...list])];
    await setSettings({ ...data.settings, customChips: chips });
    toast(`Imported ${res.days} days of Clue history`);
    setRes(null);
    setFile(null);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Import from Clue" sub="Reads the file on this phone. Nothing is uploaded.">
      {!res ? (
        <>
          <label class="field">
            <span>Clue export file (.zip or .json)</span>
            <input class="input" type="file" accept=".zip,.json,.cluedata,application/zip,application/json" onChange={(e) => setFile((e.target as HTMLInputElement).files?.[0] ?? null)} />
          </label>
          <label class="field">
            <span>Zip password (from Clue's email, if any)</span>
            <input class="input" type="password" value={pw} onInput={(e) => setPw((e.target as HTMLInputElement).value)} autocomplete="off" />
          </label>
          {err && <div class="notice rose small" style={{ marginBottom: 12 }}><Icon name="alert" size={18} />{err}</div>}
          <button class="btn block" disabled={!file || busy} onClick={read}>{busy ? 'Reading…' : 'Preview import'}</button>
        </>
      ) : (
        <>
          <div class="tiles">
            <div class="tile"><div class="k">Days of history</div><div class="v num">{res.days}</div></div>
            <div class="tile"><div class="k">Period days</div><div class="v num">{res.periodDays}</div></div>
          </div>
          <p class="small muted">From {res.from ? fmtLong(res.from) : '?'} to {res.to ? fmtLong(res.to) : '?'} · {res.entries.length} entries{res.weights ? ` · ${res.weights} weight${res.weights === 1 ? '' : 's'}` : ''}.</p>
          {Object.keys(res.unmapped).length > 0 && (
            <p class="tiny faint">Kept as notes, since Tide has no matching chip: {Object.entries(res.unmapped).slice(0, 12).map(([k, v]) => `${k.replace(/_/g, ' ').replace(': ', ', ')} (${v})`).join('; ')}</p>
          )}
          {priorClue.length > 0 && <p class="small" style={{ color: 'var(--warn)' }}>This replaces the {priorClue.length} Clue entries imported earlier. Your Tide logs are untouched.</p>}
          <button class="btn block" onClick={confirm}>Import</button>
          <button class="btn ghost block" onClick={() => setRes(null)}>Back</button>
        </>
      )}
    </Sheet>
  );
}

function KeySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setSettings, toast } = useApp();
  const [k, setK] = useState(data.settings.apiKey ?? '');
  const [model, setModel] = useState(data.settings.model);
  useEffect(() => {
    setK(data.settings.apiKey ?? '');
    setModel(data.settings.model);
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose} title="Ask Claude setup" sub="Your key stays on this phone, is never included in backups, and is used only when you tap Send.">
      <ol class="small muted" style={{ paddingLeft: 18, marginTop: 0 }}>
        <li>Sign in at console.anthropic.com and add a small amount of credit (for example $10).</li>
        <li>Create an API key and paste it below.</li>
      </ol>
      <label class="field">
        <span>Anthropic API key</span>
        <input class="input" type="password" autocomplete="off" value={k} onInput={(e) => setK((e.target as HTMLInputElement).value.trim())} placeholder="sk-ant-…" />
      </label>
      <div class="field">
        <span>Model</span>
        <Seg value={model} onChange={setModel} options={[{ v: 'claude-opus-5-5', label: 'Opus 5.5' }, { v: 'claude-sonnet-5-5', label: 'Sonnet 5.5' }]} />
        <p class="hint" style={{ marginTop: 8 }}>
          Opus 5.5 gives the most careful analysis, typically about 10 to 30 cents per question with web research. Sonnet 5.5 costs about half as much.
        </p>
      </div>
      <button class="btn block" onClick={async () => { await setSettings({ ...data.settings, apiKey: k || undefined, model }); toast('Saved'); onClose(); }}>Save</button>
      {data.settings.apiKey && (
        <button class="btn ghost block" style={{ marginTop: 8 }} onClick={async () => { await setSettings({ ...data.settings, apiKey: undefined }); onClose(); }}>Remove key</button>
      )}
    </Sheet>
  );
}

function RestoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { reload, toast } = useApp();
  const [err, setErr] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="Restore from backup" sub="Replaces everything on this phone with the backup's contents.">
      <input
        class="input"
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const f = (e.target as HTMLInputElement).files?.[0];
          if (!f) return;
          try {
            const b = JSON.parse(await f.text());
            if (!isBackup(b)) throw new Error('not a Tide backup');
            await restoreBackup(b);
            await reload();
            toast(`Restored ${b.entries.length} entries`);
            onClose();
          } catch (x) {
            setErr(`That file could not be restored (${(x as Error).message}).`);
          }
        }}
      />
      {err && <p class="small" style={{ color: 'var(--alert)' }}>{err}</p>}
    </Sheet>
  );
}

function WipeSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { reload } = useApp();
  const [txt, setTxt] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title="Delete all data?" sub="This cannot be undone. Download a backup first if you might want it later.">
      <label class="field">
        <span>Type DELETE to confirm</span>
        <input class="input" value={txt} onInput={(e) => setTxt((e.target as HTMLInputElement).value)} />
      </label>
      <button class="btn danger block" disabled={txt !== 'DELETE'} onClick={async () => { await wipeAll(); await reload(); onClose(); }}>
        Delete everything
      </button>
    </Sheet>
  );
}
