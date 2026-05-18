import OpenAI from 'openai';

let _client;
function getClient() {
  if (!_client) _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  return _client;
}

export async function completeOpenAI(system, user, opts = {}) {
  const client = getClient();
  const response = await client.chat.completions.create({
    model: opts.model || 'gpt-4o',
    temperature: opts.temperature ?? 0.2,
    max_tokens: opts.maxTokens || 1024,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
  });
  return response.choices[0].message.content ?? '';
}
