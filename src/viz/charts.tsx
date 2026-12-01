import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { Cycle } from '../engine/cycles';
import { fmtShort, monthShort } from '../engine/dates';

const withYear = (d: string) => `${monthShort(Number(d.slice(5, 7)) - 1)} ${Number(d.slice(8))}, ${d.slice(0, 4)}`;

type Tip = { x: number; y: number; html: ComponentChildren } | null;

function useTip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<Tip>(null);
  const show = (e: PointerEvent | MouseEvent, html: ComponentChildren) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const x = Math.min(Math.max(e.clientX - r.left, 70), r.width - 70);
    setTip({ x, y: e.clientY - r.top, html });
  };
  return { ref, tip, show, hide: () => setTip(null) };
}

function TipBox({ tip }: { tip: Tip }) {
  if (!tip) return null;
  return (
    <div class="tooltip" style={{ left: tip.x, top: tip.y }}>
      {tip.html}
    </div>
  );
}

/** Cycle lengths over time against the typical 24 to 38 day band (FIGO). */
export function CycleTrend({ cycles }: { cycles: Cycle[] }) {
  const { ref, tip, show, hide } = useTip();
  const cs = cycles.slice(-24);
  if (cs.length < 2) return <div class="empty small">Cycle lengths appear here after two cycles.</div>;
  const W = 340;
  const H = 180;
  const pad = { l: 28, r: 8, t: 10, b: 24 };
  const lens = cs.map((c) => c.length);
  const lo = Math.min(20, ...lens) - 2;
  const hi = Math.max(40, ...lens) + 2;
  const x = (i: number) => pad.l + (i / Math.max(1, cs.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const ticks = [lo + 2, 24, 31, 38, hi - 2].filter((v, i, arr) => arr.indexOf(v) === i && v >= lo && v <= hi);
  const included = cs.map((c, i) => ({ c, i })).filter(({ c }) => !c.excluded);
  const path = included.map(({ c, i }, k) => `${k ? 'L' : 'M'} ${x(i)} ${y(c.length)}`).join(' ');
  const years = cs.map((c, i) => ({ i, y: c.start.slice(0, 4), m: Number(c.start.slice(5, 7)) - 1 }));
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} class="chart" role="img" aria-label="Cycle length over time">
        <rect x={pad.l} y={y(38)} width={W - pad.l - pad.r} height={y(24) - y(38)} fill="var(--follicular-soft)" rx="6" />
        <text x={W - pad.r - 4} y={y(38) + 13} text-anchor="end" style={{ fill: 'var(--follicular)' }}>typical 24 to 38</text>
        {ticks.map((v) => (
          <g>
            <line class="grid" x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke-dasharray="2 4" />
            <text x={pad.l - 6} y={y(v) + 4} text-anchor="end">{Math.round(v)}</text>
          </g>
        ))}
        {years
          .filter((p, k) => k === 0 || p.m === 0 || k === years.length - 1)
          .map((p) => (
            <text x={x(p.i)} y={H - 6} text-anchor="middle">{p.m === 0 || p.i === 0 ? p.y : monthShort(p.m)}</text>
          ))}
        <path d={path} fill="none" stroke="var(--luteal)" stroke-width="2" stroke-linejoin="round" />
        {cs.map((c, i) => (
          <g>
            <circle cx={x(i)} cy={y(c.length)} r="6" fill={c.excluded ? 'var(--surface)' : 'var(--luteal)'} stroke={c.excluded ? 'var(--ink-3)' : 'var(--surface)'} stroke-width="2" />
            <rect
              x={x(i) - 10}
              y={pad.t}
              width="20"
              height={H - pad.t - pad.b}
              fill="transparent"
              onPointerMove={(e) =>
                show(e, (
                  <>
                    <b>{fmtShort(c.start)}</b> · {c.length} days
                    {c.period.length ? <><br />Period {c.period.length} days</> : null}
                    {c.excluded ? <><br />Not in averages ({c.excludedLabel})</> : null}
                  </>
                ))
              }
              onPointerLeave={hide}
            />
          </g>
        ))}
      </svg>
      <TipBox tip={tip} />
    </div>
  );
}

/** Every cycle as a bar: period days in rose, the rest of the cycle in a soft neutral. */
export function HistoryBars({ cycles, limit = 12 }: { cycles: Cycle[]; limit?: number }) {
  const cs = cycles.slice(-limit).reverse();
  if (!cs.length) return <div class="empty small">No completed cycles yet.</div>;
  const max = Math.max(40, ...cs.map((c) => c.length));
  return (
    <div>
      {cs.map((c) => (
        <div class="hist-row">
          <div class="num muted">{fmtShort(c.start)} <span class="faint tiny">{c.start.slice(2, 4) !== new Date().toISOString().slice(2, 4) ? `'${c.start.slice(2, 4)}` : ''}</span></div>
          <div style={{ position: 'relative', height: 14 }}>
            <div style={{ position: 'absolute', inset: 0, width: `${(c.length / max) * 100}%`, background: c.excluded ? 'transparent' : 'var(--line)', border: c.excluded ? '1px dashed var(--line-2)' : 0, borderRadius: 4 }} />
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `calc(${((c.period.length ?? 0) / max) * 100}% - 2px)`, background: 'var(--menstrual)', borderRadius: 4, opacity: c.period.maxFlow >= 3 ? 1 : 0.7 }} />
            <div style={{ position: 'absolute', top: -1, bottom: -1, left: `${(24 / max) * 100}%`, width: `${(14 / max) * 100}%`, borderLeft: '1px dotted var(--ink-3)', borderRight: '1px dotted var(--ink-3)', opacity: 0.35 }} />
          </div>
          <div class="num" style={{ textAlign: 'right', fontWeight: 600 }}>{c.length}d</div>
        </div>
      ))}
      <div class="legend">
        <span><i style={{ background: 'var(--menstrual)' }} />Period days</span>
        <span><i style={{ background: 'var(--line)' }} />Rest of cycle</span>
        <span><i style={{ border: '1px dotted var(--ink-3)', background: 'transparent' }} />Typical 24 to 38</span>
      </div>
    </div>
  );
}

/** Symptoms by cycle day: one hue, light to dark by how often it was logged on that day. */
export function Heatmap({ rows }: { rows: { key: string; label: string; byDay: number[] }[] }) {
  const { ref, tip, show, hide } = useTip();
  if (!rows.length) return <div class="empty small">The symptom map fills in after a couple of logged cycles.</div>;
  const days = 35;
  const cw = 8.6;
  const lw = 104;
  const rh = 18;
  const W = lw + days * cw;
  const H = rows.length * rh + 20;
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} class="chart" role="img" aria-label="Symptoms by cycle day">
        {rows.map((r, ri) => (
          <g>
            <text x={lw - 8} y={ri * rh + 13} text-anchor="end" style={{ fill: 'var(--ink-2)' }}>{r.label.length > 18 ? r.label.slice(0, 17) + '…' : r.label}</text>
            {r.byDay.map((v, di) => (
              <rect
                x={lw + di * cw}
                y={ri * rh + 2}
                width={cw - 1.5}
                height={rh - 4}
                rx="2"
                fill={v < 0 ? 'transparent' : v === 0 ? 'var(--surface-2)' : 'var(--luteal)'}
                fill-opacity={v <= 0 ? 1 : 0.15 + 0.85 * Math.min(1, v / 0.8)}
                onPointerMove={(e) => v >= 0 && show(e, <><b>{r.label}</b><br />Day {di + 1}: {Math.round(v * 100)}% of cycles</>)}
                onPointerLeave={hide}
              />
            ))}
          </g>
        ))}
        {[1, 7, 14, 21, 28, 35].map((d) => (
          <text x={lw + (d - 0.5) * cw} y={H - 4} text-anchor="middle">{d}</text>
        ))}
      </svg>
      <div class="legend">
        <span>Cycle day 1 = first day of period</span>
        <span>
          <i style={{ background: 'var(--luteal)', opacity: 0.2 }} />
          <i style={{ background: 'var(--luteal)', opacity: 0.6 }} />
          <i style={{ background: 'var(--luteal)' }} />
          rarely to often
        </span>
      </div>
      <TipBox tip={tip} />
    </div>
  );
}

/** When each period began: four quarters of the day around a clock face. */
export function StartClock({ counts }: { counts: Record<string, number> }) {
  const parts = [
    { k: 'night', label: 'Overnight', a0: -30, a1: 75 }, // 10pm to 5am
    { k: 'morning', label: 'Morning', a0: 75, a1: 180 }, // 5am to noon
    { k: 'afternoon', label: 'Afternoon', a0: 180, a1: 255 }, // noon to 5pm
    { k: 'evening', label: 'Evening', a0: 255, a1: 330 }, // 5pm to 10pm
  ];
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...Object.values(counts));
  const C = 80;
  const wedge = (a0: number, a1: number, r: number) => {
    const p = (a: number) => [C + r * Math.cos(((a - 90) * Math.PI) / 180), C + r * Math.sin(((a - 90) * Math.PI) / 180)];
    const [x0, y0] = p(a0 + 2);
    const [x1, y1] = p(a1 - 2);
    return `M ${C} ${C} L ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1} Z`;
  };
  return (
    <div class="row" style={{ gap: 16, alignItems: 'center' }}>
      <svg viewBox="0 0 160 160" width="140" height="140" role="img" aria-label="Period start times">
        <circle cx={C} cy={C} r="70" fill="var(--surface-2)" />
        {parts.map((p) => (counts[p.k] ? <path d={wedge(p.a0, p.a1, 22 + 40 * (counts[p.k] / max))} fill="var(--menstrual)" fill-opacity={0.35 + 0.65 * (counts[p.k] / max)} stroke="var(--surface)" stroke-width="2" /> : null))}
        <circle cx={C} cy={C} r="3" fill="var(--ink-3)" />
        <text x={C} y="20" text-anchor="middle" style={{ fill: 'var(--ink-3)', fontSize: 10 }}>12am</text>
        <text x={C} y="148" text-anchor="middle" style={{ fill: 'var(--ink-3)', fontSize: 10 }}>12pm</text>
        <text x="146" y={C + 3} text-anchor="end" style={{ fill: 'var(--ink-3)', fontSize: 10 }}>6am</text>
        <text x="14" y={C + 3} text-anchor="start" style={{ fill: 'var(--ink-3)', fontSize: 10 }}>6pm</text>
      </svg>
      <div class="grow small">
        {parts.map((p) => (
          <div class="row between" style={{ padding: '3px 0' }}>
            <span class="muted">{p.label}</span>
            <b class="num">{counts[p.k] ?? 0}</b>
          </div>
        ))}
        <div class="tiny faint" style={{ marginTop: 4 }}>{total} timed {total === 1 ? 'start' : 'starts'}</div>
      </div>
    </div>
  );
}

/** Small single-series line (MRS score, weight). */
export function MiniLine({ points, unit, band }: { points: { date: string; v: number }[]; unit?: string; band?: { from: number; to: number; label: string }[] }) {
  const { ref, tip, show, hide } = useTip();
  if (points.length < 2) return <div class="empty small">A trend appears after two entries.</div>;
  const W = 340;
  const H = 130;
  const pad = { l: 30, r: 8, t: 10, b: 22 };
  const vs = points.map((p) => p.v);
  const lo = Math.min(...vs, ...(band ? [0] : [])) - (band ? 0 : 2);
  const hi = Math.max(...vs, ...(band ? [band[band.length - 1].to] : [])) + (band ? 0 : 2);
  const x = (i: number) => pad.l + (i / (points.length - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo || 1)) * (H - pad.t - pad.b);
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${W} ${H}`} class="chart">
        {band?.map((b, i) => (
          <g>
            <rect x={pad.l} y={y(Math.min(b.to, hi))} width={W - pad.l - pad.r} height={y(b.from) - y(Math.min(b.to, hi))} fill="var(--luteal)" fill-opacity={0.04 + i * 0.05} />
            <text x={W - pad.r - 4} y={y(Math.min(b.to, hi)) + 11} text-anchor="end">{b.label}</text>
          </g>
        ))}
        {[lo, (lo + hi) / 2, hi].map((v) => (
          <g>
            <line class="grid" x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke-dasharray="2 4" />
            <text x={pad.l - 6} y={y(v) + 4} text-anchor="end">{Math.round(v)}</text>
          </g>
        ))}
        <path d={points.map((p, i) => `${i ? 'L' : 'M'} ${x(i)} ${y(p.v)}`).join(' ')} fill="none" stroke="var(--luteal)" stroke-width="2" />
        {points.map((p, i) => (
          <g>
            <circle cx={x(i)} cy={y(p.v)} r="4.5" fill="var(--luteal)" stroke="var(--surface)" stroke-width="2" />
            <rect x={x(i) - 10} y={0} width="20" height={H} fill="transparent" onPointerMove={(e) => show(e, <><b>{fmtShort(p.date)}</b> · {p.v}{unit ? ` ${unit}` : ''}</>)} onPointerLeave={hide} />
          </g>
        ))}
        <text x={x(0)} y={H - 4} text-anchor="start">{withYear(points[0].date)}</text>
        <text x={x(points.length - 1)} y={H - 4} text-anchor="end">{withYear(points[points.length - 1].date)}</text>
      </svg>
      <TipBox tip={tip} />
    </div>
  );
}
