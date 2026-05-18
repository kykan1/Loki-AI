import { Router } from 'express';
import { llmComplete } from '../llm/index.js';

const router = Router();

const NUDGE_SYSTEM = `You are a math tutoring AI for the Semantic Bridge proof tool.
Your job is to provide calibrated, tiered hints to students writing mathematical proofs.
You MUST follow this strict nudge gradient — never give more help than the tier warrants:

Tier 1 (wrong_direction): Very slight nudge only. Direct toward re-reading the problem. 1 sentence max.
Tier 2 (right_path_major_gap): Identify the TYPE of missing step. Do NOT fill it in. 1-2 sentences.
Tier 3 (right_path_minor_gap): Ghost step — a faint, specific suggestion for the exact small fix. 1 sentence.
Tier 4 (correct_informal): Offer a Lean 4 or formal rewrite of that line only. 1-2 sentences.

First, classify the student state as one of: wrong_direction | right_path_major_gap | right_path_minor_gap | correct_informal
Then provide the appropriate response.

Respond as JSON: { "tier": "<tier>", "message": "<nudge text>", "ghostStep": "<ghost step text or null>" }`;

/**
 * POST /api/nudge
 * Body: { proofText: string, leanGoals?: string[], phase1Context?: string }
 * Returns: { tier, message, ghostStep }
 */
router.post('/', async (req, res) => {
  const { proofText, leanGoals, phase1Context } = req.body;
  if (!proofText) return res.status(400).json({ error: 'proofText is required' });

  const context = [
    phase1Context ? `Phase 1 strategy context:\n${phase1Context}` : '',
    leanGoals?.length ? `Current Lean 4 goals:\n${leanGoals.join('\n')}` : '',
    `Student proof so far:\n${proofText}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const raw = await llmComplete(NUDGE_SYSTEM, context, { temperature: 0.3 });
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('LLM returned non-JSON nudge');
    const parsed = JSON.parse(jsonMatch[0]);
    return res.json(parsed);
  } catch (err) {
    console.error('Nudge route error:', err);
    return res.status(500).json({ error: err.message });
  }
});

export default router;
