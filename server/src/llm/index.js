import { completeOpenAI } from './openai.js';
import { completeAnthropic } from './anthropic.js';

/**
 * Provider-agnostic LLM call.
 * @param {string} system  System prompt
 * @param {string} user    User message
 * @param {object} opts    Optional overrides { temperature, maxTokens }
 * @returns {Promise<string>}
 */
export async function llmComplete(system, user, opts = {}) {
  const provider = (process.env.LLM_PROVIDER || 'openai').toLowerCase();
  if (provider === 'anthropic') {
    return completeAnthropic(system, user, opts);
  }
  return completeOpenAI(system, user, opts);
}
