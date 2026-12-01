import type { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import { useEffect, useRef } from 'preact/hooks';
import { Icon } from './icons';

/*
 * Open sheets, newest last. The Android back gesture closes only the top one, and the page scroll
 * lock is counted so nested sheets restore it correctly.
 */
const openSheets: { id: number; close: () => void; closedByBack: boolean }[] = [];
let nextSheetId = 1;
let suppressPops = 0;
let lockCount = 0;
let savedOverflow = '';

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    if (suppressPops > 0) {
      suppressPops--;
      return;
    }
    const top = openSheets[openSheets.length - 1];
    if (top) {
      top.closedByBack = true;
      top.close();
    }
  });
}

function lockScroll() {
  if (lockCount++ === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
}
function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) document.body.style.overflow = savedOverflow;
}

export function Sheet({ open, onClose, title, sub, children }: { open: boolean; onClose: () => void; title?: string; sub?: string; children: ComponentChildren }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const entry = { id: nextSheetId++, close: () => closeRef.current(), closedByBack: false };
    openSheets.push(entry);
    lockScroll();
    history.pushState({ tideSheet: entry.id }, '');
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      const i = openSheets.indexOf(entry);
      if (i >= 0) openSheets.splice(i, 1);
      unlockScroll();
      // Closed with a button: remove the history step this sheet added, without closing anything else.
      if (!entry.closedByBack && history.state?.tideSheet === entry.id) {
        suppressPops++;
        history.back();
      }
    };
  }, [open]);

  if (!open) return null;
  // Rendered into <body> so the sheet is always positioned against the phone screen,
  // never against a scrolled or animated screen container.
  return createPortal(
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
    </>,
    document.body,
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
