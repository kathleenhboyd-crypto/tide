import { useState } from 'preact/hooks';
import { buildSummary } from '../ai/summary';
import { download, stamp } from '../data/exporters';
import { fmtShort, uid } from '../engine/dates';
import { useApp } from '../state';
import { Chip, Sheet } from '../ui/bits';
import { Icon } from '../ui/icons';

const STARTERS = [
  'What stands out in my last 6 months, and what might be behind it?',
  'Do my patterns look like perimenopause, or could something else explain them?',
  'Why might my periods be starting overnight, and is my training involved?',
  'What should I bring up at my next doctor visit?',
  'What does the newest reliable research say about my top symptoms?',
];

export function AskClaude({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, a, saveAnswer, removeAnswer, setTab } = useApp();
  const [q, setQ] = useState(STARTERS[0]);
  const [stage, setStage] = useState<'ask' | 'preview' | 'running' | 'done'>('ask');
  const [summary, setSummary] = useState('');
  const [out, setOut] = useState('');
  const [sources, setSources] = useState<{ title: string; url: string }[]>([]);
  const [err, setErr] = useState('');
  const [viewing, setViewing] = useState<string | null>(null);
  const key = data.settings.apiKey;

  const reset = () => {
    setStage('ask');
    setOut('');
    setErr('');
    setSources([]);
  };

  const run = async () => {
    if (!key) return;
    setStage('running');
    setOut('');
    setErr('');
    try {
      // Loaded on demand so the SDK never weighs down the offline app.
      const { askClaude } = await import('../ai/claude');
      const r = await askClaude({ apiKey: key, model: data.settings.model, summary, question: q, onText: setOut });
      setOut(r.text);
      setSources(r.sources);
      await saveAnswer({ id: uid(), at: new Date().toISOString(), question: q, answer: r.text, sources: r.sources });
      setStage('done');
    } catch (e) {
      const { describeError } = await import('../ai/claude');
      setErr(describeError(e));
      setStage('preview');
    }
  };

  const viewed = data.answers.find((x) => x.id === viewing);

  return (
    <Sheet
      open={open}
      onClose={() => {
        onClose();
        reset();
        setViewing(null);
      }}
      title={viewed ? 'Saved answer' : 'Ask Claude'}
      sub={viewed ? viewed.question : 'Personal analysis using your data and current research.'}
    >
      {viewed ? (
        <>
          <div class="answer small">{viewed.answer}</div>
          {viewed.sources?.length ? <Sources sources={viewed.sources} /> : null}
          <div class="row" style={{ marginTop: 16 }}>
            <button class="btn secondary grow" onClick={() => setViewing(null)}>Back</button>
            <button class="btn ghost" onClick={() => { removeAnswer(viewed.id); setViewing(null); }}>
              <Icon name="trash" size={18} />
            </button>
          </div>
        </>
      ) : stage === 'ask' ? (
        <>
          {!key && (
            <div class="notice plum" style={{ marginBottom: 14 }}>
              <Icon name="lock" size={20} />
              <div class="small">
                Ask Claude needs your own Anthropic API key, saved only on this phone.{' '}
                <button class="link-btn" onClick={() => { onClose(); setTab('more'); }}>Add it in Settings</button>. You can still download the analysis packet below and bring it to any Claude chat.
              </div>
            </div>
          )}
          <label class="field">
            <span>Your question</span>
            <textarea class="input" value={q} onInput={(e) => setQ((e.target as HTMLTextAreaElement).value)} />
          </label>
          <div class="chips" style={{ marginBottom: 16 }}>
            {STARTERS.slice(1).map((s) => (
              <Chip size="sm" label={s.length > 44 ? s.slice(0, 42) + '…' : s} onClick={() => setQ(s)} />
            ))}
          </div>
          <button class="btn block" disabled={!q.trim()} onClick={() => { setSummary(buildSummary(data, a)); setStage('preview'); }}>
            Review what will be sent
          </button>
          <button
            class="btn secondary block"
            style={{ marginTop: 10 }}
            onClick={() => download(`tide-analysis-packet-${stamp()}.md`, buildSummary(data, a), 'text/markdown')}
          >
            <Icon name="download" size={18} />
            Download analysis packet
          </button>
          {data.answers.length > 0 && (
            <>
              <div class="divider" />
              <div class="eyebrow" style={{ marginBottom: 6 }}>Saved answers (readable offline)</div>
              {data.answers.map((x) => (
                <button class="list-row" onClick={() => setViewing(x.id)}>
                  <Icon name="ai" size={18} class="faint" />
                  <div class="grow">
                    <div class="t small">{x.question}</div>
                    <div class="tiny faint">{fmtShort(x.at.slice(0, 10))}</div>
                  </div>
                  <Icon name="chevronRight" size={16} class="faint" />
                </button>
              ))}
            </>
          )}
        </>
      ) : stage === 'preview' ? (
        <>
          <p class="small muted" style={{ marginTop: 0 }}>
            This summary of patterns and statistics goes from your phone to Anthropic's API with your question. Edit or delete anything you would rather not send.
          </p>
          <textarea class="input tiny" style={{ minHeight: 260, fontFamily: 'ui-monospace, monospace' }} value={summary} onInput={(e) => setSummary((e.target as HTMLTextAreaElement).value)} />
          {err && <div class="notice rose small" style={{ marginTop: 10 }}><Icon name="alert" size={18} />{err}</div>}
          <div class="row" style={{ marginTop: 14 }}>
            <button class="btn secondary" onClick={reset}>Back</button>
            <button class="btn grow" disabled={!key || !navigator.onLine} onClick={run}>
              <Icon name="ai" size={18} />
              {!navigator.onLine ? 'Needs internet' : 'Send to Claude'}
            </button>
          </div>
        </>
      ) : (
        <>
          <div class="eyebrow" style={{ marginBottom: 8 }}>{q}</div>
          <div class="answer small">{out || 'Reading your data and checking current research…'}</div>
          {stage === 'done' && sources.length > 0 && <Sources sources={sources} />}
          {stage === 'done' && (
            <>
              <p class="tiny faint" style={{ marginTop: 14 }}>Saved to this phone. Not medical advice; bring questions to your clinician.</p>
              <button class="btn secondary block" onClick={reset}>Ask something else</button>
            </>
          )}
        </>
      )}
    </Sheet>
  );
}

function Sources({ sources }: { sources: { title: string; url: string }[] }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div class="eyebrow" style={{ marginBottom: 6 }}>Sources</div>
      {sources.map((s) => (
        <p class="tiny" style={{ margin: '4px 0' }}>
          <a href={s.url} target="_blank" rel="noopener">{s.title}</a>
        </p>
      ))}
    </div>
  );
}
