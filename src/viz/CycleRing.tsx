import type { PhaseNow } from '../engine/predict';

const C = 150;
const R = 118;
const W = 16;

function polar(angle: number, r = R) {
  const a = ((angle - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
}

function arc(a0: number, a1: number, r = R) {
  const [x0, y0] = polar(a0, r);
  const [x1, y1] = polar(a1, r);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1}`;
}

/** Cycle dial: phase arcs, elapsed days solid, upcoming days soft, today marked with a ringed dot. */
export function CycleRing({ phase, children }: { phase: PhaseNow | null; children?: preact.ComponentChildren }) {
  const L = phase ? Math.max(phase.length, phase.day) : 28;
  const day = phase?.day ?? 0;
  const per = 360 / L;
  const gap = 1.6;
  const todayAngle = (day - 0.5) * per;
  return (
    <div class="hero" style={{ width: '100%', maxWidth: 330, margin: '0 auto' }}>
      <svg viewBox="0 0 300 300" class="chart" role="img" aria-label={phase ? `Cycle day ${day} of about ${L}` : 'Cycle dial'}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--line)" stroke-width={W} />
        {phase &&
          phase.layout.map((s) => {
            const from = (s.from - 1) * per + gap / 2;
            const to = Math.min(s.to, L) * per - gap / 2;
            if (to <= from) return null;
            const elapsedEnd = Math.min(to, Math.max(from, day * per - gap / 2));
            return (
              <g>
                <path d={arc(from, to)} fill="none" stroke={`var(--${s.id}-soft)`} stroke-width={W} stroke-linecap="butt" />
                {elapsedEnd > from && <path d={arc(from, elapsedEnd)} fill="none" stroke={`var(--${s.id})`} stroke-width={W} stroke-linecap="butt" />}
              </g>
            );
          })}
        {phase && phase.late && <path d={arc(L * per - 8, 359.5)} fill="none" stroke="var(--menstrual)" stroke-width={W} stroke-dasharray="3 3" />}
        {/* day ticks every 7 days */}
        {Array.from({ length: Math.floor(L / 7) }, (_, i) => {
          const [x0, y0] = polar((i + 1) * 7 * per, R + W / 2 + 5);
          const [x1, y1] = polar((i + 1) * 7 * per, R + W / 2 + 10);
          return <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--ink-3)" stroke-width="1.2" stroke-linecap="round" />;
        })}
        {phase && (
          <g>
            <circle cx={polar(todayAngle)[0]} cy={polar(todayAngle)[1]} r={12} fill="var(--bg)" />
            <circle cx={polar(todayAngle)[0]} cy={polar(todayAngle)[1]} r={8} fill="var(--ink)" />
          </g>
        )}
      </svg>
      <div class="hero-center">{children}</div>
    </div>
  );
}
