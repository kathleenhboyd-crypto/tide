import { useMemo, useState } from 'preact/hooks';
import { addDays, diffDays, fmtWeekday, monthName, today, toISO } from '../engine/dates';
import { phaseLayout } from '../engine/predict';
import { useApp } from '../state';
import { Sheet } from '../ui/bits';
import { Icon } from '../ui/icons';
import { LogPanel } from './LogPanel';

export function Calendar() {
  const { a } = useApp();
  const now = new Date();
  const [ym, setYm] = useState<[number, number]>([now.getFullYear(), now.getMonth()]);
  const [sel, setSel] = useState<string | null>(null);
  const t = today();

  const first = new Date(ym[0], ym[1], 1);
  const startISO = toISO(new Date(ym[0], ym[1], 1 - first.getDay()));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(startISO, i));
  const monthPrefix = `${ym[0]}-${String(ym[1] + 1).padStart(2, '0')}`;

  // Predicted windows for the next few cycles.
  const predicted = useMemo(() => {
    const set = new Map<string, 'likely' | 'range'>();
    const ov = new Set<string>();
    const p = a.prediction;
    if (!p || !a.model.current) return { set, ov };
    const len = Math.round(p.meanLength);
    const spread = diffDays(p.date, p.late);
    const pLen = Math.round(a.stats?.periodMean ?? 5);
    for (let k = 0; k < 4; k++) {
      const center = addDays(p.date, k * len);
      const s = spread + k; // uncertainty grows further out
      for (let i = -s; i <= s; i++) set.set(addDays(center, i), 'range');
      for (let i = 0; i < pLen; i++) set.set(addDays(center, i), 'likely');
      const cycleStart = addDays(center, -len);
      const lay = phaseLayout(len, pLen);
      const o = lay.find((x) => x.id === 'ovulatory')!;
      if (k > 0 || cycleStart >= a.model.current.start) for (let i = o.from; i <= o.to; i++) ov.add(addDays(cycleStart, i - 1));
    }
    return { set, ov };
  }, [a]);

  const periodDays = useMemo(() => {
    const s = new Set<string>();
    for (const per of a.model.periods) {
      const end = per.ongoing ? t : per.end ?? per.start;
      for (let d = per.start; d <= end; d = addDays(d, 1)) s.add(d);
    }
    return s;
  }, [a]);

  const move = (n: number) => {
    const d = new Date(ym[0], ym[1] + n, 1);
    setYm([d.getFullYear(), d.getMonth()]);
  };

  return (
    <div class="screen">
      <div class="topbar">
        <div>
          <div class="eyebrow">Calendar</div>
          <h1>
            {monthName(ym[1])} <span class="faint" style={{ fontWeight: 300 }}>{ym[0]}</span>
          </h1>
        </div>
        <div class="row">
          <button class="icon-btn" aria-label="Previous month" onClick={() => move(-1)}>
            <Icon name="chevronLeft" size={18} />
          </button>
          <button class="icon-btn" aria-label="Next month" onClick={() => move(1)}>
            <Icon name="chevronRight" size={18} />
          </button>
        </div>
      </div>

      <div class="card">
        <div class="cal-head">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => (
            <div>{d}</div>
          ))}
        </div>
        <div class="cal">
          {cells.map((d) => {
            const s = a.days.get(d);
            const lvl = s?.flowLevel ?? 0;
            const inPeriod = periodDays.has(d);
            const flowCls = lvl >= 3 ? 'f3' : lvl >= 2 ? 'f2' : lvl >= 1 ? 'f1' : lvl > 0 ? 'f05' : inPeriod ? 'f1' : '';
            const pred = d > t && !inPeriod ? predicted.set.get(d) : undefined;
            const ov = d > t && predicted.ov.has(d) && !pred;
            const nSym = s ? s.symptoms.size + (s.exerciseMin ? 1 : 0) : 0;
            return (
              <button
                class={`${d.startsWith(monthPrefix) ? '' : 'out'} ${d === t ? 'today' : ''} ${flowCls} ${pred ? `pred ${pred}` : ''} ${ov ? 'ov' : ''}`}
                onClick={() => d <= t && setSel(d)}
                aria-label={`${fmtWeekday(d)}${inPeriod ? ', period' : ''}${pred ? ', predicted period' : ''}`}
              >
                <span>{Number(d.slice(8))}</span>
                <span class="dots">{Array.from({ length: Math.min(3, nSym) }, () => <i />)}</span>
              </button>
            );
          })}
        </div>
        <div class="legend">
          <span><i style={{ background: 'var(--menstrual)' }} />Period</span>
          <span><i style={{ background: 'var(--menstrual-soft)', outline: '1.5px dashed var(--menstrual)', outlineOffset: -1 }} />Predicted</span>
          <span><i style={{ background: 'var(--ovulatory-soft)' }} />Est. ovulation</span>
          <span><i style={{ background: 'var(--plum)', borderRadius: '50%', width: 6, height: 6 }} />Logged</span>
        </div>
      </div>
      <p class="tiny faint" style={{ margin: '10px 4px' }}>Tap any past day to view or edit what you logged. Predictions further out are less certain, so their window is wider.</p>

      <Sheet open={!!sel} onClose={() => setSel(null)} title={sel ? fmtWeekday(sel) : ''}>
        {sel && <LogPanel date={sel} />}
      </Sheet>
    </div>
  );
}
