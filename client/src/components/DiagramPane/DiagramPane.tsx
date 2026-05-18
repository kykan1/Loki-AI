import { useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';

interface Props {
  proofText: string;
  phase1Context: string;
}

function detectDiagramKind(text: string): 'epsilon' | 'squeeze' | 'contradiction' | 'generic' {
  const normalized = text.toLowerCase();
  if (normalized.includes('epsilon') || normalized.includes('eps') || normalized.includes('varepsilon')) return 'epsilon';
  if (normalized.includes('squeeze') || normalized.includes('sandwich') || normalized.includes('bound')) return 'squeeze';
  if (normalized.includes('contradiction') || normalized.includes('assume')) return 'contradiction';
  return 'generic';
}

export function DiagramPane({ proofText, phase1Context }: Props) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const diagramKind = useMemo(
    () => detectDiagramKind(`${phase1Context}\n${proofText}`),
    [phase1Context, proofText]
  );

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 360;
    const height = 260;
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const ink = '#2c2416';
    const muted = '#8a7448';
    const red = '#b91c1c';
    const green = '#15803d';

    svg.append('rect')
      .attr('x', 1)
      .attr('y', 1)
      .attr('width', width - 2)
      .attr('height', height - 2)
      .attr('rx', 6)
      .attr('fill', '#f5f0e8')
      .attr('stroke', '#c4b48a')
      .attr('stroke-width', 2);

    if (diagramKind === 'epsilon') {
      svg.append('line').attr('x1', 46).attr('x2', 314).attr('y1', 130).attr('y2', 130).attr('stroke', ink).attr('stroke-width', 2);
      svg.append('circle').attr('cx', 180).attr('cy', 130).attr('r', 8).attr('fill', ink);
      svg.append('text').attr('x', 174).attr('y', 111).attr('fill', ink).attr('font-size', 18).text('L');
      svg.append('rect').attr('x', 104).attr('y', 92).attr('width', 152).attr('height', 76).attr('fill', 'none').attr('stroke', green).attr('stroke-width', 3).attr('stroke-dasharray', '8 5');
      svg.append('text').attr('x', 118).attr('y', 84).attr('fill', green).attr('font-size', 15).text('epsilon window');
      svg.append('path').attr('d', 'M82,176 C126,112 152,152 180,130 C210,106 240,146 286,94').attr('fill', 'none').attr('stroke', muted).attr('stroke-width', 3);
    } else if (diagramKind === 'squeeze') {
      const x = d3.scaleLinear().domain([0, 10]).range([46, 314]);
      const upper = d3.line<number>().x((d) => x(d)).y((d) => 76 + d * 4);
      const mid = d3.line<number>().x((d) => x(d)).y((d) => 130 + Math.sin(d) * 8);
      const lower = d3.line<number>().x((d) => x(d)).y((d) => 184 - d * 4);
      const pts = d3.range(0, 11);
      svg.append('path').attr('d', upper(pts)).attr('fill', 'none').attr('stroke', green).attr('stroke-width', 3);
      svg.append('path').attr('d', mid(pts)).attr('fill', 'none').attr('stroke', ink).attr('stroke-width', 3);
      svg.append('path').attr('d', lower(pts)).attr('fill', 'none').attr('stroke', green).attr('stroke-width', 3);
      svg.append('text').attr('x', 108).attr('y', 36).attr('fill', muted).attr('font-size', 15).text('bounds closing in');
    } else if (diagramKind === 'contradiction') {
      svg.append('circle').attr('cx', 144).attr('cy', 124).attr('r', 70).attr('fill', 'rgba(21,128,61,0.08)').attr('stroke', green).attr('stroke-width', 3);
      svg.append('circle').attr('cx', 216).attr('cy', 124).attr('r', 70).attr('fill', 'rgba(185,28,28,0.08)').attr('stroke', red).attr('stroke-width', 3);
      svg.append('line').attr('x1', 126).attr('x2', 234).attr('y1', 70).attr('y2', 178).attr('stroke', red).attr('stroke-width', 4);
      svg.append('line').attr('x1', 234).attr('x2', 126).attr('y1', 70).attr('y2', 178).attr('stroke', red).attr('stroke-width', 4);
      svg.append('text').attr('x', 88).attr('y', 222).attr('fill', ink).attr('font-size', 15).text('assumption collides with known fact');
    } else {
      svg.append('path').attr('d', 'M72,168 C108,72 154,92 178,132 C202,172 248,190 290,94').attr('fill', 'none').attr('stroke', ink).attr('stroke-width', 3);
      svg.append('circle').attr('cx', 72).attr('cy', 168).attr('r', 7).attr('fill', green);
      svg.append('circle').attr('cx', 178).attr('cy', 132).attr('r', 7).attr('fill', muted);
      svg.append('circle').attr('cx', 290).attr('cy', 94).attr('r', 7).attr('fill', green);
      svg.append('text').attr('x', 102).attr('y', 220).attr('fill', muted).attr('font-size', 15).text('strategy path');
    }
  }, [diagramKind]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, height: '100%' }}>
      <div>
        <h2 style={{ margin: 0, fontSize: 14, color: 'var(--ink)' }}>Diagram</h2>
        <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--ink-light)', fontStyle: 'italic' }}>
          Adapts to your current proof state.
        </p>
      </div>
      <svg ref={svgRef} style={{ width: '100%', maxHeight: 280, flex: '0 0 auto' }} />
      <div style={{ fontSize: 12, color: 'var(--ink-light)', lineHeight: 1.5 }}>
        Current model: <strong style={{ color: 'var(--ink)' }}>{diagramKind}</strong>
      </div>
    </div>
  );
}
