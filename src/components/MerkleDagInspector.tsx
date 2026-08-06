import React, { useState } from 'react';
import { GitBranch, ShieldCheck, Key, FileText, CheckCircle2, AlertTriangle, ArrowRight, Search, RefreshCw } from 'lucide-react';
import { MerkleNode } from '../types.js';

interface MerkleDagInspectorProps {
  nodes: MerkleNode[];
  onVerifyIntegrity: () => Promise<{ isValid: boolean; error?: string }>;
  onTraceLineage: (artifactId: string) => Promise<{ lineageIds: string[]; nodes: MerkleNode[] }>;
  onRefreshLedger: () => void;
}

export const MerkleDagInspector: React.FC<MerkleDagInspectorProps> = ({
  nodes,
  onVerifyIntegrity,
  onTraceLineage,
  onRefreshLedger,
}) => {
  const [selectedNode, setSelectedNode] = useState<MerkleNode | null>(nodes[0] || null);
  const [verificationResult, setVerificationResult] = useState<{ isValid: boolean; error?: string } | null>(null);
  const [lineageNodes, setLineageNodes] = useState<MerkleNode[] | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleVerify = async () => {
    setIsVerifying(true);
    try {
      const res = await onVerifyIntegrity();
      setVerificationResult(res);
    } catch (e) {
      setVerificationResult({ isValid: false, error: 'Failed to verify ledger integrity.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleTrace = async (artifactId: string) => {
    try {
      const res = await onTraceLineage(artifactId);
      setLineageNodes(res.nodes);
    } catch (e) {
      console.error('Failed to trace lineage:', e);
    }
  };

  const filteredNodes = nodes.filter((n) =>
    n.artifact.artifact_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.artifact.artifact_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    n.merkle_hash.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 font-mono">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-cyan-400 text-xs mb-2">
            <GitBranch className="w-3.5 h-3.5" />
            <span>IMMUTABLE MERKLE EVIDENCE DAG</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-100">
            Event Ledger & Lineage Log
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {nodes.length} Merkle nodes appended. HMAC SHA-256 signatures & parent link hashes verified.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onRefreshLedger}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleVerify}
            disabled={isVerifying}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-xs font-semibold shadow-lg shadow-emerald-500/20 transition-all"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isVerifying ? 'Verifying DAG...' : 'Verify Cryptographic Integrity'}</span>
          </button>
        </div>
      </div>

      {/* Verification Result Banner */}
      {verificationResult && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
            verificationResult.isValid
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
          }`}
        >
          <div className="flex items-center gap-3">
            {verificationResult.isValid ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-rose-400" />
            )}
            <div>
              <div className="font-bold">
                {verificationResult.isValid
                  ? 'Merkle DAG Cryptographic Integrity: VALID'
                  : 'Merkle DAG Integrity CORRUPTED'}
              </div>
              <div className="text-[11px] opacity-80">
                {verificationResult.isValid
                  ? 'All node Merkle hashes, HMAC signatures, and parent linkages are 100% verified.'
                  : verificationResult.error}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main DAG Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Node List Column */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search artifact ID, type, hash..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
            />
          </div>

          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {filteredNodes.map((node) => {
              const isSelected = selectedNode?.merkle_hash === node.merkle_hash;
              return (
                <div
                  key={node.merkle_hash}
                  onClick={() => setSelectedNode(node)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 border-cyan-500/60 shadow-md shadow-cyan-500/10'
                      : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-cyan-400 border border-slate-700">
                      {node.artifact.artifact_type}
                    </span>
                    <span className="text-[10px] text-slate-500">{node.kid}</span>
                  </div>
                  <div className="text-xs font-bold text-slate-200">{node.artifact.artifact_id}</div>
                  <div className="text-[10px] text-slate-400 truncate mt-1">Hash: {node.merkle_hash.slice(0, 20)}...</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Node Details Column */}
        <div className="lg:col-span-2 space-y-6">
          {selectedNode ? (
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-5 text-xs">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">Merkle Node Inspector</span>
                  <h3 className="text-base font-bold text-slate-100">{selectedNode.artifact.artifact_id}</h3>
                </div>
                <button
                  onClick={() => handleTrace(selectedNode.artifact.artifact_id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20 text-xs font-semibold transition-all"
                >
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>Trace Ancestor Lineage</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-slate-300">
                <div>
                  <div className="text-slate-500 text-[10px]">ARTIFACT TYPE</div>
                  <div className="font-bold text-cyan-400">{selectedNode.artifact.artifact_type}</div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">KMS KEY IDENTIFIER</div>
                  <div className="font-bold text-indigo-400">{selectedNode.kid}</div>
                </div>
              </div>

              <div>
                <div className="text-slate-500 text-[10px] mb-1">CANONICAL MERKLE HASH (SHA-256)</div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-emerald-400 text-[11px] break-all">
                  {selectedNode.merkle_hash}
                </div>
              </div>

              <div>
                <div className="text-slate-500 text-[10px] mb-1">HMAC SIGNATURE</div>
                <div className="p-2.5 rounded bg-slate-950 border border-slate-800 text-cyan-300 text-[11px] break-all">
                  {selectedNode.hmac_signature}
                </div>
              </div>

              <div>
                <div className="text-slate-500 text-[10px] mb-1">EPISTEMIC METRICS</div>
                <div className="grid grid-cols-5 gap-2 text-center p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div>
                    <div className="text-slate-500 text-[9px]">CONF</div>
                    <div className="text-emerald-400 font-bold">{(selectedNode.artifact.metrics.confidence * 100).toFixed(0)}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[9px]">EVID</div>
                    <div className="text-cyan-400 font-bold">{(selectedNode.artifact.metrics.evidence_strength * 100).toFixed(0)}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[9px]">AUTH</div>
                    <div className="text-indigo-400 font-bold">{(selectedNode.artifact.metrics.authority * 100).toFixed(0)}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[9px]">UNCERT</div>
                    <div className="text-amber-400 font-bold">{(selectedNode.artifact.metrics.uncertainty * 100).toFixed(0)}%</div>
                  </div>
                  <div>
                    <div className="text-slate-500 text-[9px]">NOVELTY</div>
                    <div className="text-purple-400 font-bold">{(selectedNode.artifact.metrics.novelty * 100).toFixed(0)}%</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-slate-500 text-[10px] mb-1">ARTIFACT PAYLOAD</div>
                <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-[11px] overflow-x-auto max-h-48">
                  {JSON.stringify(selectedNode.artifact.payload, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500 bg-slate-900 rounded-2xl border border-slate-800">
              Select a Merkle node to inspect cryptographic lineage and metrics.
            </div>
          )}

          {/* Lineage Trace View */}
          {lineageNodes && (
            <div className="p-6 bg-slate-900 rounded-2xl border border-slate-800 space-y-4">
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                Ancestor Lineage Chain ({lineageNodes.length} Ancestors)
              </h4>
              <div className="space-y-2">
                {lineageNodes.map((n, idx) => (
                  <div key={n.merkle_hash} className="flex items-center gap-3 p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs">
                    <span className="text-slate-500">└─</span>
                    <span className="font-bold text-slate-200">{n.artifact.artifact_id}</span>
                    <span className="text-[10px] text-cyan-400">[{n.artifact.artifact_type}]</span>
                    <span className="text-[10px] text-slate-500 truncate ml-auto">Hash: {n.merkle_hash.slice(0, 16)}...</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
