import { useState } from 'preact/hooks';
import { noteById, useResearch, type ResearchNote } from '../content/research';
import { fmtShort } from '../engine/dates';
import { useApp } from '../state';
import { Grade, SectionTitle, Sheet, Verdict } from '../ui/bits';
import { Icon } from '../ui/icons';
import { CycleTrend, Heatmap, MiniLine, StartClock } from '../viz/charts';
import { AskClaude } from './AskClaude';

export function Insights() {
  const { a, data } = useApp();
  const lib = useResearch();
  const [note, setNote] = useState<ResearchNote | null>(null);
  const [ask, setAsk] = useState(false);
  const [openFlag, setOpenFlag] = useState<string | null>(null);
  const s = a.stats;
  const acc = a.accuracy;
  const weights = [...a.days.values()].filter((d) => d.weight).map((d) => ({ date: d.date, v: d.weight as number })).slice(-40);
  const openNote = (id: string) => {
    const n = noteById(lib, id);
    if (n) setNote(n);
  };

  return (
    <div class="screen">
      <div class="topbar">
        <div>
          <div class="eyebrow">Insights</div>
          <h1>Your patterns</h1>
        </div>
        <button class="btn" style={{ minHeight: 40, padding: '0 14px' }} onClick={() => setAsk(true)}>
          <Icon name="ai" size={18} />
          Ask Claude
        </button>
      </div>

      {a.flags.length > 0 && (
        <div class="card" style={{ borderColor: 'color-mix(in srgb, var(--warn) 40%, var(--line))' }}>
          <div class="card-title">
            <span class="card-icon" style={{ background: 'var(--gold-soft)', color: 'var(--warn)' }}>
              <Icon name="flag" size={20} />
            </span>
            <div>
              <h3>Worth raising with your doctor</h3>
              <div class="tiny faint">Based on established thresholds. Not a diagnosis.</div>
            </div>
          </div>
          {a.flags.map((f) => (
            <div style={{ borderTop: '1px solid var(--line)', padding: '10px 0' }}>
              <button class="row between" style={{ width: '100%', textAlign: 'left' }} onClick={() => setOpenFlag(openFlag === f.id ? null : f.id)}>
                <b class="small">{f.title}</b>
                <Icon name="chevronDown" size={16} class="faint" />
              </button>
              {openFlag === f.id && (
                <div class="small muted" style={{ marginTop: 6 }}>
                  <p style={{ margin: '0 0 6px' }}>{f.why}</p>
                  <p style={{ margin: '0 0 6px' }}><b>To ask:</b> {f.ask}</p>
                  <p class="tiny faint" style={{ margin: 0 }}>Dates: {f.dates.slice(-6).map(fmtShort).join(', ')} · Source: {f.source}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <SectionTitle title="Cycle statistics" action={<span class="tiny faint">last {s?.n ?? 0} cycles</span>} />
      {s ? (
        <>
          <div class="tiles">
            <div class="tile">
              <div class="k">Average cycle</div>
              <div class="v num">{s.mean.toFixed(1)}<small>days</small></div>
              <Verdict ok={s.frequency.ok} label={s.frequency.label} />
            </div>
            <div class="tile">
              <div class="k">Variation</div>
              <div class="v num">{s.variation}<small>days</small></div>
              <Verdict ok={s.regularity.ok} label={s.regularity.label} />
            </div>
            <div class="tile">
              <div class="k">Average period</div>
              <div class="v num">{s.periodMean.toFixed(1)}<small>days</small></div>
              <Verdict ok={s.duration.ok} label={s.duration.label} />
            </div>
            <div class="tile">
              <div class="k">Prediction accuracy</div>
              <div class="v num">{acc ? `±${acc.meanError.toFixed(1)}` : '—'}<small>{acc ? 'days' : ''}</small></div>
              <span class="verdict ok" style={{ background: 'var(--surface-2)', color: 'var(--ink-2)' }}>
                {acc ? `${Math.round(acc.withinRange * 100)}% inside range` : 'After 4 cycles'}
              </span>
            </div>
          </div>
          <div class="card soft tight small muted" style={{ marginTop: 10 }}>
            Range {s.min} to {s.max} days · median {s.median} · {s.regularity.detail}{' '}
            <button class="link-btn" onClick={() => openNote('figo')}>What is typical?</button>
          </div>
        </>
      ) : (
        <div class="card empty">Log or import at least two periods to see your statistics.</div>
      )}

      <SectionTitle title="Cycle length over time" />
      <div class="card">
        <CycleTrend cycles={a.model.cycles} />
        <p class="tiny faint" style={{ margin: '8px 0 0' }}>Hollow dots are left out of averages (for example postpartum or untracked stretches).</p>
      </div>

      <SectionTitle title="What Tide noticed" action={<span class="tiny faint">{a.insights.trackedCycles} tracked cycles</span>} />
      {a.insights.insights.length === 0 && <div class="card empty small">Insights appear as patterns emerge in your logs.</div>}
      {a.insights.insights.map((i) => (
        <div class="card insight">
          <div class="card-title" style={{ alignItems: 'flex-start' }}>
            <span class="card-icon">
              <Icon name={i.icon} size={20} />
            </span>
            <h3 style={{ paddingTop: 2 }}>{i.title}</h3>
          </div>
          <p class="small muted" style={{ margin: 0 }}>{i.body}</p>
          <div class="meta">
            <span class="conf">Based on {i.basis} · {i.confidence} confidence</span>
            {i.research?.map((r) => {
              const n = noteById(lib, r);
              return n ? (
                <button onClick={() => setNote(n)}>
                  <Grade grade={n.grade} />
                </button>
              ) : null;
            })}
          </div>
        </div>
      ))}

      <SectionTitle title="Symptom map" />
      <div class="card">
        <p class="small muted" style={{ margin: '0 0 10px' }}>How often each symptom shows up on each day of your cycle. Darker means more often.</p>
        <Heatmap rows={a.insights.heat} />
      </div>

      <SectionTitle title="When periods start" />
      <div class="card">
        <StartClock counts={a.insights.startTimes.counts} />
        {a.insights.startTimes.timed.length > 0 && (
          <div class="small muted" style={{ marginTop: 12 }}>
            {a.insights.startTimes.timed.slice(-5).reverse().map((t) => (
              <div class="row between" style={{ padding: '4px 0', borderTop: '1px solid var(--line)' }}>
                <span>{fmtShort(t.date)} · {t.part === 'night' ? 'overnight' : t.part}{t.wokeUp ? ', woke up to it' : ''}</span>
                <span class="tiny">{t.hardBefore ? 'hard workout before' : t.exerciseBefore ? 'workout before' : 'no workout before'}</span>
              </div>
            ))}
          </div>
        )}
        <button class="link-btn" style={{ marginTop: 10 }} onClick={() => openNote('onset-timing')}>What research says about night starts</button>
      </div>

      {weights.length >= 2 && (
        <>
          <SectionTitle title="Weight" />
          <div class="card">
            <MiniLine points={weights} unit={data.profile.units} />
          </div>
        </>
      )}

      <SectionTitle title="Research library" action={<span class="tiny faint">updated {fmtShort(lib.updated)}</span>} />
      <div class="card">
        {lib.notes.map((n) => (
          <button class="list-row" onClick={() => setNote(n)}>
            <div class="grow">
              <div class="t small">{n.title}</div>
            </div>
            <Grade grade={n.grade} />
          </button>
        ))}
      </div>

      <Sheet open={!!note} onClose={() => setNote(null)} title={note?.title}>
        {note && (
          <div class="prose small">
            <p><Grade grade={note.grade} /></p>
            <p>{note.summary}</p>
            <ul>
              {note.points.map((p) => (
                <li>{p}</li>
              ))}
            </ul>
            <p><b>What it means for you:</b> {note.meaning}</p>
            {note.sources.length > 0 && (
              <>
                <h3>Sources</h3>
                {note.sources.map((s) => (
                  <p><a href={s.url} target="_blank" rel="noopener">{s.title}</a></p>
                ))}
              </>
            )}
            {!note.sources.length && <p class="faint tiny">General physiology; no single definitive study.</p>}
          </div>
        )}
      </Sheet>
      <AskClaude open={ask} onClose={() => setAsk(false)} />
    </div>
  );
}
