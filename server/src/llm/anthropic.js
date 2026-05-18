import Anthropic from '@anthropic-ai/sdk';

let _client;
function getClient() {
  if (!_client) _client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return _client;
}

export async function completeAnthropic(system, user, opts = {}) {
  const client = getClient();
  const response = await client.messages.create({
    model: opts.model || 'claude-opus-4-5',
    max_tokens: opts.maxTokens || 1024,
    temperature: opts.temperature ?? 0.2,
    system,
    messages: [{ role: 'user', content: user }],
  });
  return response.content[0]?.text ?? '';
}
