import { useState } from 'preact/hooks';
import { MRS_ITEMS, MRS_LEVELS } from '../content/catalog';
import type { ISODate } from '../data/types';
import { today, uid } from '../engine/dates';
import { useApp } from '../state';
import { Sheet } from '../ui/bits';
import { Icon } from '../ui/icons';

const ENERGY = [
  { v: 1, label: 'Drained', icon: 'battery0' },
  { v: 2, label: 'Low', icon: 'battery1' },
  { v: 3, label: 'Okay', icon: 'battery2' },
  { v: 4, label: 'Good', icon: 'battery3' },
  { v: 5, label: 'Great', icon: 'battery4' },
];
const MOOD = [
  { v: 1, label: 'Rough', icon: 'cloud' },
  { v: 2, label: 'Low', icon: 'moonCloud' },
  { v: 3, label: 'Okay', icon: 'leaf' },
  { v: 4, label: 'Good', icon: 'sun' },
  { v: 5, label: 'Great', icon: 'sparkle' },
];

/** About 20 seconds: an overall read on the day so quiet days still count in the analysis. */
export function CheckinCard({ date }: { date: ISODate }) {
  const { data, addEntries, replaceEntries, toast } = useApp();
  const existing = data.entries.filter((e) => e.date === date && e.group === 'checkin');
  const val = (k: string) => existing.find((e) => e.key === k)?.value;
  const set = async (key: 'energy' | 'mood', v: number) => {
    const old = existing.filter((e) => e.key === key);
    const e = { id: uid(), date, at: new Date().toISOString(), group: 'checkin' as const, key, value: v, source: 'tide' as const };
    if (old.length) await replaceEntries(old.map((x) => x.id), [e]);
    else await addEntries([e]);
    if (key === 'mood') toast('Check-in saved');
  };
  return (
    <div class="card">
      <div class="card-title">
        <span class="card-icon">
          <Icon name="moon" size={20} />
        </span>
        <div>
          <h3>Evening check-in</h3>
          <div class="tiny faint">Overall, how was today? Fills the gaps on busy days.</div>
        </div>
      </div>
      {(
        [
          ['energy', 'Energy', ENERGY],
          ['mood', 'Mood', MOOD],
        ] as const
      ).map(([key, label, opts]) => (
        <div style={{ marginTop: 12 }}>
          <div class="small muted" style={{ marginBottom: 6, fontWeight: 600 }}>{label}</div>
          <div class="mrs-scale">
            {opts.map((o) => (
              <button class={val(key) === o.v ? 'on' : ''} onClick={() => set(key, o.v)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '6px 0' }} aria-pressed={val(key) === o.v}>
                <Icon name={o.icon} size={18} />
                {o.label}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function mrsTotal(scores: number[]) {
  return scores.reduce((a, b) => a + b, 0);
}

/** Heinemann et al. severity bands for the MRS total. */
export function mrsBand(total: number): string {
  if (total <= 4) return 'None or little';
  if (total <= 8) return 'Mild';
  if (total <= 15) return 'Moderate';
  return 'Severe';
}

export function MRSSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, saveMRS, toast } = useApp();
  const thisMonth = today().slice(0, 7);
  const existing = data.mrs.find((m) => m.date.startsWith(thisMonth));
  const [scores, setScores] = useState<number[]>(existing?.scores ?? Array(11).fill(-1));
  const done = scores.every((s) => s >= 0);
  return (
    <Sheet open={open} onClose={onClose} title="Monthly check-in" sub="Menopause Rating Scale: 11 questions about the past few weeks. About 2 minutes.">
      {MRS_ITEMS.map((q, i) => (
        <div class="mrs-q">
          <div style={{ fontWeight: 600 }}>{q.label}</div>
          <div class="tiny faint">{q.hint}</div>
          <div class="mrs-scale">
            {MRS_LEVELS.map((l, v) => (
              <button class={scores[i] === v ? 'on' : ''} onClick={() => setScores(scores.map((s, j) => (j === i ? v : s)))}>
                {l}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button
        class="btn block"
        style={{ marginTop: 16 }}
        disabled={!done}
        onClick={async () => {
          await saveMRS({ id: existing?.id ?? uid(), date: today(), scores });
          toast(`Saved. Score ${mrsTotal(scores)}: ${mrsBand(mrsTotal(scores)).toLowerCase()}`);
          onClose();
        }}
      >
        {done ? `Save · score ${mrsTotal(scores)}` : `Answer all 11 (${scores.filter((s) => s >= 0).length}/11)`}
      </button>
    </Sheet>
  );
}
