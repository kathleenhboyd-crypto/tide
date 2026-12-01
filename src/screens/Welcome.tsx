import { useState } from 'preact/hooks';
import { useApp } from '../state';
import { Icon } from '../ui/icons';
import { Seg } from '../ui/bits';

/** First open: three quiet facts and two optional setup steps. Everything can be changed later. */
export function Welcome() {
  const { data, setProfile } = useApp();
  const [birthday, setBirthday] = useState(data.profile.birthday ?? '');
  const [units, setUnits] = useState<'lb' | 'kg'>(data.profile.units);
  const start = () => setProfile({ ...data.profile, birthday: birthday || undefined, units, onboarded: true });
  return (
    <div class="screen" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 48px)' }}>
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <svg viewBox="0 0 64 64" width="72" height="72" aria-hidden="true">
          <circle cx="32" cy="32" r="26" fill="none" stroke="var(--line)" stroke-width="6" />
          <path d="M32 6a26 26 0 0 1 22.5 13" fill="none" stroke="var(--menstrual)" stroke-width="6" />
          <path d="M55.3 21.5A26 26 0 0 1 50 50" fill="none" stroke="var(--follicular)" stroke-width="6" />
          <path d="M47 52.5a26 26 0 0 1-8 3.5" fill="none" stroke="var(--ovulatory)" stroke-width="6" />
          <path d="M35 57.8A26 26 0 0 1 29 6.2" fill="none" stroke="var(--luteal)" stroke-width="6" />
        </svg>
        <h1 style={{ fontSize: 40, marginTop: 12 }}>Tide</h1>
        <p class="muted" style={{ margin: '6px 0 0' }}>Understand your cycle, and the years ahead.</p>
      </div>

      <div class="card">
        {[
          ['lock', 'Private by design', 'Everything stays on this phone. No account, no tracking.'],
          ['wifi', 'Works offline', 'Open it anywhere. It goes online only to refresh research or when you ask Claude.'],
          ['sparkle', 'Built on research', 'Graded evidence from the Menopause Society, SWAN and more, and honest about what is still unknown.'],
        ].map(([icon, t, d]) => (
          <div class="row" style={{ alignItems: 'flex-start', padding: '10px 0' }}>
            <span class="card-icon"><Icon name={icon} size={20} /></span>
            <div>
              <div style={{ fontWeight: 600 }}>{t}</div>
              <div class="small muted">{d}</div>
            </div>
          </div>
        ))}
      </div>

      <div class="card">
        <label class="field">
          <span>Your birthday (for age-specific ranges)</span>
          <input class="input" type="date" value={birthday} onInput={(e) => setBirthday((e.target as HTMLInputElement).value)} />
        </label>
        <div class="field" style={{ marginBottom: 0 }}>
          <span>Weight units</span>
          <Seg value={units} onChange={setUnits} options={[{ v: 'lb', label: 'Pounds' }, { v: 'kg', label: 'Kilograms' }]} />
        </div>
      </div>

      <button class="btn block" style={{ marginTop: 18 }} onClick={start}>
        Get started
      </button>
      <p class="tiny faint" style={{ textAlign: 'center' }}>You can import your Clue history from the You tab.</p>
    </div>
  );
}
