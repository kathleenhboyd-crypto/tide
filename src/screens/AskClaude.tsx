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
  const { data, a, saveAnswer, removeAnswer, setTab, toast } = useApp();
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
      sub={viewed ? viewed.question : 'Personal analysis of your patterns, with current research.'}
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
          <label class="field">
            <span>Your question</span>
            <textarea class="input" value={q} onInput={(e) => setQ((e.target as HTMLTextAreaElement).value)} />
          </label>
          <div class="chips" style={{ marginBottom: 16 }}>
            {STARTERS.slice(1).map((s) => (
              <Chip size="sm" label={s.length > 44 ? s.slice(0, 42) + '…' : s} onClick={() => setQ(s)} />
            ))}
          </div>

          <div class="card soft tight" style={{ marginBottom: 12 }}>
            <div class="row" style={{ alignItems: 'flex-start' }}>
              <span class="card-icon"><Icon name="ai" size={20} /></span>
              <div class="grow">
                <div style={{ fontWeight: 600 }}>Ask in your Claude app (free)</div>
                <div class="tiny muted" style={{ marginTop: 2 }}>
                  Copies your question plus a summary of your patterns. Open the Claude app, start a new chat, and paste. Uses your existing Claude plan.
                </div>
              </div>
            </div>
            <div class="row" style={{ marginTop: 12 }}>
              <button class="btn grow" disabled={!q.trim()} onClick={async () => toast((await copyText(packetText(q, buildSummary(data, a)))) ? 'Copied. Paste it into a new Claude chat.' : 'Could not copy. Use Download instead.')}>
                <Icon name="doc" size={18} />
                Copy for Claude
              </button>
              <button class="btn secondary" aria-label="Download analysis packet" onClick={() => download(`tide-analysis-packet-${stamp()}.md`, packetText(q, buildSummary(data, a)), 'text/markdown')}>
                <Icon name="download" size={18} />
                File
              </button>
            </div>
          </div>

          {key ? (
            <button class="btn secondary block" disabled={!q.trim()} onClick={() => { setSummary(buildSummary(data, a)); setStage('preview'); }}>
              <Icon name="sparkle" size={18} />
              Answer here in Tide (uses your API key)
            </button>
          ) : (
            <p class="tiny faint" style={{ margin: '4px 2px 0' }}>
              Prefer answers inside Tide? That needs a separate pay-as-you-go Anthropic API key.{' '}
              <button class="link-btn tiny" onClick={() => { onClose(); setTab('more'); }}>Set it up in You</button>
            </p>
          )}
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

/** The text you paste into a Claude chat: your question, how to answer, then your data summary. */
export function packetText(question: string, summary: string): string {
  return [
    question.trim(),
    '',
    'Please analyze my Tide data summary below. Use current, high-quality research (guidelines, large cohorts like SWAN, systematic reviews, and careful interpreters like Dr. Gillian Goddard) and say how strong the evidence is for each point. Offer more than one possible explanation where the data allows, give practical suggestions, and tell me clearly what is worth raising with my doctor. Plain language, no em dashes.',
    '',
    summary,
  ].join('\n');
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const t = document.createElement('textarea');
      t.value = text;
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      const ok = document.execCommand('copy');
      t.remove();
      return ok;
    } catch {
      return false;
    }
  }
}
