import { chipLabel } from '../content/catalog';
import { addDays, fmtLong, fmtShort } from '../engine/dates';
import { doseOn } from '../engine/meds';
import { useApp } from '../state';
import { Icon } from '../ui/icons';
import { HistoryBars } from '../viz/charts';
import { mrsBand, mrsTotal } from './Checkin';

export function Report({ onBack }: { onBack: () => void }) {
  const { a, data } = useApp();
  const s = a.stats;
  const last = a.lastPeriod;
  const since = addDays(a.today, -90);
  const counts = new Map<string, number>();
  let logged = 0;
  for (const d of a.days.values()) {
    if (d.date < since || !d.count) continue;
    logged++;
    for (const k of d.symptoms.keys()) if (!k.startsWith('event:')) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 10);
  const pattern = (k: string) => {
    const p = a.insights.insights.find((i) => i.id === `pattern-${k}`);
    return p ? p.title.replace(/^.*: /, '') : '';
  };
  const latestMRS = data.mrs[data.mrs.length - 1];
  const questions = [
    ...a.flags.map((f) => f.ask),
    'Could any of my symptoms be thyroid- or iron-related rather than perimenopause?',
    'Which of my symptoms are worth treating now, and what are the options, hormonal and non-hormonal?',
  ];

  return (
    <div class="screen">
      <div class="topbar no-print">
        <button class="icon-btn" aria-label="Back" onClick={onBack}>
          <Icon name="chevronLeft" size={18} />
        </button>
        <button class="btn" onClick={() => window.print()}>
          <Icon name="download" size={18} />
          Save as PDF or print
        </button>
      </div>

      <div class="card">
        <div class="eyebrow">Cycle and symptom summary · {fmtLong(a.today)}</div>
        <h2 style={{ marginTop: 6 }}>For my appointment</h2>
        <div class="tiles" style={{ marginTop: 14 }}>
          <div class="tile"><div class="k">First day of last period</div><div class="v" style={{ fontSize: 22 }}>{last ? fmtLong(last.start) : '—'}</div></div>
          <div class="tile"><div class="k">Age</div><div class="v num" style={{ fontSize: 22 }}>{a.age ?? '—'}</div></div>
          <div class="tile"><div class="k">Average cycle (range)</div><div class="v num" style={{ fontSize: 22 }}>{s ? `${s.mean.toFixed(0)} d (${s.min} to ${s.max})` : '—'}</div></div>
          <div class="tile"><div class="k">Average period</div><div class="v num" style={{ fontSize: 22 }}>{s ? `${s.periodMean.toFixed(1)} days` : '—'}</div></div>
        </div>
        <p class="small" style={{ marginBottom: 0 }}>
          <b>Pattern:</b> {a.straw.label} (STRAW+10). {s ? `${s.regularity.label}; ${s.frequency.label.toLowerCase()} frequency; based on ${s.n} cycles.` : ''}
          {a.model.bleeds.length ? ` ${a.model.bleeds.length} episodes of bleeding between periods.` : ''}
        </p>
      </div>

      {a.flags.length > 0 && (
        <div class="card">
          <h3>Concerns flagged</h3>
          <ul class="small" style={{ paddingLeft: 18, marginBottom: 0 }}>
            {a.flags.map((f) => (
              <li>
                <b>{f.title}</b> ({f.dates.slice(-5).map(fmtShort).join(', ')})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div class="card">
        <h3>Recent cycles</h3>
        <HistoryBars cycles={a.model.cycles} limit={8} />
      </div>

      <div class="card">
        <h3>Most frequent symptoms, last 3 months</h3>
        <p class="tiny faint" style={{ margin: '2px 0 8px' }}>{logged} days logged</p>
        {top.length ? (
          <table class="small" style={{ width: '100%', borderCollapse: 'collapse' }}>
            {top.map(([k, n]) => {
              const [g, ...rest] = k.split(':');
              return (
                <tr style={{ borderTop: '1px solid var(--line)' }}>
                  <td style={{ padding: '6px 0' }}>{chipLabel(g, rest.join(':'))}</td>
                  <td class="num" style={{ textAlign: 'right' }}>{n} days</td>
                  <td class="muted tiny" style={{ textAlign: 'right', paddingLeft: 8 }}>{pattern(k)}</td>
                </tr>
              );
            })}
          </table>
        ) : (
          <p class="small muted">No symptoms logged yet.</p>
        )}
        {latestMRS && (
          <p class="small" style={{ marginBottom: 0 }}>
            <b>Menopause Rating Scale:</b> {mrsTotal(latestMRS.scores)} ({mrsBand(mrsTotal(latestMRS.scores)).toLowerCase()}) on {fmtShort(latestMRS.date)}
            {data.mrs.length > 1 ? `; previous ${data.mrs.slice(-4, -1).map((m) => mrsTotal(m.scores)).join(', ')}` : ''}.
          </p>
        )}
        {a.insights.startTimes.timed.length > 0 && (
          <p class="small" style={{ marginBottom: 0 }}>
            <b>Period start times:</b> {Object.entries(a.insights.startTimes.counts).filter(([, v]) => v).map(([k, v]) => `${v} ${k === 'night' ? 'overnight' : k}`).join(', ')}.
          </p>
        )}
      </div>

      {data.meds.length > 0 && (
        <div class="card">
          <h3>Medications and supplements</h3>
          <ul class="small" style={{ paddingLeft: 18, marginBottom: 0 }}>
            {data.meds.filter((m) => !m.end || m.end >= addDays(a.today, -365)).map((m) => (
              <li>
                {m.name} {doseOn(m, a.today)} · since {fmtShort(m.start)}{m.end ? `, stopped ${fmtShort(m.end)}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div class="card">
        <h3>Questions to ask</h3>
        <ul class="small" style={{ paddingLeft: 18, marginBottom: 0 }}>
          {[...new Set(questions)].map((q) => (
            <li>{q}</li>
          ))}
        </ul>
      </div>
      <p class="tiny faint">Generated by Tide from self-tracked data. Phase and ovulation timing are estimates.</p>
    </div>
  );
}
