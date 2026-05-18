import { Router } from 'express';
import { llmComplete } from '../llm/index.js';

const router = Router();

const SKELETON_SYSTEM = `You are a Lean 4 proof skeleton generator for the Semantic Bridge math tutoring tool.
Given a proof problem and a sequence of high-level strategy blocks, generate a minimal Lean 4 proof skeleton where every sub-goal is filled with \`sorry\`.
The skeleton should reflect the structural path implied by the blocks for the specific theorem.
If the blocks are completely irrelevant to the theorem (e.g. induction blocks on a continuity problem), output a single line comment: -- STRATEGY_MISMATCH
Otherwise return ONLY valid Lean 4 code. No prose, no markdown fences.`;

/**
 * POST /api/compile
 * Body: { blocks: Array<{ id, label, category, description }>, edges: Array<{ source, target }> }
 * Returns: { success: boolean, skeleton: string, brokenBlockId?: string, error?: string }
 */
router.post('/', async (req, res) => {
  const { blocks, edges, problem } = req.body;
  if (!blocks || !Array.isArray(blocks)) {
    return res.status(400).json({ error: 'blocks array is required' });
  }

  const edgeSet = edges || [];

  const orderedLabels = edgeSet.length
    ? buildOrderedSequence(blocks, edgeSet)
    : blocks.map((b) => b.label);

  const blockSummary = orderedLabels
    .map((label, i) => `${i + 1}. ${label}`)
    .join('\n');

  const problemSection = problem
    ? `Theorem to prove: ${problem.statement}\nLean 4 signature: ${problem.lean4}\n\n`
    : '';

  try {
    const skeleton = await llmComplete(
      SKELETON_SYSTEM,
      `${problemSection}Proof strategy blocks (in order):\n${blockSummary}`
    );

    // Detect strategy mismatch flagged by LLM
    if (skeleton.trim().startsWith('-- STRATEGY_MISMATCH')) {
      return res.json({
        success: false,
        skeleton,
        brokenBlockId: blocks[0]?.id ?? null,
        leanMessages: [],
        mismatch: true,
      });
    }

    // Send skeleton to Lean 4 for structural check
    const leanRes = await fetch(
      `http://localhost:${process.env.PORT || 3001}/api/lean`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: skeleton }),
      }
    );
    const leanData = await leanRes.json();

    return res.json({
      success: leanData.success,
      skeleton,
      brokenBlockId: leanData.success ? null : findBrokenBlock(blocks, leanData),
      leanMessages: leanData.rawMessages ?? [],
    });
  } catch (err) {
    console.error('Compile route error:', err);
    return res.status(500).json({ success: false, error: err.message });
  }
});

function buildOrderedSequence(blocks, edges) {
  const blockMap = Object.fromEntries(blocks.map((b) => [b.id, b]));
  const inDegree = {};
  const adj = {};
  blocks.forEach((b) => { inDegree[b.id] = 0; adj[b.id] = []; });
  edges.forEach(({ source, target }) => {
    adj[source].push(target);
    inDegree[target] = (inDegree[target] || 0) + 1;
  });
  const queue = blocks.filter((b) => inDegree[b.id] === 0).map((b) => b.id);
  const result = [];
  while (queue.length) {
    const id = queue.shift();
    if (blockMap[id]) result.push(blockMap[id].label);
    (adj[id] || []).forEach((next) => {
      inDegree[next]--;
      if (inDegree[next] === 0) queue.push(next);
    });
  }
  return result;
}

function findBrokenBlock(blocks, leanData) {
  // Heuristic: try to map first Lean error line to a block index
  const msgs = leanData.rawMessages || [];
  const firstError = msgs.find((m) => m.severity === 'error');
  if (!firstError || !firstError.pos) return blocks[blocks.length - 1]?.id ?? null;
  const lineIdx = Math.floor(firstError.pos.line / 3);
  return blocks[Math.min(lineIdx, blocks.length - 1)]?.id ?? null;
}

/**
 * POST /api/compile/tag
 * Body: { label: string }
 * Returns: { category: BlockCategory }
 */
router.post('/tag', async (req, res) => {
  const { label, problem } = req.body;
  if (!label) return res.status(400).json({ error: 'label is required' });

  const contextLine = problem
    ? `\nThe theorem being proved is: "${problem.statement}". Use this context to pick the most accurate category.`
    : '';

  const TAG_SYSTEM = `You are a math proof strategy classifier.${contextLine}
Given a short description of a proof move, return the single best category from:
bound | contradiction | induction | squeeze | bypass | custom
Respond with ONLY the category word, nothing else.`;

  try {
    const raw = await llmComplete(TAG_SYSTEM, label, { maxTokens: 10 });
    const valid = ['bound', 'contradiction', 'induction', 'squeeze', 'bypass', 'custom'];
    const category = valid.find((c) => raw.trim().toLowerCase().includes(c)) ?? 'custom';
    return res.json({ category });
  } catch (err) {
    return res.json({ category: 'custom' });
  }
});

/**
 * POST /api/compile/progress
 * Body: { blocks, edges, problem }
 * Returns: { score: number, feedback: string }
 */
router.post('/progress', async (req, res) => {
  const { blocks, edges, problem } = req.body;
  if (!blocks || !Array.isArray(blocks)) {
    return res.status(400).json({ error: 'blocks array is required' });
  }
  if (!problem) {
    return res.status(400).json({ error: 'problem is required for progress check' });
  }

  const edgeSet = edges || [];
  const orderedLabels = edgeSet.length
    ? buildOrderedSequence(blocks, edgeSet)
    : blocks.map((b) => b.label);

  const blockSummary = orderedLabels.map((label, i) => `${i + 1}. ${label}`).join('\n');

  const PROGRESS_SYSTEM = `You are evaluating a math proof strategy sketch.
Given a theorem and a sequence of high-level proof strategy blocks, estimate how complete and viable this strategy is toward a valid proof.
Consider: Does it cover all necessary logical steps? Are any critical steps missing? Could this strategy actually prove the theorem?
Respond ONLY with valid JSON in this exact format (no extra text): {"score": <integer 0-100>, "feedback": "<one concise sentence about what is missing or what works>"}\nScore 0-30 = fundamentally wrong approach. 30-60 = partially correct but major gaps. 60-85 = reasonable but incomplete. 85-100 = strong strategy, likely complete.`;

  const prompt = `Theorem: ${problem.statement}\nLean 4 signature: ${problem.lean4}\n\nProof strategy blocks (in order):\n${blockSummary}`;

  try {
    const raw = await llmComplete(PROGRESS_SYSTEM, prompt, { maxTokens: 120 });
    const jsonMatch = raw.match(/\{[\s\S]*?\}/);
    if (!jsonMatch) return res.json({ score: 0, feedback: 'Could not parse evaluation.' });
    const parsed = JSON.parse(jsonMatch[0]);
    return res.json({ score: Number(parsed.score) || 0, feedback: String(parsed.feedback) || '' });
  } catch (err) {
    console.error('Progress route error:', err);
    return res.status(500).json({ score: 0, feedback: 'Error during evaluation.' });
  }
});

export default router;
