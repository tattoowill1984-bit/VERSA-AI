import React, { useState, useMemo } from 'react';
import {
  Database,
  Network,
  Trash2,
  Sliders,
  Link as LinkIcon,
  Search,
  Sparkles,
  Info,
  CheckCircle2,
  RefreshCw,
  Plus,
  X,
  UserCheck,
  FileText,
  HardDrive,
  Cpu,
} from 'lucide-react';
import { FormalArtifact } from '../types.js';

interface MemoryNodeGraphProps {
  memories: FormalArtifact[];
  onDeleteMemory: (id: string) => Promise<void>;
  onRefresh: () => void;
}

interface MemoryNode {
  id: string;
  label: string;
  category: 'profile' | 'fact' | 'preference' | 'context' | 'session';
  value: string;
  confidence: number;
  x: number;
  y: number;
}

interface MemoryEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  weight: number;
}

export const MemoryNodeGraph: React.FC<MemoryNodeGraphProps> = ({
  memories,
  onDeleteMemory,
  onRefresh,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [customEdges, setCustomEdges] = useState<MemoryEdge[]>([]);

  // Edge creation state
  const [edgeSource, setEdgeSource] = useState<string>('');
  const [edgeTarget, setEdgeTarget] = useState<string>('');
  const [edgeLabel, setEdgeLabel] = useState<string>('RELATION_DERIVED');
  const [isAddingEdge, setIsAddingEdge] = useState(false);

  // Confidence Weight Override map
  const [confidenceOverrides, setConfidenceOverrides] = useState<Record<string, number>>({});

  // Generate node coordinates and auto-relational edges
  const { nodes, edges } = useMemo(() => {
    const total = memories.length;
    const computedNodes: MemoryNode[] = memories.map((mem, index) => {
      const payload = mem.payload || {};
      const category = (payload.category || 'fact') as any;
      const label = payload.key || mem.artifact_id;
      const value = payload.value || payload.summary || JSON.stringify(payload);
      const conf = confidenceOverrides[mem.artifact_id] ?? (mem.metrics?.confidence || 0.95);

      // Circle layout positioning
      const angle = (index / Math.max(1, total)) * 2 * Math.PI;
      const radius = 180 + (index % 2) * 40;
      const x = 320 + Math.cos(angle) * radius;
      const y = 240 + Math.sin(angle) * radius;

      return {
        id: mem.artifact_id,
        label,
        category,
        value,
        confidence: conf,
        x,
        y,
      };
    });

    // Auto-generate edges based on matching categories or common keywords
    const computedEdges: MemoryEdge[] = [];
    for (let i = 0; i < computedNodes.length; i++) {
      for (let j = i + 1; j < computedNodes.length; j++) {
        const a = computedNodes[i];
        const b = computedNodes[j];

        if (a.category === b.category) {
          computedEdges.push({
            id: `edge-${a.id}-${b.id}`,
            source: a.id,
            target: b.id,
            label: `SAME_${a.category.toUpperCase()}`,
            weight: 0.85,
          });
        } else if (
          a.value.toLowerCase().includes('user') &&
          b.value.toLowerCase().includes('user')
        ) {
          computedEdges.push({
            id: `edge-${a.id}-${b.id}`,
            source: a.id,
            target: b.id,
            label: 'USER_IDENTITY_LINK',
            weight: 0.95,
          });
        }
      }
    }

    return {
      nodes: computedNodes,
      edges: [...computedEdges, ...customEdges],
    };
  }, [memories, confidenceOverrides, customEdges]);

  // Filtered nodes
  const filteredNodes = nodes.filter((node) => {
    const matchesCategory = filterCategory === 'all' || node.category === filterCategory;
    const matchesSearch =
      node.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      node.value.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  const handleConfidenceChange = (newVal: number) => {
    if (!selectedNodeId) return;
    setConfidenceOverrides((prev) => ({
      ...prev,
      [selectedNodeId]: newVal,
    }));
  };

  const handleCreateEdge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!edgeSource || !edgeTarget || edgeSource === edgeTarget) return;

    setCustomEdges((prev) => [
      ...prev,
      {
        id: `custom-edge-${Date.now()}`,
        source: edgeSource,
        target: edgeTarget,
        label: edgeLabel.toUpperCase(),
        weight: 0.9,
      },
    ]);

    setEdgeSource('');
    setEdgeTarget('');
    setIsAddingEdge(false);
  };

  const handleRemoveEdge = (edgeId: string) => {
    setCustomEdges((prev) => prev.filter((e) => e.id !== edgeId));
  };

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 flex items-center gap-2">
              Interactive Memory Vault Relational Node Graph
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                Episodic DAG
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Visual inspection & manual pruning of stored facts, relational edges & confidence weights.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsAddingEdge(!isAddingEdge)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold transition-all"
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>{isAddingEdge ? 'Cancel Link' : 'Add Relational Link'}</span>
          </button>

          <button
            onClick={onRefresh}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
            title="Refresh Memory Graph"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Manual Link Creator Form Modal/Drawer */}
      {isAddingEdge && (
        <form
          onSubmit={handleCreateEdge}
          className="p-4 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-3 font-mono text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-bold text-cyan-300 flex items-center gap-2">
              <LinkIcon className="w-4 h-4" /> Create Explicit Memory Relation Link
            </span>
            <button
              type="button"
              onClick={() => setIsAddingEdge(false)}
              className="text-slate-400 hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-400 text-[10px] mb-1">Source Memory Node:</label>
              <select
                value={edgeSource}
                onChange={(e) => setEdgeSource(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="">Select Source Node...</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label} ({n.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 text-[10px] mb-1">Target Memory Node:</label>
              <select
                value={edgeTarget}
                onChange={(e) => setEdgeTarget(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="">Select Target Node...</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label} ({n.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 text-[10px] mb-1">Relation Edge Label:</label>
              <input
                type="text"
                value={edgeLabel}
                onChange={(e) => setEdgeLabel(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-200 focus:outline-none focus:border-cyan-500"
                placeholder="RELATION_TYPE"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!edgeSource || !edgeTarget}
            className="w-full py-2 rounded-lg bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400 transition-colors disabled:opacity-50"
          >
            Commit Relational Edge
          </button>
        </form>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">Category Filter:</span>
          {['all', 'profile', 'fact', 'preference', 'context'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-1 rounded-lg border uppercase text-[10px] transition-all ${
                filterCategory === cat
                  ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search graph nodes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Interactive SVG Node Graph Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-2xl p-4 relative overflow-hidden shadow-2xl">
          <svg
            viewBox="0 0 640 480"
            className="w-full h-auto min-h-[400px] cursor-grab active:cursor-grabbing select-none"
          >
            <defs>
              <linearGradient id="edgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.6" />
              </linearGradient>
            </defs>

            {/* Render Edges */}
            {edges.map((edge) => {
              const sourceNode = nodes.find((n) => n.id === edge.source);
              const targetNode = nodes.find((n) => n.id === edge.target);

              if (!sourceNode || !targetNode) return null;

              return (
                <g key={edge.id} className="group">
                  <line
                    x1={sourceNode.x}
                    y1={sourceNode.y}
                    x2={targetNode.x}
                    y2={targetNode.y}
                    stroke="url(#edgeGrad)"
                    strokeWidth={1.5 + edge.weight}
                    strokeDasharray="4 2"
                    className="transition-all opacity-60 group-hover:opacity-100"
                  />
                  <text
                    x={(sourceNode.x + targetNode.x) / 2}
                    y={(sourceNode.y + targetNode.y) / 2 - 4}
                    fill="#94a3b8"
                    fontSize="8"
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    {edge.label}
                  </text>
                </g>
              );
            })}

            {/* Render Nodes */}
            {filteredNodes.map((node) => {
              const isSelected = node.id === selectedNodeId;
              const radius = 18 + node.confidence * 10;
              const isProfile = node.category === 'profile';

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer transition-transform hover:scale-110"
                >
                  {/* Outer Glow Circle */}
                  <circle
                    r={radius + 4}
                    fill={isProfile ? 'rgba(34,211,238,0.15)' : 'rgba(52,211,153,0.15)'}
                    stroke={isSelected ? '#06b6d4' : isProfile ? '#38bdf8' : '#34d399'}
                    strokeWidth={isSelected ? 3 : 1.5}
                    className="animate-pulse"
                  />

                  {/* Core Node Circle */}
                  <circle
                    r={radius}
                    fill={isSelected ? '#0e7490' : '#0f172a'}
                    stroke={isSelected ? '#22d3ee' : '#334155'}
                    strokeWidth="2"
                  />

                  {/* Label Inside Node */}
                  <text
                    y="3"
                    fill="#f8fafc"
                    fontSize="9"
                    fontWeight="bold"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {node.label.slice(0, 10)}
                  </text>

                  {/* Confidence Badge */}
                  <text
                    y={radius + 12}
                    fill={isSelected ? '#22d3ee' : '#94a3b8'}
                    fontSize="8"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    conf: {(node.confidence * 100).toFixed(0)}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Node Inspector & Pruning Drawer */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 font-mono text-xs">
          {selectedNode ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] text-cyan-400 uppercase font-bold">
                    {selectedNode.category} Node
                  </span>
                  <h4 className="text-sm font-bold text-slate-100">{selectedNode.label}</h4>
                </div>
                <button
                  onClick={() => setSelectedNodeId(null)}
                  className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <span className="text-slate-400 font-bold">Stored Value / Payload:</span>
                <p className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-xs break-words">
                  {selectedNode.value}
                </p>
              </div>

              {/* Confidence Weight Adjustment Slider */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400 font-bold flex items-center gap-1">
                    <Sliders className="w-3.5 h-3.5 text-cyan-400" /> Confidence Weight:
                  </span>
                  <span className="text-cyan-300 font-bold">
                    {(selectedNode.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={selectedNode.confidence}
                  onChange={(e) => handleConfidenceChange(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              {/* Connected Relational Edges */}
              <div className="space-y-2">
                <span className="text-slate-400 font-bold">Relational Edges:</span>
                <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                  {edges
                    .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
                    .map((e) => (
                      <div
                        key={e.id}
                        className="p-2 rounded bg-slate-950 border border-slate-800 flex items-center justify-between text-[11px]"
                      >
                        <span className="text-cyan-300 font-bold">{e.label}</span>
                        {e.id.startsWith('custom-edge') && (
                          <button
                            onClick={() => handleRemoveEdge(e.id)}
                            className="text-rose-400 hover:text-rose-300 text-[10px]"
                          >
                            Unlink
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <button
                  onClick={async () => {
                    if (window.confirm(`Are you sure you want to prune memory node "${selectedNode.label}"?`)) {
                      await onDeleteMemory(selectedNode.id);
                      setSelectedNodeId(null);
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold transition-all flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" /> Prune / Delete Node From Vault
                </button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-500 space-y-2">
              <Network className="w-8 h-8 text-slate-700 mx-auto" />
              <p className="text-xs">Click on any graph node to inspect details, adjust confidence weight, or prune node.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
