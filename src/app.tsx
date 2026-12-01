import { useEffect, useState } from 'preact/hooks';
import { AppCtx, useAppState, type Tab } from './state';
import { Icon } from './ui/icons';
import { Today } from './screens/Today';
import { Calendar } from './screens/Calendar';
import { Insights } from './screens/Insights';
import { Journey } from './screens/Journey';
import { More } from './screens/More';
import { Welcome } from './screens/Welcome';

const NAV: { id: Tab; label: string; icon: string }[] = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'insights', label: 'Insights', icon: 'insight' },
  { id: 'journey', label: 'Journey', icon: 'timeline' },
  { id: 'more', label: 'You', icon: 'user' },
];

function readAction() {
  const p = new URLSearchParams(location.search);
  const action = p.get('action');
  const tab = p.get('tab');
  if (action || tab) history.replaceState(null, '', location.pathname);
  return { action, tab };
}

export function App() {
  const { ctx, toastEl } = useAppState();
  const [{ action, tab: tabParam }] = useState(readAction);

  useEffect(() => {
    if (!ctx) return;
    const t = ctx.data.settings.theme;
    if (t === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }, [ctx?.data.settings.theme]);

  useEffect(() => {
    if (ctx && tabParam === 'log') setTimeout(() => document.getElementById('log')?.scrollIntoView({ behavior: 'smooth' }), 300);
  }, [!!ctx]);

  if (!ctx) return <div class="app" />;

  const showWelcome = !ctx.data.profile.onboarded && ctx.data.entries.length === 0;

  return (
    <AppCtx.Provider value={ctx}>
      <div class="app">
        {showWelcome ? (
          <Welcome />
        ) : (
          <>
            {ctx.tab === 'today' && <Today action={action} />}
            {ctx.tab === 'calendar' && <Calendar />}
            {ctx.tab === 'insights' && <Insights />}
            {ctx.tab === 'journey' && <Journey />}
            {ctx.tab === 'more' && <More />}
          </>
        )}
      </div>
      {!showWelcome && (
        <nav class="nav" aria-label="Main">
          <div class="nav-inner">
            {NAV.map((n) => (
              <button class={ctx.tab === n.id ? 'on' : ''} onClick={() => ctx.setTab(n.id)} aria-current={ctx.tab === n.id ? 'page' : undefined}>
                <Icon name={n.icon} size={23} />
                {n.label}
              </button>
            ))}
          </div>
        </nav>
      )}
      {toastEl && (
        <div class="toast" role="status">
          {toastEl.msg}
          {toastEl.undo && <button onClick={toastEl.undo}>Undo</button>}
        </div>
      )}
    </AppCtx.Provider>
  );
}
