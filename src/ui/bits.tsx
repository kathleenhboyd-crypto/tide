import type { ComponentChildren } from 'preact';
import { useEffect } from 'preact/hooks';
import { Icon } from './icons';

export function Sheet({ open, onClose, title, sub, children }: { open: boolean; onClose: () => void; title?: string; sub?: string; children: ComponentChildren }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);
  if (!open) return null;
  return (
    <>
      <div class="scrim" onClick={onClose} />
      <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div class="grabber" />
        {title && (
          <div class="sheet-head">
            <div>
              <h2>{title}</h2>
              {sub && <div class="muted small" style={{ marginTop: 4 }}>{sub}</div>}
            </div>
            <button class="icon-btn" onClick={onClose} aria-label="Close">
              <Icon name="x" size={18} />
            </button>
          </div>
        )}
        {children}
      </div>
    </>
  );
}

export function Chip({ icon, label, on, onClick, tone, badge, size }: { icon?: string; label: string; on?: boolean; onClick?: () => void; tone?: 'rose'; badge?: number; size?: 'sm' }) {
  return (
    <button class={`chip ${on ? 'on' : ''} ${tone ?? ''} ${size ?? ''}`} onClick={onClick} aria-pressed={on}>
      {icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      <span>{label}</span>
      {badge && badge > 1 ? <span class="badge">{badge}</span> : null}
    </button>
  );
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string; icon?: string }[]; onChange: (v: T) => void }) {
  return (
    <div class="seg" role="radiogroup">
      {options.map((o) => (
        <button class={o.v === value ? 'on' : ''} onClick={() => onChange(o.v)} role="radio" aria-checked={o.v === value}>
          {o.icon && <Icon name={o.icon} size={16} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ComponentChildren }) {
  return (
    <div class="section-title">
      <h2>{title}</h2>
      {action}
    </div>
  );
}

export function Grade({ grade }: { grade: string }) {
  return <span class={`grade ${grade}`}>Evidence: {grade.toLowerCase()}</span>;
}

export function Verdict({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span class={`verdict ${ok ? 'ok' : 'warn'}`}>
      <Icon name={ok ? 'check' : 'info'} size={13} />
      {label}
    </span>
  );
}
