import { useState } from 'preact/hooks';
import { PHASE_INFO } from '../content/phases';
import { addDays, diffDays, fmtLong, fmtRange, fmtShort, fmtWeekday, today } from '../engine/dates';
import { usualIn } from '../engine/insights';
import { PHASE_NAME } from '../engine/predict';
import { useApp } from '../state';
import { CycleRing } from '../viz/CycleRing';
import { Icon } from '../ui/icons';
import { LogPanel } from './LogPanel';
import { CheckinCard, MRSSheet, mrsBand, mrsTotal } from './Checkin';

export function Today({ action }: { action?: string | null }) {
  const { a, data, setTab } = useApp();
  const [showPhase, setShowPhase] = useState(false);
  const [mrsOpen, setMrsOpen] = useState(false);
  const [mrsSnoozed, setMrsSnoozed] = useState(() => readSnooze() >= today());
  const p = a.prediction;
  const ph = a.phase;
  const last = a.lastPeriod;
  const d = today();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const info = a.bucket ? PHASE_INFO[a.bucket] : null;
  const yours = a.bucket ? usualIn(a.insights.patterns, a.bucket) : [];
  const backupDue = !data.settings.lastBackupAt || diffDays(data.settings.lastBackupAt.slice(0, 10), d) > 30;
  const lastLen = last ? (last.ongoing ? diffDays(last.start, d) + 1 : last.length) : null;

  let center;
  if (!p || !ph) {
    center = (
      <div>
        <div class="label">Welcome</div>
        <div class="big" style={{ fontSize: 34, margin: '10px 0' }}>Tide</div>
        <div class="range">Tap Period started below,<br />or import your Clue history.</div>
      </div>
    );
  } else if (last?.ongoing) {
    center = (
      <div>
        <div class="label">Period</div>
        <div class="big num">
          Day {ph.day}
        </div>
        <div class="range">Next expected around {fmtShort(p.date)}</div>
      </div>
    );
  } else if (p.overdue) {
    center = (
      <div>
        <div class="label">Period is</div>
        <div class="big num">{-p.daysUntil}</div>
        <div class="unit">days later than usual</div>
        <div class="range">Expected {fmtRange(p.early, p.late)}</div>
      </div>
    );
  } else if (p.daysUntil <= 0) {
    center = (
      <div>
        <div class="label">Period</div>
        <div class="big" style={{ fontSize: 44 }}>Any day</div>
        <div class="range">Likely window {fmtRange(p.early, p.late)}</div>
      </div>
    );
  } else {
    center = (
      <div>
        <div class="label">Period in</div>
        <div class="big num">{p.daysUntil}</div>
        <div class="unit">{p.daysUntil === 1 ? 'day' : 'days'}</div>
        <div class="range">Likely {fmtRange(p.early, p.late)}</div>
        <div class="tiny faint" style={{ marginTop: 2 }}>{p.confidence} confidence</div>
      </div>
    );
  }

  return (
    <div class="screen">
      <div class="topbar">
        <div>
          <div class="eyebrow">{fmtWeekday(d)}</div>
          <h1>{greeting}</h1>
        </div>
        <button class="icon-btn" aria-label="Settings" onClick={() => setTab('more')}>
          <Icon name="settings" size={20} />
        </button>
      </div>

      <CycleRing phase={ph}>{center}</CycleRing>

      {ph && p && (
        <>
          <div class="phase-line">
            <button class="phase-pill" onClick={() => setShowPhase(!showPhase)}>
              <span class="phase-dot" style={{ background: `var(--${ph.phase})` }} />
              {PHASE_NAME[ph.phase]} · day {ph.day}
            </button>
            <span class="phase-pill" style={{ fontWeight: 500, color: 'var(--ink-2)' }}>
              <span class="phase-dot" style={{ background: `var(--${ph.next})`, opacity: 0.6 }} />
              Next: {PHASE_NAME[ph.next]} {ph.daysToNext <= 0 ? 'soon' : `in ${ph.daysToNext} ${ph.daysToNext === 1 ? 'day' : 'days'}`}
            </span>
          </div>
          {last && (
            <div class="last-period">
              Last period: <b>{fmtLong(last.start)}</b>
              {lastLen ? ` · ${lastLen} day${lastLen === 1 ? '' : 's'}${last.ongoing ? ' so far' : ''}` : ''}
            </div>
          )}
        </>
      )}

      <div class="stack" style={{ marginTop: 18 }}>
        {!data.mrs.some((m) => m.date.startsWith(today().slice(0, 7))) && !mrsSnoozed && (
          <MonthlyPrompt
            last={data.mrs[data.mrs.length - 1]}
            onStart={() => setMrsOpen(true)}
            onLater={() => {
              writeSnooze(addDays(today(), 3));
              setMrsSnoozed(true);
            }}
          />
        )}
        {a.insights.activeSignals.length > 0 && !last?.ongoing && (
          <div class="notice plum">
            <Icon name="sparkle" size={20} />
            <div class="small">
              <b>Your usual pre-period signs have started.</b> {a.insights.activeSignals.map((s) => s.signal.label.toLowerCase()).join(' and ')} usually shows up{' '}
              {a.insights.activeSignals[0].signal.minDays}
              {a.insights.activeSignals[0].signal.maxDays !== a.insights.activeSignals[0].signal.minDays ? ` to ${a.insights.activeSignals[0].signal.maxDays}` : ''} days before your period. Likely around{' '}
              {fmtRange(addDays(a.insights.activeSignals[0].seen, a.insights.activeSignals[0].signal.minDays), addDays(a.insights.activeSignals[0].seen, a.insights.activeSignals[0].signal.maxDays))}.
            </div>
          </div>
        )}

        {p && !last?.ongoing && p.daysUntil >= 0 && p.daysUntil <= 3 && (
          <div class="notice rose">
            <Icon name="drop" size={20} />
            <div class="small">
              <b>Your window is close.</b> Worth keeping supplies in your bag{a.stats && a.model.periods.some((x) => x.heavyDays > 0) ? ' and planning lighter commitments for your heaviest days' : ''}.
            </div>
          </div>
        )}

        {p?.overdue && !last?.ongoing && <LateCard />}

        {a.flags.length > 0 && (
          <button class="notice" style={{ width: '100%', textAlign: 'left' }} onClick={() => setTab('insights')}>
            <Icon name="flag" size={20} />
            <div class="small grow">
              <b>{a.flags.length === 1 ? 'One thing' : `${a.flags.length} things`} worth raising with your doctor.</b> {a.flags[0].title}.
            </div>
            <Icon name="chevronRight" size={18} class="faint" />
          </button>
        )}

        {info && (
          <div class="card">
            <div class="card-title">
              <span class="card-icon" style={{ background: `var(--${ph!.phase}-soft)`, color: `var(--${ph!.phase})` }}>
                <Icon name={ph!.phase === 'menstrual' ? 'drop' : ph!.phase === 'follicular' ? 'leaf' : ph!.phase === 'ovulatory' ? 'sun' : 'moon'} size={20} />
              </span>
              <div>
                <h3>{info.title} phase</h3>
                <div class="tiny faint">What is typical, and what you notice</div>
              </div>
            </div>
            <p class="small muted" style={{ margin: '6px 0' }}>{info.typical}</p>
            {yours.length > 0 && (
              <p class="small" style={{ margin: '6px 0' }}>
                <b>More common for you in this phase:</b> {yours.map((y) => `${y.label.toLowerCase()} (${Math.round(y.rate * 100)}% of logged days)`).join(', ')}.
              </p>
            )}
            {showPhase && (
              <>
                <p class="small muted" style={{ margin: '6px 0' }}><b>Hormones:</b> {info.hormones}</p>
                <p class="small muted" style={{ margin: '6px 0' }}><b>In your 40s:</b> {info.peri}</p>
              </>
            )}
            <button class="link-btn" onClick={() => setShowPhase(!showPhase)}>
              {showPhase ? 'Less' : 'Hormones and what changes in your 40s'}
            </button>
          </div>
        )}
      </div>

      <div class="section-title" id="log">
        <h2>Log today</h2>
        <span class="tiny faint">Tap anything, any time</span>
      </div>
      <LogPanel date={d} openPeriodStart={action === 'period-start'} />

      <div style={{ marginTop: 14 }}>
        <CheckinCard date={d} />
      </div>

      <MRSSheet open={mrsOpen} onClose={() => setMrsOpen(false)} />

      {backupDue && data.entries.length > 20 && (
        <button class="notice plum" style={{ width: '100%', textAlign: 'left', marginTop: 14 }} onClick={() => setTab('more')}>
          <Icon name="download" size={20} />
          <div class="small grow">
            <b>Time for a backup.</b> Your data lives only on this phone. Save a backup file to Google Drive so it is safe if your phone is lost.
          </div>
        </button>
      )}
    </div>
  );
}

function LateCard() {
  const { a } = useApp();
  const p = a.prediction!;
  const cur = a.model.current!;
  const reasons: string[] = [];
  for (let d = cur.start; d <= a.today; d = addDays(d, 1)) {
    const s = a.days.get(d);
    if (!s) continue;
    for (const k of s.symptoms.keys()) {
      if (k.startsWith('sick:') && !reasons.includes('you were sick this cycle')) reasons.push('you were sick this cycle');
      if (k === 'event:stress' && !reasons.includes('you logged high stress')) reasons.push('you logged high stress');
      if (k === 'event:travel' && !reasons.includes('you travelled')) reasons.push('you travelled');
      if (k === 'event:vaccine' && !reasons.includes('you had a vaccination')) reasons.push('you had a vaccination');
    }
  }
  let hard = 0;
  for (let d = cur.start; d <= a.today; d = addDays(d, 1)) if (a.days.get(d)?.exerciseHard) hard++;
  if (hard >= 4) reasons.push(`you logged ${hard} hard workouts`);
  return (
    <div class="card">
      <div class="card-title">
        <span class="card-icon">
          <Icon name="clock" size={20} />
        </span>
        <h3>Running later than usual</h3>
      </div>
      <p class="small muted" style={{ margin: '4px 0 8px' }}>
        {p.daysPastRange} {p.daysPastRange === 1 ? 'day' : 'days'} past your usual range. Later periods usually mean ovulation happened later than normal, or not at all this cycle, which becomes more common in your 40s.
        {reasons.length ? ` This cycle ${reasons.join(', ')}, which can delay ovulation.` : ''}
      </p>
      <p class="small muted" style={{ margin: 0 }}>
        One long cycle is rarely a concern. If several in a row run long, or you go 60+ days, that is a perimenopause marker Tide will note on your Journey, and a good thing to mention at your next visit.
      </p>
    </div>
  );
}

const SNOOZE_KEY = 'tide.mrsSnoozeUntil';
function readSnooze(): string {
  try {
    return localStorage.getItem(SNOOZE_KEY) ?? '';
  } catch {
    return '';
  }
}
function writeSnooze(until: string) {
  try {
    localStorage.setItem(SNOOZE_KEY, until);
  } catch {
    /* ignore */
  }
}

/** Shown once a month until the Menopause Rating Scale check-in is done. "Later" hides it for 3 days. */
function MonthlyPrompt({ last, onStart, onLater }: { last?: { date: string; scores: number[] }; onStart: () => void; onLater: () => void }) {
  const month = new Date().toLocaleString('en-US', { month: 'long' });
  return (
    <div class="card" style={{ borderColor: 'color-mix(in srgb, var(--luteal) 35%, var(--line))' }}>
      <div class="card-title">
        <span class="card-icon" style={{ background: 'var(--luteal-soft)', color: 'var(--luteal)' }}>
          <Icon name="timeline" size={20} />
        </span>
        <div>
          <h3>Your {month} check-in</h3>
          <div class="tiny faint">11 quick questions, about 2 minutes</div>
        </div>
      </div>
      <p class="small muted" style={{ margin: '4px 0 12px' }}>
        {last
          ? `Last time (${fmtShort(last.date)}) you scored ${mrsTotal(last.scores)}, ${mrsBand(mrsTotal(last.scores)).toLowerCase()}. Doing it monthly shows how symptoms shift over the years.`
          : 'Doing it monthly shows how symptoms shift over the years.'}
      </p>
      <div class="row">
        <button class="btn grow" onClick={onStart}>Start</button>
        <button class="btn ghost" onClick={onLater}>Later</button>
      </div>
    </div>
  );
}
