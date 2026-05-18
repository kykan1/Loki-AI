import React from 'react';
import type { CompileStatus } from '../../types';

interface Props {
  status: CompileStatus;
  skeleton?: string;
  onCompile: () => void;
  blockCount: number;
  edgeCount: number;
  onProceedToPhase2: () => void;
  progressScore?: number | null;
  progressFeedback?: string;
  onCheckProgress: () => void;
  isCheckingProgress?: boolean;
  hasSelectedProblem?: boolean;
  hasCurrentSanityCheck?: boolean;
}

export function CompilerStatus({ status, skeleton, onCompile, blockCount, edgeCount, onProceedToPhase2, progressScore, progressFeedback, onCheckProgress, isCheckingProgress, hasSelectedProblem, hasCurrentSanityCheck }: Props) {
  const canCompile = blockCount >= 2 && edgeCount >= 1;
  const canCheckProgress = hasSelectedProblem && blockCount >= 1 && !!hasCurrentSanityCheck;
  const scoreColor = progressScore == null ? '#c4b48a' : progressScore >= 85 ? '#15803d' : progressScore >= 60 ? '#92400e' : '#b91c1c';

  const bannerStyle: React.CSSProperties = {
    padding: '10px 16px',
    borderTop: '1px solid var(--border-ink)',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    background:
      status === 'success'
        ? 'rgba(21,128,61,0.08)'
        : status === 'error' || status === 'mismatch'
        ? 'rgba(185,28,28,0.08)'
        : 'var(--parchment-dark)',
    fontFamily: 'Lora, Georgia, serif',
    fontSize: 13,
    flexShrink: 0,
  };

  return (
    <div style={{ ...bannerStyle, flexWrap: 'wrap', rowGap: 8 }}>
      <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
        <button
          onClick={onCompile}
          disabled={!canCompile || status === 'compiling'}
          style={{
            background: canCompile ? 'var(--ink)' : 'var(--parchment-dark)',
            color: canCompile ? 'var(--parchment)' : 'var(--ink-light)',
            border: '1px solid var(--border-ink)',
            borderRadius: 4,
            padding: '6px 14px',
            cursor: canCompile && status !== 'compiling' ? 'pointer' : 'not-allowed',
            fontFamily: 'Lora, Georgia, serif',
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            opacity: !canCompile ? 0.5 : 1,
          }}
        >
          {status === 'compiling' ? 'Checking path…' : 'Run Sanity Check'}
        </button>
        <button
          onClick={onCheckProgress}
          disabled={!canCheckProgress || !!isCheckingProgress}
          title={!hasSelectedProblem ? 'Choose a problem first' : !hasCurrentSanityCheck ? 'Run Sanity Check first' : undefined}
          style={{
            background: 'var(--parchment-dark)',
            color: canCheckProgress ? 'var(--ink)' : 'var(--ink-light)',
            border: '1px solid var(--border-ink)',
            borderRadius: 4,
            padding: '6px 14px',
            cursor: canCheckProgress && !isCheckingProgress ? 'pointer' : 'not-allowed',
            fontFamily: 'Lora, Georgia, serif',
            fontSize: 12,
            fontWeight: 600,
            whiteSpace: 'nowrap',
            opacity: !canCheckProgress ? 0.5 : 1,
          }}
        >
          {isCheckingProgress ? 'Evaluating…' : 'Check Progress'}
        </button>
      </div>

      {status === 'idle' && (
        <span style={{ color: 'var(--ink-light)', fontStyle: 'italic' }}>
          {blockCount < 2
            ? 'Add at least 2 blocks to begin.'
            : edgeCount < 1
            ? 'Connect your blocks with arrows, then run Sanity Check.'
            : 'Run Sanity Check to save this proof path before checking progress.'}
        </span>
      )}

      {status === 'compiling' && (
        <span style={{ color: 'var(--ink-light)', fontStyle: 'italic' }}>
          Generating skeleton proof and checking structure…
        </span>
      )}

      {status === 'success' && (
        <>
          <span style={{ color: 'var(--green-check)', fontWeight: 600 }}>
            ✓ Path looks traversable — this could work. (Structure only, not correctness.)
          </span>
          <button
            onClick={onProceedToPhase2}
            style={{
              marginLeft: 8,
              background: 'var(--green-check)',
              color: '#fff',
              border: 'none',
              borderRadius: 4,
              padding: '6px 14px',
              cursor: 'pointer',
              fontFamily: 'Lora, Georgia, serif',
              fontSize: 12,
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}
          >
            Proceed to Phase 2 →
          </button>
        </>
      )}

      {status === 'error' && (
        <span style={{ color: 'var(--red-pen)', fontWeight: 600 }}>
          ✗ Logical gap detected — a highlighted block needs attention.
        </span>
      )}

      {status === 'mismatch' && (
        <span style={{ color: 'var(--red-pen)', fontWeight: 600 }}>
          ✗ Strategy mismatch — these blocks don't map to the chosen theorem. Try different moves.
        </span>
      )}

      {progressScore != null && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0, marginLeft: 4 }}>
          <div style={{ position: 'relative', width: 80, height: 8, background: 'var(--border-ink)', borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, height: '100%', width: `${progressScore}%`, background: scoreColor, borderRadius: 4, transition: 'width 0.4s ease' }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color: scoreColor, whiteSpace: 'nowrap' }}>
            {progressScore}%
          </span>
          {progressFeedback && (
            <span style={{ fontSize: 12, color: 'var(--ink-light)', fontStyle: 'italic', maxWidth: 320 }}>
              {progressFeedback}
            </span>
          )}
          {progressScore >= 85 && (
            <button
              onClick={onProceedToPhase2}
              style={{
                marginLeft: 4,
                background: 'var(--green-check)',
                color: '#fff',
                border: 'none',
                borderRadius: 4,
                padding: '6px 14px',
                cursor: 'pointer',
                fontFamily: 'Lora, Georgia, serif',
                fontSize: 12,
                fontWeight: 600,
                whiteSpace: 'nowrap',
              }}
            >
              Proceed to Phase 2 →
            </button>
          )}
        </div>
      )}

      {skeleton && (status === 'success' || status === 'error') && (
        <details style={{ marginLeft: 'auto' }}>
          <summary
            style={{
              cursor: 'pointer',
              fontSize: 11,
              color: 'var(--ink-light)',
              userSelect: 'none',
            }}
          >
            View skeleton
          </summary>
          <pre
            style={{
              position: 'absolute',
              bottom: 52,
              right: 16,
              background: 'var(--parchment)',
              border: '1px solid var(--border-ink)',
              borderRadius: 4,
              padding: '10px 14px',
              fontSize: 11,
              fontFamily: 'monospace',
              color: 'var(--ink)',
              maxWidth: 480,
              maxHeight: 240,
              overflow: 'auto',
              zIndex: 100,
              whiteSpace: 'pre-wrap',
              boxShadow: '0 4px 12px rgba(44,36,22,0.12)',
            }}
          >
            {skeleton}
          </pre>
        </details>
      )}
    </div>
  );
}
