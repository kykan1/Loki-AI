import { memo, useEffect, useRef, useState } from 'react';
import { Handle, Position, type NodeProps, useReactFlow } from '@xyflow/react';
import rough from 'roughjs';
import type { BlockCategory, NodeStatus } from '../../types';

interface StrategyNodeData {
  label: string;
  category: BlockCategory;
  description: string;
  status: NodeStatus;
  isCustom?: boolean;
}

const CATEGORY_COLORS: Record<BlockCategory, string> = {
  bound: '#92400e',
  contradiction: '#991b1b',
  induction: '#1e40af',
  squeeze: '#065f46',
  bypass: '#4c1d95',
  custom: '#374151',
};

const NODE_W = 200;
const NODE_H = 72;

export const StrategyNode = memo(({ id, data }: NodeProps) => {
  const nodeData = data as unknown as StrategyNodeData;
  const svgRef = useRef<SVGSVGElement>(null);
  const [hovered, setHovered] = useState(false);
  const { deleteElements } = useReactFlow();

  const statusColor =
    nodeData.status === 'valid'
      ? '#15803d'
      : nodeData.status === 'broken'
      ? '#b91c1c'
      : nodeData.status === 'tagging'
      ? '#7c3aed'
      : '#c4b48a';

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = svgRef.current;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const rc = rough.svg(svg);
    const rect = rc.rectangle(4, 4, NODE_W - 8, NODE_H - 8, {
      stroke: statusColor,
      strokeWidth: nodeData.status === 'idle' ? 1.5 : 2.5,
      fill:
        nodeData.status === 'valid'
          ? 'rgba(21,128,61,0.08)'
          : nodeData.status === 'broken'
          ? 'rgba(185,28,28,0.08)'
          : nodeData.status === 'tagging'
          ? 'rgba(124,58,237,0.06)'
          : 'rgba(245,240,232,0.6)',
      fillStyle: 'solid',
      roughness: 1.4,
      bowing: 0.8,
    });
    svg.appendChild(rect);
  }, [nodeData.status, statusColor]);

  const catColor = CATEGORY_COLORS[nodeData.category] ?? '#374151';

  return (
    <div
      style={{
        width: NODE_W,
        height: NODE_H,
        position: 'relative',
        cursor: 'grab',
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <svg
        ref={svgRef}
        width={NODE_W}
        height={NODE_H}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 12,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 2,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: nodeData.status === 'tagging' ? '#7c3aed' : catColor,
            opacity: 0.7,
          }}
        >
          {nodeData.status === 'tagging' ? '⟳ tagging…' : nodeData.category}
        </span>
        <span
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: '#2c2416',
            lineHeight: 1.25,
          }}
        >
          {nodeData.label}
        </span>
      </div>

      {hovered && nodeData.status !== 'tagging' && (
        <button
          onClick={(e) => { e.stopPropagation(); deleteElements({ nodes: [{ id }] }); }}
          style={{
            position: 'absolute', top: 4, right: 6,
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 12, color: '#b91c1c', lineHeight: 1,
            padding: '2px 4px', borderRadius: 2, fontFamily: 'sans-serif',
            zIndex: 10,
          }}
          title="Delete block"
        >
          ✕
        </button>
      )}

      {nodeData.status === 'valid' && (
        <span
          style={{
            position: 'absolute',
            top: 6,
            right: 10,
            fontSize: 14,
            color: '#15803d',
          }}
        >
          ✓
        </span>
      )}
      {nodeData.status === 'broken' && (
        <span
          style={{
            position: 'absolute',
            top: 6,
            right: 10,
            fontSize: 14,
            color: '#b91c1c',
          }}
        >
          ✗
        </span>
      )}

      <Handle
        type="target"
        position={Position.Left}
        style={{ background: '#c4b48a', border: '1.5px solid #5c4a2a', width: 10, height: 10 }}
      />
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: '#c4b48a', border: '1.5px solid #5c4a2a', width: 10, height: 10 }}
      />
    </div>
  );
});

StrategyNode.displayName = 'StrategyNode';
