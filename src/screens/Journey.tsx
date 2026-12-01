import { useState } from 'preact/hooks';
import { fmtLong, fmtShort } from '../engine/dates';
import { useApp } from '../state';
import { SectionTitle } from '../ui/bits';
import { Icon } from '../ui/icons';
import { HistoryBars, MiniLine } from '../viz/charts';
import { MRSSheet, mrsBand, mrsTotal } from './Checkin';

const STAGES = [
  { id: 'late-reproductive-a', label: 'Reproductive' },
  { id: 'late-reproductive-b', label: 'Late reproductive' },
  { id: 'early-transition', label: 'Early peri' },
  { id: 'late-transition', label: 'Late peri' },
  { id: 'postmenopause', label: 'Menopause' },
];

export function Journey() {
  const { a, data } = useApp();
  const [mrsOpen, setMrsOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const idx = STAGES.findIndex((s) => s.id === a.straw.stage);
  const thisMonth = a.today.slice(0, 7);
  const mrsDone = data.mrs.some((m) => m.date.startsWith(thisMonth));
  const latest = data.mrs[data.mrs.length - 1];
  const outlook = timingOutlook(a.age, data.profile.motherMenopauseAge, data.profile.smoking);

  return (
    <div class="screen">
      <div class="topbar">
        <div>
          <div class="eyebrow">Journey</div>
          <h1>The years ahead</h1>
        </div>
      </div>

      <div class="card">
        <div class="eyebrow">Where your pattern sits</div>
        <h2 style={{ marginTop: 6 }}>{a.straw.label}</h2>
        <div class="stage-track">
          {STAGES.map((s, i) => (
            <div class={i < idx ? 'done' : i === idx ? 'now' : ''} />
          ))}
        </div>
        <div class="stage-labels">
          {STAGES.map((s, i) => (
            <span style={i === idx ? { color: 'var(--luteal)', fontWeight: 700 } : undefined}>{s.label}</span>
          ))}
        </div>
        <p class="small muted" style={{ marginBottom: 4 }}>{a.straw.explanation}</p>
        <p class="tiny faint" style={{ margin: 0 }}>Based on the STRAW+10 staging system. A description of your bleeding pattern, not a diagnosis.</p>
      </div>

      <SectionTitle title="Transition markers" />
      <div class="card">
        {a.straw.markers.map((m) => (
          <div class="marker">
            <span class={`m-ic ${m.hit ? 'hit' : ''}`}>
              <Icon name={m.hit ? 'check' : 'dot'} size={14} />
            </span>
            <div>
              <div class="small" style={{ fontWeight: 600 }}>{m.title}</div>
              <div class="small muted">{m.detail}</div>
            </div>
          </div>
        ))}
      </div>

      {(a.yoy.thisYear || a.yoy.lastYear) && (
        <>
          <SectionTitle title="This year vs last year" />
          <div class="tiles">
            <div class="tile">
              <div class="k">Average cycle</div>
              <div class="v num">{a.yoy.thisYear ? a.yoy.thisYear.mean.toFixed(1) : '—'}<small>days</small></div>
              <div class="tiny faint">last year {a.yoy.lastYear ? a.yoy.lastYear.mean.toFixed(1) : '—'}</div>
            </div>
            <div class="tile">
              <div class="k">Heavy days per period</div>
              <div class="v num">{a.yoy.thisYear ? a.yoy.thisYear.heavy.toFixed(1) : '—'}</div>
              <div class="tiny faint">last year {a.yoy.lastYear ? a.yoy.lastYear.heavy.toFixed(1) : '—'}</div>
            </div>
          </div>
        </>
      )}

      <SectionTitle title="Monthly symptom score" />
      <div class="card">
        <div class="row between">
          <div>
            <div class="small" style={{ fontWeight: 600 }}>Menopause Rating Scale</div>
            <div class="tiny faint">{latest ? `Last: ${mrsTotal(latest.scores)} (${mrsBand(mrsTotal(latest.scores)).toLowerCase()}) on ${fmtShort(latest.date)}` : '11 questions, about 2 minutes, once a month'}</div>
          </div>
          <button class={`btn ${mrsDone ? 'secondary' : ''}`} style={{ minHeight: 40 }} onClick={() => setMrsOpen(true)}>
            {mrsDone ? 'Edit' : 'Start'}
          </button>
        </div>
        {data.mrs.length >= 2 && (
          <div style={{ marginTop: 12 }}>
            <MiniLine
              points={data.mrs.map((m) => ({ date: m.date, v: mrsTotal(m.scores) }))}
              band={[
                { from: 0, to: 4, label: 'none' },
                { from: 4, to: 8, label: 'mild' },
                { from: 8, to: 15, label: 'moderate' },
                { from: 15, to: 44, label: 'severe' },
              ]}
            />
          </div>
        )}
      </div>

      <SectionTitle title="Timing outlook" />
      <div class="card">
        <p class="small" style={{ marginTop: 0 }}>{outlook}</p>
        <p class="tiny faint" style={{ margin: 0 }}>
          Averages from population studies, with wide individual variation. Add your mother's age at menopause in Profile for a more personal estimate. There is currently no reliable way to delay perimenopause.
        </p>
      </div>

      <SectionTitle title="Every cycle" action={<button class="link-btn" onClick={() => setShowAll(!showAll)}>{showAll ? 'Recent' : `All ${a.model.cycles.length}`}</button>} />
      <div class="card">
        <HistoryBars cycles={a.model.cycles} limit={showAll ? 500 : 12} />
      </div>

      <SectionTitle title="All periods" />
      <div class="card">
        {[...a.model.periods].reverse().slice(0, showAll ? 500 : 12).map((p) => (
          <div class="row between small" style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
            <span>
              <b>{fmtLong(p.start)}</b>
              {p.startPart ? <span class="faint"> · {p.startPart === 'night' ? 'overnight' : p.startPart}</span> : null}
            </span>
            <span class="muted">
              {p.ongoing ? 'ongoing' : p.length ? `${p.length} days` : 'length not logged'}
              {p.maxFlow >= 3 ? ' · heavy' : ''}
            </span>
          </div>
        ))}
        {a.model.bleeds.length > 0 && <p class="tiny faint">{a.model.bleeds.length} episodes of bleeding between periods are shown on the calendar and in doctor flags.</p>}
      </div>

      <MRSSheet open={mrsOpen} onClose={() => setMrsOpen(false)} />
    </div>
  );
}

function timingOutlook(age?: number, mother?: number, smoking?: string): string {
  if (age === undefined) return 'Add your birthday in Profile to see a timing outlook.';
  let center = 51.5;
  let basis = 'the US average of about 51 to 52';
  if (mother && mother >= 35 && mother <= 60) {
    center = (center + mother) / 2;
    basis = `the average blended with your mother's age at menopause (${mother})`;
  }
  if (smoking === 'current') center -= 1.5;
  const lo = Math.round(center - 4);
  const hi = Math.round(center + 3);
  const yrsLo = Math.max(0, lo - age);
  const yrsHi = Math.max(0, hi - age);
  return `Based on ${basis}, your final period is most likely between ages ${lo} and ${hi}, roughly ${yrsLo} to ${yrsHi} years from now. Perimenopause typically spans several years before that, so changes in your 40s are expected and often gradual.`;
}
