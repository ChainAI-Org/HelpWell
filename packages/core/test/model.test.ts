import { describe, expect, it } from 'vitest';
import { OpenRouterModel } from '../src/agent.js';
import { type HelpWellError, isHelpWellError } from '../src/index.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('OpenRouterModel', () => {
  it('constructs without a key and refuses each call instead, so the API can degrade', async () => {
    let calls = 0;
    const model = new OpenRouterModel({
      apiKey: '',
      fetch: async () => {
        calls++;
        return jsonResponse({});
      },
    });

    const error = (await model.chat({ model: 'm', messages: [] }).catch((e) => e)) as unknown;
    expect(isHelpWellError(error)).toBe(true);
    expect((error as HelpWellError).code).toBe('not_configured');
    await expect(model.embed({ model: 'm', input: ['x'] })).rejects.toMatchObject({
      code: 'not_configured',
    });
    expect(calls).toBe(0);
  });

  it('sends the key with a timeout signal, and only keeps tool arguments that are objects', async () => {
    const seen: { url: string; init: RequestInit }[] = [];
    const model = new OpenRouterModel({
      apiKey: 'sk-test',
      fetch: async (url, init) => {
        seen.push({ url: String(url), init: init ?? {} });
        return jsonResponse({
          model: 'anthropic/claude-sonnet-4.5',
          choices: [
            {
              message: {
                content: 'Hi',
                tool_calls: [
                  { id: 'c1', function: { name: 'search_docs', arguments: '{"query":"export"}' } },
                  { id: 'c2', function: { name: 'read_changelog', arguments: '[1,2,3]' } },
                  { id: 'c3', function: { name: 'look_up_user', arguments: 'not json' } },
                ],
              },
              finish_reason: 'tool_calls',
            },
          ],
          usage: { prompt_tokens: 10, completion_tokens: 5, cost: 0.001 },
        });
      },
    });

    const response = await model.chat({
      model: 'anthropic/claude-sonnet-4.5',
      messages: [{ role: 'user', content: 'hi' }],
    });

    const first = seen[0]!;
    expect(first.url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect((first.init.headers as Record<string, string>).authorization).toBe('Bearer sk-test');
    expect(first.init.signal).toBeInstanceOf(AbortSignal);
    expect(response.toolCalls.map((c) => c.arguments)).toEqual([{ query: 'export' }, {}, {}]);
    expect(response.wantsTools).toBe(true);
    expect(response.usage.costUsd).toBe(0.001);
  });

  it('marks the stable prefix for models that only cache what is marked', async () => {
    const bodies: Record<string, unknown>[] = [];
    const model = new OpenRouterModel({
      apiKey: 'sk-test',
      fetch: async (_url, init) => {
        bodies.push(JSON.parse(String(init?.body)));
        return jsonResponse({ choices: [{ message: { content: 'ok' } }] });
      },
    });
    const messages = [
      { role: 'system' as const, content: 'stable\n\nturn', cachePrefix: 6 },
      { role: 'user' as const, content: 'hi' },
    ];
    await model.chat({ model: 'anthropic/claude-sonnet-5.5', messages });
    await model.chat({ model: 'openai/gpt-5', messages });
    const [anthropic, openai] = bodies as { messages: { content: unknown }[] }[];
    expect(anthropic!.messages[0]!.content).toEqual([
      { type: 'text', text: 'stable', cache_control: { type: 'ephemeral' } },
      { type: 'text', text: '\n\nturn' },
    ]);
    expect(anthropic!.messages[1]!.content).toBe('hi');
    // Cached on its own when the prefix repeats: sent as plain text.
    expect(openai!.messages[0]!.content).toBe('stable\n\nturn');
  });

  it('marks a message that is all prefix as one cached block', async () => {
    const bodies: { messages: { content: unknown }[] }[] = [];
    const model = new OpenRouterModel({
      apiKey: 'sk-test',
      fetch: async (_url, init) => {
        bodies.push(JSON.parse(String(init?.body)));
        return jsonResponse({ choices: [{ message: { content: 'ok' } }] });
      },
    });
    await model.chat({
      model: 'google/gemini-3-pro',
      messages: [
        { role: 'system', content: 'all stable', cachePrefix: 10 },
        { role: 'user', content: 'hi' },
      ],
    });
    expect(bodies[0]!.messages[0]!.content).toEqual([
      { type: 'text', text: 'all stable', cache_control: { type: 'ephemeral' } },
    ]);
  });

  it('gives up on a hung upstream, so the agent reaches its fallback', async () => {
    const model = new OpenRouterModel({
      apiKey: 'sk-test',
      timeoutMs: { chat: 20 },
      fetch: (_url, init) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('The operation was aborted.', 'AbortError')),
          );
        }),
    });

    const error = (await model.chat({ model: 'm', messages: [] }).catch((e) => e)) as unknown;
    expect(isHelpWellError(error)).toBe(true);
    expect((error as HelpWellError).code).toBe('upstream_failed');
    expect((error as HelpWellError).message).toMatch(/did not answer/);
  });

  it('reports a rejected key as not_configured rather than as an outage', async () => {
    const model = new OpenRouterModel({
      apiKey: 'sk-bad',
      fetch: async () => jsonResponse({ error: { message: 'bad key' } }, 401),
    });
    await expect(model.embed({ model: 'm', input: ['x'] })).rejects.toMatchObject({
      code: 'not_configured',
    });
  });

  it('names the fix when the key is out of credit, keeping OpenRouter’s words', async () => {
    const upstream =
      'This request requires more credits, or fewer max_tokens. You requested up to 16000 tokens, but can only afford 4000.';
    const model = new OpenRouterModel({
      apiKey: 'sk-low',
      fetch: async () => jsonResponse({ error: { message: upstream, code: 402 } }, 402),
    });
    const error = await model
      .chat({ model: 'm', messages: [{ role: 'user', content: 'x' }] })
      .catch((e: unknown) => e);
    expect(isHelpWellError(error)).toBe(true);
    expect((error as HelpWellError).message).toContain('openrouter.ai/settings/credits');
    expect((error as HelpWellError).publicMessage).toContain('out of credit');
    expect((error as HelpWellError).details).toMatchObject({ status: 402, upstream });
  });

  it('honours the caller’s own abort signal', async () => {
    const controller = new AbortController();
    controller.abort();
    const model = new OpenRouterModel({
      apiKey: 'sk-test',
      fetch: async (_url, init) => {
        if (init?.signal?.aborted) throw new DOMException('aborted', 'AbortError');
        return jsonResponse({});
      },
    });
    await expect(
      model.chat({ model: 'm', messages: [], signal: controller.signal }),
    ).rejects.toMatchObject({ code: 'upstream_failed' });
  });
});
