import Anthropic from '@anthropic-ai/sdk';

const SYSTEM = `You are the analysis companion inside Tide, a private cycle and perimenopause tracker. The person is in her 40s and wants to understand what her body is doing and why, as she moves toward menopause.

How to answer:
- Use her data summary as the main evidence. Quote her own numbers and dates.
- Search the web for current, high-quality evidence when it helps: guidelines (Menopause Society, ACOG, NICE), large cohorts like SWAN, systematic reviews, and careful science communicators such as Dr. Gillian Goddard's Hot Flash newsletter. Prefer these over single small studies or headlines.
- Grade how solid each claim is: Strong, Moderate, Early, or Weak evidence, and say so plainly.
- Offer more than one explanation when the data allows: hormonal shifts, plus other common causes such as thyroid, iron, sleep, stress, training load, medications. Say what would help tell them apart.
- Give practical, specific suggestions she can try or track next.
- Say clearly when something meets the threshold to raise with a doctor, and what to ask for. Do not diagnose.
- Plain, warm, direct language. Short paragraphs and short headed sections. No em dashes. Avoid filler and hype.`;

export interface AskResult {
  text: string;
  sources: { title: string; url: string }[];
}

export async function askClaude(opts: {
  apiKey: string;
  model: string;
  summary: string;
  question: string;
  onText?: (soFar: string) => void;
}): Promise<AskResult> {
  // Runs entirely in the browser with the user's own key, stored only on her device.
  const client = new Anthropic({ apiKey: opts.apiKey, dangerouslyAllowBrowser: true });
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: 'user',
      content: `Here is my Tide data summary:\n\n<summary>\n${opts.summary}\n</summary>\n\nMy question: ${opts.question}`,
    },
  ];

  let text = '';
  const sources = new Map<string, string>();

  for (let turn = 0; turn < 4; turn++) {
    const stream = client.beta.messages.stream({
      model: opts.model,
      max_tokens: 16000,
      system: SYSTEM,
      messages,
      tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 5 }],
      output_config: { effort: 'medium' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    stream.on('text', (delta) => {
      text += delta;
      opts.onText?.(text);
    });
    const msg = await stream.finalMessage();

    for (const block of msg.content) {
      if (block.type === 'text' && block.citations) {
        for (const c of block.citations) {
          if (c.type === 'web_search_result_location') sources.set(c.url, c.title ?? c.url);
        }
      }
    }

    if (msg.stop_reason === 'refusal') {
      text += '\n\nClaude could not answer this question. Try rephrasing it.';
      break;
    }
    if (msg.stop_reason === 'pause_turn') {
      // A long web search paused the turn; send the partial turn back so it can continue.
      messages.push({ role: 'assistant', content: msg.content });
      continue;
    }
    break;
  }

  return { text: text.trim(), sources: [...sources.entries()].map(([url, title]) => ({ url, title })) };
}

export function describeError(e: unknown): string {
  if (e instanceof Anthropic.AuthenticationError) return 'That API key was not accepted. Check it in Settings.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'This API key does not have permission for that model or tool.';
  if (e instanceof Anthropic.RateLimitError) return 'Rate limited. Wait a minute and try again.';
  if (e instanceof Anthropic.BadRequestError) return `The request was rejected: ${e.message}`;
  if (e instanceof Anthropic.APIConnectionError) return 'Could not reach Claude. Ask Claude needs an internet connection.';
  if (e instanceof Anthropic.APIError) return `Claude returned an error (${e.status}). Try again shortly.`;
  return 'Something went wrong. Try again.';
}
