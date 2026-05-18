import React, { useState } from 'react';
import { LEMMA_LIBRARY, PREBUILT_BLOCKS, type ProofProblem } from '../../data/prebuiltBlocks';
import type { StrategyBlock } from '../../types';

interface Props {
  onAddBlock: (block: StrategyBlock) => void;
  savedCustomBlocks: StrategyBlock[];
  onSaveCustomBlock: (block: StrategyBlock) => void;
  onDeleteCustomBlock: (id: string) => void;
  selectedProblem?: ProofProblem | null;
}

export function LemmaLibrary({ onAddBlock, savedCustomBlocks, onSaveCustomBlock, onDeleteCustomBlock, selectedProblem }: Props) {
  const [customLabel, setCustomLabel] = useState('');
  const [isTagging, setIsTagging] = useState(false);

  function makeDraggable(block: StrategyBlock) {
    return {
      draggable: true as const,
      onDragStart: (e: React.DragEvent) => {
        e.dataTransfer.setData('application/loki-block', JSON.stringify(block));
        e.dataTransfer.effectAllowed = 'move';
      },
    };
  }

  async function handleAddCustom() {
    if (!customLabel.trim()) return;
    setIsTagging(true);
    try {
      const res = await fetch('/api/compile/tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: customLabel,
          problem: selectedProblem
            ? { statement: selectedProblem.statement, title: selectedProblem.title }
            : undefined,
        }),
      });
      const data = res.ok ? await res.json() : { category: 'custom' };
      const block: StrategyBlock = {
        id: `custom-${Date.now()}`,
        label: customLabel,
        category: data.category ?? 'custom',
        description: customLabel,
        isCustom: true,
      };
      onAddBlock(block);
      onSaveCustomBlock(block);
      setCustomLabel('');
    } finally {
      setIsTagging(false);
    }
  }

  return (
    <aside
      style={{
        width: 240,
        minWidth: 240,
        background: 'var(--sidebar-bg)',
        borderLeft: '1px solid var(--border-ink)',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: '16px 12px',
        gap: 8,
        height: '100%',
        boxSizing: 'border-box',
      }}
    >
      <h2
        style={{
          fontSize: 13,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--ink-light)',
          marginBottom: 8,
          margin: 0,
        }}
      >
        Strategy Blocks
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {PREBUILT_BLOCKS.map((block) => {
          const stamped = { ...block, id: `${block.id}-${Date.now()}` };
          return (
            <button
              key={block.id}
              {...makeDraggable(stamped)}
              onClick={() => onAddBlock({ ...block, id: `${block.id}-${Date.now()}` })}
              title={block.description}
              style={{
                background: 'var(--parchment)',
                border: '1px solid var(--border-ink)',
                borderRadius: 4,
                padding: '7px 10px',
                textAlign: 'left',
                cursor: 'grab',
                fontFamily: 'Lora, Georgia, serif',
                fontSize: 12,
                color: 'var(--ink)',
                lineHeight: 1.4,
              }}
            >
              {block.label}
            </button>
          );
        })}
      </div>

      <hr style={{ border: 'none', borderTop: '1px dashed var(--border-ink)', margin: '8px 0' }} />

      <h2
        style={{
          fontSize: 13,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--ink-light)',
          margin: 0,
          marginBottom: 8,
        }}
      >
        Tricks & Lemmas
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {LEMMA_LIBRARY.map((lemma) => {
          const b: StrategyBlock = { id: `${lemma.id}-${Date.now()}`, label: lemma.name, category: 'custom', description: lemma.description };
          return (
            <button
              key={lemma.id}
              {...makeDraggable(b)}
              title={lemma.description}
              onClick={() => onAddBlock({ ...b, id: `${lemma.id}-${Date.now()}` })}
              style={{
                background: 'var(--parchment)',
                border: '1px solid var(--border-ink)',
                borderRadius: 4,
                padding: '7px 10px',
                textAlign: 'left',
                cursor: 'grab',
                fontFamily: 'Lora, Georgia, serif',
                fontSize: 12,
                color: 'var(--ink)',
                display: 'flex',
                gap: 8,
                alignItems: 'flex-start',
              }}
            >
              <span style={{ fontSize: 16, lineHeight: 1, minWidth: 20 }}>{lemma.icon}</span>
              <span>
                <strong style={{ display: 'block', fontSize: 12 }}>{lemma.name}</strong>
                <span style={{ fontSize: 11, color: 'var(--ink-light)' }}>{lemma.description}</span>
              </span>
            </button>
          );
        })}
      </div>

      <hr style={{ border: 'none', borderTop: '1px dashed var(--border-ink)', margin: '8px 0' }} />

      {savedCustomBlocks.length > 0 && (
        <>
          <h2 style={{ fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--ink-light)', margin: 0, marginBottom: 6 }}>
            My Blocks
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {savedCustomBlocks.map((block) => {
              const stamped = { ...block, id: `${block.id}-${Date.now()}` };
              return (
                <div key={block.id} style={{ display: 'flex', gap: 4, alignItems: 'stretch' }}>
                  <button
                    {...makeDraggable(stamped)}
                    onClick={() => onAddBlock({ ...block, id: `${block.id}-${Date.now()}` })}
                    title={block.description}
                    style={{ flex: 1, background: 'var(--parchment)', border: '1px dashed var(--border-ink)', borderRadius: 4, padding: '6px 8px', textAlign: 'left', cursor: 'grab', fontFamily: 'Lora, Georgia, serif', fontSize: 12, color: 'var(--ink)', lineHeight: 1.4 }}
                  >
                    {block.label}
                  </button>
                  <button
                    onClick={() => onDeleteCustomBlock(block.id)}
                    title="Remove saved block"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink-light)', fontSize: 13, padding: '2px 5px', lineHeight: 1, flexShrink: 0, borderRadius: 2 }}
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
          <hr style={{ border: 'none', borderTop: '1px dashed var(--border-ink)', margin: '8px 0' }} />
        </>
      )}

      <h2
        style={{
          fontSize: 13,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          color: 'var(--ink-light)',
          margin: 0,
          marginBottom: 6,
        }}
      >
        Custom Block
      </h2>
      <textarea
        value={customLabel}
        onChange={(e) => setCustomLabel(e.target.value)}
        placeholder="Describe your proof move…"
        rows={2}
        style={{
          resize: 'vertical',
          border: '1px solid var(--border-ink)',
          borderRadius: 4,
          padding: '6px 8px',
          fontFamily: 'Lora, Georgia, serif',
          fontSize: 12,
          background: 'var(--parchment)',
          color: 'var(--ink)',
          outline: 'none',
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleAddCustom();
          }
        }}
      />
      <button
        onClick={handleAddCustom}
        disabled={!customLabel.trim() || isTagging}
        style={{
          background: isTagging ? 'var(--parchment-dark)' : 'var(--ink)',
          color: isTagging ? 'var(--ink)' : 'var(--parchment)',
          border: '1px solid var(--border-ink)',
          borderRadius: 4,
          padding: '6px 10px',
          cursor: customLabel.trim() && !isTagging ? 'pointer' : 'not-allowed',
          fontFamily: 'Lora, Georgia, serif',
          fontSize: 12,
          fontWeight: 600,
          opacity: !customLabel.trim() ? 0.5 : 1,
        }}
      >
        {isTagging ? 'Tagging…' : 'Add Block'}
      </button>
    </aside>
  );
}
