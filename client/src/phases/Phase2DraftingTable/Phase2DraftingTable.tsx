import { useEffect, useMemo, useState } from 'react';
import { DiagramPane } from '../../components/DiagramPane/DiagramPane';

interface Props {
  phase1Context: string;
}

interface LeanState {
  status: 'idle' | 'checking' | 'valid' | 'invalid';
  message: string;
}

interface NudgeState {
  tier?: string;
  message?: string;
  ghostStep?: string | null;
}

const LS_PHASE2 = 'lokiPhase2Draft';

function loadDraft(): { intent: string; proofText: string } {
  try {
    const raw = localStorage.getItem(LS_PHASE2);
    return raw ? JSON.parse(raw) : { intent: '', proofText: '' };
  } catch {
    return { intent: '', proofText: '' };
  }
}

function initialProofFromContext(context: string) {
  if (!context.trim()) return '';
  return `-- Phase 1 strategy context\n${context.split('\n').map((line) => `-- ${line}`).join('\n')}\n\n`;
}

export function Phase2DraftingTable({ phase1Context }: Props) {
  const saved = useMemo(loadDraft, []);
  const [intent, setIntent] = useState(saved.intent || phase1Context);
  const [proofText, setProofText] = useState(saved.proofText || initialProofFromContext(phase1Context));
  const [leanState, setLeanState] = useState<LeanState>({ status: 'idle', message: 'Lean will check after you start drafting.' });
  const [nudge, setNudge] = useState<NudgeState>({});
  const [isNudging, setIsNudging] = useState(false);

  useEffect(() => {
    localStorage.setItem(LS_PHASE2, JSON.stringify({ intent, proofText }));
  }, [intent, proofText]);

  useEffect(() => {
    if (!proofText.trim() || proofText.trim().startsWith('--')) {
      setLeanState({ status: 'idle', message: 'Lean will check after you start drafting.' });
      return;
    }

    setLeanState((prev) => ({ ...prev, status: 'checking', message: 'Checking draft structure...' }));
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/lean', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: proofText }),
        });
        const data = await res.json();
        setLeanState({
          status: data.success ? 'valid' : 'invalid',
          message: data.success ? 'Lean accepts this draft.' : data.stderr || data.error || 'Lean found a gap in the draft.',
        });
      } catch {
        setLeanState({ status: 'invalid', message: 'Could not reach Lean checker.' });
      }
    }, 700);

    return () => window.clearTimeout(timer);
  }, [proofText]);

  async function requestNudge() {
    if (!proofText.trim()) return;
    setIsNudging(true);
    try {
      const res = await fetch('/api/nudge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proofText, phase1Context }),
      });
      const data = await res.json();
      setNudge(data);
    } catch {
      setNudge({ message: 'Could not generate a hint right now.', ghostStep: null });
    } finally {
      setIsNudging(false);
    }
  }

  const leanColor = leanState.status === 'valid'
    ? 'var(--green-check)'
    : leanState.status === 'invalid'
    ? 'var(--red-pen)'
    : 'var(--ink-light)';

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{
        padding: '10px 20px',
        borderBottom: '1px solid var(--border-ink)',
        background: 'var(--parchment-dark)',
        display: 'flex',
        alignItems: 'baseline',
        gap: 12,
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--ink-light)' }}>
          Phase 2
        </span>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>Drafting Table</h1>
        <span style={{ fontSize: 12, fontStyle: 'italic', color: 'var(--ink-light)', marginLeft: 4 }}>
          Turn the sketch into a checked proof draft.
        </span>
      </div>

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '280px minmax(360px, 1fr) 340px', minHeight: 0 }}>
        <section style={{ padding: 16, borderRight: '1px solid var(--border-ink)', background: 'var(--sidebar-bg)', overflow: 'auto' }}>
          <h2 style={{ margin: '0 0 8px', fontSize: 14 }}>Intent</h2>
          <textarea
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
            style={{
              width: '100%',
              minHeight: 220,
              resize: 'vertical',
              background: 'var(--parchment)',
              border: '1px solid var(--border-ink)',
              borderRadius: 6,
              padding: 10,
              fontFamily: 'Lora, Georgia, serif',
              color: 'var(--ink)',
              lineHeight: 1.45,
            }}
          />
          {phase1Context && (
            <details style={{ marginTop: 14, fontSize: 12, color: 'var(--ink-light)' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Phase 1 context</summary>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'Lora, Georgia, serif', lineHeight: 1.45 }}>{phase1Context}</pre>
            </details>
          )}
        </section>

        <section style={{ position: 'relative', padding: 16, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <h2 style={{ margin: 0, fontSize: 14 }}>Proof Draft</h2>
            <span style={{ color: leanColor, fontSize: 12, fontStyle: 'italic' }}>{leanState.status === 'checking' ? 'Checking...' : leanState.status}</span>
            <button
              onClick={requestNudge}
              disabled={!proofText.trim() || isNudging}
              style={{
                marginLeft: 'auto',
                background: 'var(--ink)',
                color: 'var(--parchment)',
                border: '1px solid var(--ink)',
                borderRadius: 4,
                padding: '6px 12px',
                cursor: !proofText.trim() || isNudging ? 'not-allowed' : 'pointer',
                opacity: !proofText.trim() || isNudging ? 0.5 : 1,
                fontFamily: 'Lora, Georgia, serif',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {isNudging ? 'Reading...' : 'Request Hint'}
            </button>
          </div>

          <textarea
            value={proofText}
            onChange={(e) => setProofText(e.target.value)}
            spellCheck={false}
            style={{
              flex: 1,
              width: '100%',
              minHeight: 0,
              resize: 'none',
              background: '#fbf7ef',
              border: '1px solid var(--border-ink)',
              borderRadius: 6,
              padding: 14,
              fontFamily: 'Consolas, Menlo, monospace',
              color: 'var(--ink)',
              lineHeight: 1.5,
              fontSize: 13,
            }}
          />

          {nudge.ghostStep && (
            <div style={{
              position: 'absolute',
              left: 34,
              right: 34,
              bottom: 92,
              border: '1px dashed var(--border-ink)',
              background: 'rgba(245,240,232,0.9)',
              borderRadius: 6,
              padding: '10px 12px',
              color: 'var(--ink-light)',
              fontSize: 12,
              fontStyle: 'italic',
              pointerEvents: 'none',
            }}>
              {nudge.ghostStep}
            </div>
          )}

          <div style={{ marginTop: 10, color: leanColor, fontSize: 12, maxHeight: 56, overflow: 'auto', whiteSpace: 'pre-wrap' }}>
            {leanState.message}
          </div>

          {nudge.message && (
            <div style={{ marginTop: 8, color: 'var(--ink-light)', fontSize: 12, fontStyle: 'italic' }}>
              {nudge.message}
            </div>
          )}
        </section>

        <aside style={{ padding: 16, borderLeft: '1px solid var(--border-ink)', background: 'var(--sidebar-bg)', overflow: 'auto' }}>
          <DiagramPane proofText={proofText} phase1Context={phase1Context} />
        </aside>
      </div>
    </div>
  );
}
