import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Edge,
  type OnConnect,
  type OnNodesChange,
  type OnEdgesChange,
  type ReactFlowInstance,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { StrategyNode } from '../../components/BlockGraph/StrategyNode';
import { LemmaLibrary } from '../../components/LemmaLibrary/LemmaLibrary';
import { CompilerStatus } from '../../components/CompilerStatus/CompilerStatus';
import { PROOF_PROBLEMS, type ProofProblem } from '../../data/prebuiltBlocks';
import type { StrategyBlock, CompileStatus, SanityCheckSnapshot } from '../../types';

const nodeTypes = { strategyNode: StrategyNode };
const LS_CANVAS = 'lokiPhase1Canvas';
const LS_CUSTOM = 'lokiCustomBlocks';
const LS_SANITY = 'lokiPhase1SanityCheck';

function loadCanvas(): { nodes: Node[]; edges: Edge[]; selectedProblemId: string | null } {
  try {
    const raw = localStorage.getItem(LS_CANVAS);
    if (!raw) return { nodes: [], edges: [], selectedProblemId: null };
    return JSON.parse(raw);
  } catch { return { nodes: [], edges: [], selectedProblemId: null }; }
}

function loadCustomBlocks(): StrategyBlock[] {
  try {
    const raw = localStorage.getItem(LS_CUSTOM);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function loadSanityCheck(): SanityCheckSnapshot | null {
  try {
    const raw = localStorage.getItem(LS_SANITY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function buildCanvasSignature(nodes: Node[], edges: Edge[], selectedProblemId: string | null): string {
  return JSON.stringify({
    selectedProblemId,
    nodes: nodes.map((n) => ({
      id: n.id,
      label: n.data.label,
      category: n.data.category,
      description: n.data.description,
    })),
    edges: edges.map((e) => ({ source: e.source, target: e.target })),
  });
}

function initNodeCounter(nodes: Node[]): number {
  let max = 0;
  for (const n of nodes) {
    const m = n.id.match(/^node-(\d+)$/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return max + 1;
}

interface Props {
  onPhaseComplete: (phase1Context: string) => void;
}

export function Phase1Sketchpad({ onPhaseComplete }: Props) {
  const saved = loadCanvas();
  const savedSanityCheck = loadSanityCheck();
  const savedNodes: Node[] = saved.nodes.map((n) => ({
    ...n,
    data: { ...n.data, status: n.data.status === 'tagging' ? 'idle' : n.data.status },
  }));
  const savedSignature = buildCanvasSignature(savedNodes, saved.edges, saved.selectedProblemId);
  const hasSavedSanityCheck = savedSanityCheck?.signature === savedSignature;
  const initialNodes = hasSavedSanityCheck
    ? savedNodes
    : savedNodes.map((n) => ({ ...n, data: { ...n.data, status: 'idle' } }));

  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(saved.edges);
  const [compileStatus, setCompileStatus] = useState<CompileStatus>(
    hasSavedSanityCheck ? savedSanityCheck.status : 'idle'
  );
  const [skeleton, setSkeleton] = useState(hasSavedSanityCheck ? savedSanityCheck.skeleton : '');
  const [selectedProblem, setSelectedProblem] = useState<ProofProblem | null>(
    saved.selectedProblemId ? (PROOF_PROBLEMS.find((p) => p.id === saved.selectedProblemId) ?? null) : null
  );
  const [showProblemPicker, setShowProblemPicker] = useState(
    !saved.selectedProblemId && savedNodes.length === 0
  );
  const [savedCustomBlocks, setSavedCustomBlocks] = useState<StrategyBlock[]>(loadCustomBlocks);
  const [progressScore, setProgressScore] = useState<number | null>(
    hasSavedSanityCheck ? savedSanityCheck.progressScore : null
  );
  const [progressFeedback, setProgressFeedback] = useState(hasSavedSanityCheck ? savedSanityCheck.progressFeedback : '');
  const [isCheckingProgress, setIsCheckingProgress] = useState(false);

  const nodeIdCounter = useRef(initNodeCounter(initialNodes));
  const rfInstance = useRef<ReactFlowInstance | null>(null);

  function nextId() { return `node-${nodeIdCounter.current++}`; }

  const canvasSignature = buildCanvasSignature(nodes, edges, selectedProblem?.id ?? null);
  const hasCurrentSanityCheck = compileStatus !== 'idle' && compileStatus !== 'compiling'
    && loadSanityCheck()?.signature === canvasSignature;

  useEffect(() => {
    const sanitized = nodes.map((n) => ({
      ...n,
      data: { ...n.data, status: n.data.status === 'tagging' ? 'idle' : n.data.status },
    }));
    localStorage.setItem(LS_CANVAS, JSON.stringify({
      nodes: sanitized,
      edges,
      selectedProblemId: selectedProblem?.id ?? null,
    }));
  }, [nodes, edges, selectedProblem]);

  useEffect(() => {
    const savedCheck = loadSanityCheck();
    if (!savedCheck || savedCheck.signature === canvasSignature || compileStatus === 'compiling') return;
    localStorage.removeItem(LS_SANITY);
    setCompileStatus('idle');
    setSkeleton('');
    setProgressScore(null);
    setProgressFeedback('');
    setNodes((prev) => prev.map((n) => ({ ...n, data: { ...n.data, status: 'idle' } })));
  }, [canvasSignature, compileStatus]);

  useEffect(() => {
    localStorage.setItem(LS_CUSTOM, JSON.stringify(savedCustomBlocks));
  }, [savedCustomBlocks]);

  const onNodesChange: OnNodesChange = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );
  const onEdgesChange: OnEdgesChange = useCallback(
    (changes) => setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );
  const onConnect: OnConnect = useCallback(
    (connection) =>
      setEdges((eds) =>
        addEdge({ ...connection, animated: true, style: { stroke: '#c4b48a', strokeWidth: 2 } }, eds)
      ),
    []
  );

  async function addBlockToCanvas(block: StrategyBlock, position?: { x: number; y: number }) {
    const id = nextId();
    const currentLen = nodes.length;
    const x = position?.x ?? 80 + ((currentLen % 4) * 240);
    const y = position?.y ?? 80 + (Math.floor(currentLen / 4) * 140);
    const shouldRetag = !block.isCustom && !!selectedProblem;

    setNodes((prev) => [
      ...prev,
      {
        id,
        type: 'strategyNode',
        position: { x, y },
        data: {
          label: block.label,
          category: block.category,
          description: block.description,
          status: shouldRetag ? 'tagging' : 'idle',
          isCustom: block.isCustom ?? false,
        },
      },
    ]);

    if (shouldRetag && selectedProblem) {
      try {
        const res = await fetch('/api/compile/tag', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            label: block.label,
            problem: { statement: selectedProblem.statement, title: selectedProblem.title },
          }),
        });
        const data = res.ok ? await res.json() : { category: block.category };
        setNodes((prev) =>
          prev.map((n) =>
            n.id === id
              ? { ...n, data: { ...n.data, category: data.category ?? block.category, status: 'idle' } }
              : n
          )
        );
      } catch {
        setNodes((prev) =>
          prev.map((n) => (n.id === id ? { ...n, data: { ...n.data, status: 'idle' } } : n))
        );
      }
    }
  }

  function handleCanvasDrop(e: React.DragEvent) {
    e.preventDefault();
    const json = e.dataTransfer.getData('application/loki-block');
    if (!json || !rfInstance.current) return;
    const block: StrategyBlock = JSON.parse(json);
    const position = rfInstance.current.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    addBlockToCanvas({ ...block, id: `${block.id}-drop-${Date.now()}` }, position);
  }

  function resetNodeStatuses() {
    setNodes((prev) => prev.map((n) => ({ ...n, data: { ...n.data, status: 'idle' } })));
  }

  async function runSemanticCompiler() {
    if (nodes.length < 2 || edges.length < 1) return;
    setCompileStatus('compiling');
    setProgressScore(null);
    setProgressFeedback('');
    resetNodeStatuses();

    const blocks = nodes.map((n) => ({
      id: n.id, label: n.data.label as string,
      category: n.data.category as string, description: n.data.description as string,
    }));
    const edgesPayload = edges.map((e) => ({ source: e.source, target: e.target }));

    try {
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blocks, edges: edgesPayload,
          problem: selectedProblem
            ? { title: selectedProblem.title, statement: selectedProblem.statement, lean4: selectedProblem.lean4 }
            : null,
        }),
      });
      const data = await res.json();
      const nextSkeleton = data.skeleton ?? '';
      const nextStatus: SanityCheckSnapshot['status'] = data.mismatch ? 'mismatch' : data.success ? 'success' : 'error';
      setSkeleton(nextSkeleton);
      setCompileStatus(nextStatus);
      localStorage.setItem(LS_SANITY, JSON.stringify({
        signature: canvasSignature,
        status: nextStatus,
        skeleton: nextSkeleton,
        checkedAt: new Date().toISOString(),
        progressScore: null,
        progressFeedback: '',
      } satisfies SanityCheckSnapshot));
      setNodes((prev) =>
        prev.map((n) => ({
          ...n,
          data: {
            ...n.data,
            status: data.success ? 'valid' : n.id === data.brokenBlockId ? 'broken' : 'valid',
          },
        }))
      );
    } catch (err) {
      console.error(err);
      setCompileStatus('error');
      localStorage.setItem(LS_SANITY, JSON.stringify({
        signature: canvasSignature,
        status: 'error',
        skeleton: '',
        checkedAt: new Date().toISOString(),
        progressScore: null,
        progressFeedback: 'Sanity check could not complete.',
      } satisfies SanityCheckSnapshot));
    }
  }

  async function runProgressCheck() {
    if (!selectedProblem || nodes.length < 1 || !hasCurrentSanityCheck) return;
    setIsCheckingProgress(true);
    const blocks = nodes.map((n) => ({
      id: n.id, label: n.data.label as string,
      category: n.data.category as string, description: n.data.description as string,
    }));
    const edgesPayload = edges.map((e) => ({ source: e.source, target: e.target }));
    try {
      const res = await fetch('/api/compile/progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          blocks, edges: edgesPayload,
          problem: { title: selectedProblem.title, statement: selectedProblem.statement, lean4: selectedProblem.lean4 },
        }),
      });
      const data = await res.json();
      const nextScore = data.score ?? 0;
      const nextFeedback = data.feedback ?? '';
      setProgressScore(nextScore);
      setProgressFeedback(nextFeedback);
      const savedCheck = loadSanityCheck();
      if (savedCheck?.signature === canvasSignature) {
        localStorage.setItem(LS_SANITY, JSON.stringify({
          ...savedCheck,
          progressScore: nextScore,
          progressFeedback: nextFeedback,
        } satisfies SanityCheckSnapshot));
      }
    } catch {
      setProgressFeedback('Error during evaluation.');
    } finally {
      setIsCheckingProgress(false);
    }
  }

  function buildPhase1Context(): string {
    const blockList = nodes.map((n) => `- ${n.data.label}`).join('\n');
    return [
      selectedProblem ? `Theorem: ${selectedProblem.statement}` : '',
      `Strategy blocks:\n${blockList}`,
    ].filter(Boolean).join('\n\n');
  }

  function handleSaveCustomBlock(block: StrategyBlock) {
    setSavedCustomBlocks((prev) => {
      if (prev.some((b) => b.label === block.label)) return prev;
      return [...prev, block];
    });
  }

  function handleDeleteCustomBlock(id: string) {
    setSavedCustomBlocks((prev) => prev.filter((b) => b.id !== id));
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Problem picker modal */}
      {showProblemPicker && (
        <div style={{
          position: 'absolute', inset: 0, background: 'rgba(44,36,22,0.55)',
          zIndex: 200, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{
            background: 'var(--parchment)', border: '2px solid var(--border-ink)',
            borderRadius: 6, padding: '28px 32px', maxWidth: 560, width: '90%',
            boxShadow: '0 8px 32px rgba(44,36,22,0.25)',
          }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>
              Choose a theorem to prove
            </h2>
            <p style={{ margin: '0 0 20px', fontSize: 13, fontStyle: 'italic', color: 'var(--ink-light)' }}>
              Select a proof problem — your sketch strategy will be evaluated against it.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {PROOF_PROBLEMS.map((p) => (
                <button key={p.id} onClick={() => { setSelectedProblem(p); setShowProblemPicker(false); }}
                  style={{
                    background: 'var(--parchment)', border: '1px solid var(--border-ink)',
                    borderRadius: 4, padding: '10px 14px', textAlign: 'left', cursor: 'pointer',
                    fontFamily: 'Lora, Georgia, serif',
                  }}>
                  <strong style={{ display: 'block', fontSize: 13, color: 'var(--ink)', marginBottom: 3 }}>{p.title}</strong>
                  <span style={{ fontSize: 12, color: 'var(--ink-light)' }}>{p.statement}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setShowProblemPicker(false)}
              style={{
                marginTop: 16, background: 'none', border: 'none', color: 'var(--ink-light)',
                cursor: 'pointer', fontFamily: 'Lora, Georgia, serif', fontSize: 12, textDecoration: 'underline',
              }}>
              Skip — free sketch
            </button>
          </div>
        </div>
      )}

      {/* Phase header */}
      <div style={{
        padding: '10px 20px', borderBottom: '1px solid var(--border-ink)',
        background: 'var(--parchment-dark)', display: 'flex', alignItems: 'baseline',
        gap: 12, flexShrink: 0,
      }}>
        <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--ink-light)' }}>
          Phase 1
        </span>
        <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: 'var(--ink)' }}>Vague Sketchpad</h1>
        <span style={{ fontSize: 12, fontStyle: 'italic', color: 'var(--ink-light)', marginLeft: 4 }}>
          Map your proof strategy without writing any formal code.
        </span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={() => setShowProblemPicker(true)}
            style={{
              background: 'none', border: '1px solid var(--border-ink)', borderRadius: 4,
              padding: '4px 10px', cursor: 'pointer', fontFamily: 'Lora, Georgia, serif',
              fontSize: 11, color: 'var(--ink-light)',
            }}>
            {selectedProblem ? '⇄ Change problem' : '+ Choose problem'}
          </button>
          {nodes.length > 0 && (
            <button
              onClick={() => {
                setNodes([]); setEdges([]); setCompileStatus('idle'); setSkeleton('');
                setProgressScore(null); setProgressFeedback(''); nodeIdCounter.current = 1;
                localStorage.removeItem(LS_SANITY);
              }}
              style={{
                background: 'none', border: '1px solid var(--border-ink)', borderRadius: 4,
                padding: '4px 10px', cursor: 'pointer', fontFamily: 'Lora, Georgia, serif',
                fontSize: 11, color: 'var(--ink-light)',
              }}>
              Clear canvas
            </button>
          )}
        </div>
      </div>

      {/* Problem context banner */}
      {selectedProblem && (
        <div style={{
          padding: '8px 20px', background: '#f0ebe0', borderBottom: '1px solid var(--border-ink)',
          display: 'flex', gap: 16, alignItems: 'baseline', flexShrink: 0,
        }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-light)', textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>
            Proving:
          </span>
          <span style={{ fontSize: 13, color: 'var(--ink)', fontStyle: 'italic', flex: 1 }}>
            {selectedProblem.statement}
          </span>
          <span style={{ fontSize: 11, color: 'var(--ink-light)', whiteSpace: 'nowrap', fontStyle: 'italic' }}>
            💡 {selectedProblem.hint}
          </span>
        </div>
      )}

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative', minHeight: 0 }}>
        {/* React Flow canvas */}
        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          <ReactFlow
            nodes={nodes} edges={edges}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect}
            onInit={(instance) => { rfInstance.current = instance; }}
            onDrop={handleCanvasDrop}
            onDragOver={(e) => e.preventDefault()}
            nodeTypes={nodeTypes} fitView deleteKeyCode="Backspace"
            style={{ background: 'var(--parchment)' }}
          >
            <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#c4b48a" style={{ opacity: 0.4 }} />
            <Controls style={{ background: 'var(--parchment)', border: '1px solid var(--border-ink)', borderRadius: 4 }} />
            <MiniMap
              nodeColor={(n) =>
                (n.data as { status: string }).status === 'valid' ? '#15803d'
                : (n.data as { status: string }).status === 'broken' ? '#b91c1c' : '#c4b48a'
              }
              style={{ background: 'var(--parchment-dark)' }}
            />
          </ReactFlow>

          {nodes.length === 0 && (
            <div style={{
              position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', pointerEvents: 'none', gap: 8,
            }}>
              <span style={{ fontSize: 32, opacity: 0.25 }}>∴</span>
              <span style={{ fontSize: 14, fontStyle: 'italic', color: 'var(--ink-light)', opacity: 0.6 }}>
                Click or drag blocks from the sidebar, then connect them to sketch your strategy.
              </span>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <LemmaLibrary
          onAddBlock={addBlockToCanvas}
          savedCustomBlocks={savedCustomBlocks}
          onSaveCustomBlock={handleSaveCustomBlock}
          onDeleteCustomBlock={handleDeleteCustomBlock}
          selectedProblem={selectedProblem}
        />
      </div>

      {/* Compiler status bar */}
      <CompilerStatus
        status={compileStatus}
        skeleton={skeleton}
        onCompile={runSemanticCompiler}
        blockCount={nodes.length}
        edgeCount={edges.length}
        onProceedToPhase2={() => onPhaseComplete(buildPhase1Context())}
        progressScore={progressScore}
        progressFeedback={progressFeedback}
        onCheckProgress={runProgressCheck}
        isCheckingProgress={isCheckingProgress}
        hasSelectedProblem={!!selectedProblem}
        hasCurrentSanityCheck={hasCurrentSanityCheck}
      />
    </div>
  );
}
