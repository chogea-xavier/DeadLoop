import { useMemo, useState } from 'react';
import { Eye, Lock, Radar, ShieldCheck, Terminal, Wifi } from 'lucide-react';
import type { NetworkNode, NodeStatus } from '../game/types';

interface NetworkMapProps {
  nodes: NetworkNode[];
  discoveredNodes: string[];
  compromisedNodes: string[];
  securedNodes: string[];
  connectedNode: string;
  trace: number;
  act: number;
  onRunCommand: (cmd: string) => void;
}

function getEffectiveStatus(
  node: NetworkNode,
  discovered: string[],
  compromised: string[],
  secured: string[]
): NodeStatus {
  if (secured.includes(node.id)) return 'secured';
  if (compromised.includes(node.id)) return 'compromised';
  if (discovered.includes(node.id)) return node.status === 'vulnerable' ? 'vulnerable' : 'discovered';
  return 'hidden';
}

function statusPalette(status: NodeStatus): { fill: string; stroke: string; text: string; label: string } {
  switch (status) {
    case 'compromised':
      return { fill: '#122920', stroke: '#22C58B', text: '#34D399', label: 'Linked' };
    case 'secured':
      return { fill: '#122436', stroke: '#60A5FA', text: '#93C5FD', label: 'Patched' };
    case 'vulnerable':
      return { fill: '#2D210B', stroke: '#F59E0B', text: '#FBBF24', label: 'Exposed' };
    case 'discovered':
      return { fill: '#171F2B', stroke: '#64748B', text: '#CBD5E1', label: 'Mapped' };
    default:
      return { fill: '#0F141B', stroke: '#334155', text: '#64748B', label: 'Unscanned' };
  }
}

export function NetworkMap({
  nodes,
  discoveredNodes,
  compromisedNodes,
  securedNodes,
  connectedNode,
  trace,
  act,
  onRunCommand,
}: NetworkMapProps) {
  const [selectedId, setSelectedId] = useState<string>('ctos-relay');

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const edges = useMemo(() => {
    const seen = new Set<string>();
    const list: { from: NetworkNode; to: NetworkNode; key: string }[] = [];
    for (const n of nodes) {
      for (const targetId of n.links) {
        const key = [n.id, targetId].sort().join('--');
        if (seen.has(key)) continue;
        const target = nodeMap.get(targetId);
        if (target) {
          seen.add(key);
          list.push({ from: n, to: target, key });
        }
      }
    }
    return list;
  }, [nodes, nodeMap]);

  const selectedNode = nodeMap.get(selectedId) ?? nodes[0];
  const selectedStatus = getEffectiveStatus(
    selectedNode,
    discoveredNodes,
    compromisedNodes,
    securedNodes
  );
  const selectedStyle = statusPalette(selectedStatus);

  return (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#F8FAFC]">City Network Topology</h3>
          <p className="text-xs text-[#8B99AA] mt-0.5">
            Select a relay to open its ctOS profiler or launch a scan from the terminal.
          </p>
        </div>
        <div className="text-right font-mono text-xs tabular-nums shrink-0">
          <div className={trace >= 60 ? 'text-[#F87171]' : trace >= 30 ? 'text-[#FBBF24]' : 'text-[#22C58B]'}>
            Trace {trace}%
          </div>
          <div className="text-[#7C8B9E]">Act {act} of 5</div>
        </div>
      </div>

      {/* Interactive SVG Topology Graph */}
      <div className="relative bg-[#0B0F14] border border-white/10 rounded-lg overflow-hidden">
        <svg viewBox="0 0 920 450" className="w-full h-auto block select-none" role="img" aria-label="Interactive network topology graph">
          <defs>
            <pattern id="gridDots" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.8" fill="rgba(148,163,184,0.14)" />
            </pattern>
          </defs>
          <rect width="920" height="450" fill="url(#gridDots)" />

          {/* Zone labels */}
          <text x="64" y="42" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
            LOCAL SUBNET
          </text>
          <text x="372" y="42" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
            ctOS MUNICIPAL GRID
          </text>
          <text x="690" y="42" fill="#64748B" fontSize="11" fontFamily="JetBrains Mono, monospace">
            OMNICORP CORE
          </text>
          <text x="275" y="428" fill="#786A4D" fontSize="11" fontFamily="JetBrains Mono, monospace">
            RACK9 SYNDICATE MIRRORS
          </text>

          {/* Animated edges */}
          {edges.map(({ from, to, key }, idx) => {
            const active =
              compromisedNodes.includes(from.id) ||
              compromisedNodes.includes(to.id) ||
              (discoveredNodes.includes(from.id) && discoveredNodes.includes(to.id));
            return (
              <g key={key}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={active ? 'rgba(34,197,139,0.42)' : 'rgba(148,163,184,0.16)'}
                  strokeWidth={active ? 1.8 : 1.2}
                  strokeDasharray={active ? undefined : '4 5'}
                />
                {active && (
                  <circle r="3" fill={from.zone === 'SYNDICATE' || to.zone === 'SYNDICATE' ? '#F59E0B' : '#22C58B'}>
                    <animateMotion
                      dur={`${3.2 + (idx % 3) * 0.9}s`}
                      repeatCount="indefinite"
                      path={`M${from.x},${from.y} L${to.x},${to.y}`}
                    />
                  </circle>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const st = getEffectiveStatus(node, discoveredNodes, compromisedNodes, securedNodes);
            const palette = statusPalette(st);
            const isSelected = node.id === selectedNode.id;
            const isCurrent = node.id === connectedNode;
            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Select node ${node.label} at ${node.ip}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
              >
                {isSelected && (
                  <rect
                    x="-58"
                    y="-31"
                    width="116"
                    height="62"
                    rx="10"
                    fill="none"
                    stroke="#F8FAFC"
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                  />
                )}
                <rect
                  x="-52"
                  y="-25"
                  width="104"
                  height="50"
                  rx="7"
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={isCurrent ? 2.2 : 1.3}
                />
                <text
                  x="0"
                  y="-4"
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="DM Sans, sans-serif"
                >
                  {node.label}
                </text>
                <text
                  x="0"
                  y="13"
                  textAnchor="middle"
                  fill={palette.text}
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.ip}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legend strip */}
        <div className="flex flex-wrap items-center gap-4 px-4 py-2 border-t border-white/10 bg-[#0F141B] text-[11px] font-mono text-[#8B99AA]">
          <span className="text-[#34D399]">Linked</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#FBBF24]">Exposed</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#93C5FD]">Patched</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#CBD5E1]">Mapped</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#64748B]">Unscanned</span>
        </div>
      </div>

      {/* Watch Dogs-style Profiler Card */}
      <div className="bg-[#10161F] border border-white/10 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#8B99AA]">
              <Eye className="w-3.5 h-3.5 text-[#22C58B]" aria-hidden="true" />
              <span>ctOS Profiler</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{selectedNode.hostname}</span>
              <span aria-hidden="true">·</span>
              <span style={{ color: selectedStyle.text }}>{selectedStyle.label}</span>
            </div>
            <h4 className="text-base font-semibold text-[#F8FAFC] mt-1">
              {selectedNode.profiler.owner}
            </h4>
            <p className="text-xs text-[#94A3B8]">
              {selectedNode.profiler.role} · {selectedNode.profiler.income}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onRunCommand(`nmap ${selectedNode.ip}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#18212E] hover:bg-[#223042] text-[#F8FAFC] border border-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Radar className="w-3.5 h-3.5 text-[#22C58B]" aria-hidden="true" />
              Scan Host
            </button>
            <button
              type="button"
              onClick={() => onRunCommand(`ssh ${selectedNode.ip}`)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#22C58B] hover:bg-[#1DB07C] text-[#05100B] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
              Connect
            </button>
          </div>
        </div>

        <p className="text-xs text-[#CBD5E1] italic">"{selectedNode.profiler.quote}"</p>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-white/10 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5 text-[#FBBF24]">
            {selectedStatus === 'secured' ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
            ) : selectedStatus === 'hidden' ? (
              <Lock className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
            ) : (
              <Wifi className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
            )}
            {selectedNode.profiler.flag}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-2 pt-1">
          {selectedNode.ports.map((p) => (
            <div
              key={p.port}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#0B0F14] border border-white/5 text-xs font-mono tabular-nums"
            >
              <span className="text-[#E2E8F0]">
                {p.port}/tcp · {p.service}
              </span>
              <span className={p.vuln ? 'text-[#FBBF24]' : 'text-[#7C8B9E]'}>
                {p.state}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
