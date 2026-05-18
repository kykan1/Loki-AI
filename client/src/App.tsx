import { useState } from 'react';
import { Phase1Sketchpad } from './phases/Phase1Sketchpad/Phase1Sketchpad';
import { Phase2DraftingTable } from './phases/Phase2DraftingTable/Phase2DraftingTable';

type Phase = 1 | 2 | 3;

const PHASE_META: { id: Phase; label: string; subtitle: string }[] = [
  { id: 1, label: 'Sketchpad', subtitle: 'Vague strategy' },
  { id: 2, label: 'Drafting Table', subtitle: 'Formal writing' },
  { id: 3, label: 'Independence', subtitle: 'On your own' },
];

function App() {
  const [phase1Context, setPhase1Context] = useState(() => localStorage.getItem('lokiPhase1Context') ?? '');
  const [activePhase, setActivePhase] = useState<Phase>(() => (phase1Context ? 2 : 1));
  const [unlockedPhases, setUnlockedPhases] = useState<Set<Phase>>(() => new Set(phase1Context ? [1, 2] : [1]));

  function handlePhase1Complete(context: string) {
    setPhase1Context(context);
    localStorage.setItem('lokiPhase1Context', context);
    setUnlockedPhases((prev) => new Set([...prev, 2]));
    setActivePhase(2);
  }

  return (
    <div
      style={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--parchment)',
      }}
    >
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          borderBottom: '2px solid var(--border-ink)',
          background: 'var(--parchment)',
          padding: '0 20px',
          flexShrink: 0,
          gap: 24,
        }}
      >
        <span
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: 'var(--ink)',
            letterSpacing: 0,
            paddingRight: 20,
            borderRight: '1px solid var(--border-ink)',
          }}
        >
          Semantic Bridge
        </span>

        <nav style={{ display: 'flex', gap: 4 }}>
          {PHASE_META.map((phase) => {
            const isActive = activePhase === phase.id;
            const isUnlocked = unlockedPhases.has(phase.id);
            return (
              <button
                key={phase.id}
                onClick={() => isUnlocked && setActivePhase(phase.id)}
                disabled={!isUnlocked}
                style={{
                  background: isActive ? 'var(--ink)' : 'transparent',
                  color: isActive ? 'var(--parchment)' : isUnlocked ? 'var(--ink)' : 'var(--border-ink)',
                  border: isActive ? '1px solid var(--ink)' : '1px solid transparent',
                  borderRadius: 4,
                  padding: '8px 14px',
                  cursor: isUnlocked ? 'pointer' : 'not-allowed',
                  fontFamily: 'Lora, Georgia, serif',
                  fontSize: 13,
                  fontWeight: isActive ? 600 : 400,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 1,
                  lineHeight: 1.2,
                  opacity: isUnlocked ? 1 : 0.4,
                }}
              >
                <span>Phase {phase.id} - {phase.label}</span>
                <span style={{ fontSize: 10, fontWeight: 400, fontStyle: 'italic' }}>
                  {phase.subtitle}{!isUnlocked ? ' locked' : ''}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      <main style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {activePhase === 1 && <Phase1Sketchpad onPhaseComplete={handlePhase1Complete} />}
        {activePhase === 2 && <Phase2DraftingTable phase1Context={phase1Context} />}
      </main>
    </div>
  );
}

export default App;
