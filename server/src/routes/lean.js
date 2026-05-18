import { Router } from 'express';
import { spawn } from 'child_process';
import { promisify } from 'util';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import os from 'os';

const router = Router();
const TIMEOUT_MS = 30000;

/**
 * POST /api/lean
 * Body: { code: string }
 * Returns: { success: boolean, goals?: string[], error?: string, rawMessages?: unknown[] }
 */
router.post('/', async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'code is required' });

  // Create a temp file for the Lean code
  const tempDir = path.join(os.tmpdir(), 'semantic-bridge-lean');
  if (!existsSync(tempDir)) await mkdir(tempDir, { recursive: true });
  const tempFile = path.join(tempDir, `proof-${Date.now()}.lean`);

  try {
    await writeFile(tempFile, code, 'utf-8');

    const LEAN_CMD = process.env.LEAN_CMD || 'lean';
    // Spawn lean process
    const lean = spawn(LEAN_CMD, [tempFile], {
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: TIMEOUT_MS,
    });

    let stdout = '';
    let stderr = '';

    lean.stdout.on('data', (data) => {
      const chunk = data.toString();
      stdout += chunk;
      console.log('[Lean stdout]', chunk);
    });
    lean.stderr.on('data', (data) => {
      const chunk = data.toString();
      stderr += chunk;
      console.error('[Lean stderr]', chunk);
    });

    const exitCode = await new Promise((resolve, reject) => {
      lean.on('close', resolve);
      lean.on('error', reject);
      setTimeout(() => {
        lean.kill();
        resolve(1);
      }, TIMEOUT_MS);
    });

    // Parse Lean output for goals and errors
    const messages = [];
    const hasError = exitCode !== 0 && stderr.trim().length > 0;

    if (stderr.trim()) {
      const lines = stderr.trim().split('\n');
      lines.forEach((line) => {
        const errorMatch = line.match(/^(.*?):(\d+):(\d+):\s*(error|warning):\s*(.*)$/);
        if (errorMatch) {
          messages.push({
            severity: errorMatch[3],
            message: errorMatch[4],
            line: parseInt(errorMatch[2], 10),
          });
        } else {
          messages.push({ severity: 'error', message: line });
        }
      });
    }

    return res.json({
      success: !hasError,
      goals: [], // Lean command-line doesn't easily expose goals; would need lake serve for full LSP
      rawMessages: messages,
      stderr: stderr.trim(),
      stdout: stdout.trim(),
    });
  } catch (err) {
    console.error('Lean subprocess error:', err);
    return res.json({ success: false, error: err.message });
  } finally {
    // Cleanup temp file
    try { await unlink(tempFile); } catch {}
  }
});

export default router;
