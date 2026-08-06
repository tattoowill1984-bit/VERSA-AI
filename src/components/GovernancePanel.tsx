import React, { useState } from 'react';
import { Shield, Key, Flame, Lock, Play, RefreshCw, CheckCircle2, AlertTriangle, FileText, Cpu, AlertCircle, ShieldAlert, Terminal } from 'lucide-react';
import { BurnLogEntry, CommitReceipt, PostureLevel, QuarantinedBranch } from '../types.js';
import { ProposedTierAction } from './PolicyGovernorModal.js';

interface GovernancePanelProps {
  posture: PostureLevel;
  onUpdatePosture: (level: PostureLevel) => void;
  onRotateKmsKey: () => void;
  onRunEvaluation: () => Promise<any>;
  onProposeTierAction?: (action: ProposedTierAction) => void;
  burnLog: BurnLogEntry[];
  quarantine: QuarantinedBranch[];
  commitReceipts: CommitReceipt[];
}

export const GovernancePanel: React.FC<GovernancePanelProps> = ({
  posture,
  onUpdatePosture,
  onRotateKmsKey,
  onRunEvaluation,
  onProposeTierAction,
  burnLog,
  quarantine,
  commitReceipts,
}) => {
  const [evalResult, setEvalResult] = useState<any | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isRotatingKey, setIsRotatingKey] = useState(false);

  const handleRunEval = async () => {
    setIsEvaluating(true);
    try {
      const res = await onRunEvaluation();
      setEvalResult(res);
    } catch (e) {
      console.error('Failed to run evaluation harness:', e);
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleRotateKey = async () => {
    setIsRotatingKey(true);
    try {
      await onRotateKmsKey();
    } finally {
      setIsRotatingKey(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 font-mono">
      {/* Top Banner */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-indigo-400 text-xs mb-2">
          <Shield className="w-3.5 h-3.5" />
          <span>FORMAL POLICY CONTRACTS & DETERMINISTIC GOVERNOR</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-100">
          Governance & Threat Posture Controller
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Zero-tolerance invariant checks, KMS secret rotation, Burn Log negative knowledge, and Replayable Evaluation.
        </p>
      </div>

      {/* Posture Ladder Controls */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          Threat Posture Ladder
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => onUpdatePosture(PostureLevel.NORMAL)}
            className={`p-4 rounded-xl border text-left transition-all ${
              posture === PostureLevel.NORMAL
                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-300 shadow-lg shadow-emerald-500/10 font-bold'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs">NORMAL</span>
              {posture === PostureLevel.NORMAL && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            </div>
            <p className="text-[11px] font-normal opacity-80">
              Standard operation. High throughput & standard verification.
            </p>
          </button>

          <button
            onClick={() => onUpdatePosture(PostureLevel.DUCK)}
            className={`p-4 rounded-xl border text-left transition-all ${
              posture === PostureLevel.DUCK
                ? 'bg-amber-500/10 border-amber-500 text-amber-300 shadow-lg shadow-amber-500/10 font-bold'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs">🦆 DUCK (Lil Duck)</span>
              {posture === PostureLevel.DUCK && <CheckCircle2 className="w-4 h-4 text-amber-400" />}
            </div>
            <p className="text-[11px] font-normal opacity-80">
              Honest progress through incomplete understanding ("Keep paddling").
            </p>
          </button>

          <button
            onClick={() => onUpdatePosture(PostureLevel.RAPTOR)}
            className={`p-4 rounded-xl border text-left transition-all ${
              posture === PostureLevel.RAPTOR
                ? 'bg-indigo-500/10 border-indigo-500 text-indigo-300 shadow-lg shadow-indigo-500/10 font-bold'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs">RAPTOR</span>
              {posture === PostureLevel.RAPTOR && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
            </div>
            <p className="text-[11px] font-normal opacity-80">
              Elevated analytical defense, red-teaming, and strict citations.
            </p>
          </button>

          <button
            onClick={() => onUpdatePosture(PostureLevel.STONEWALL)}
            className={`p-4 rounded-xl border text-left transition-all ${
              posture === PostureLevel.STONEWALL
                ? 'bg-rose-500/10 border-rose-500 text-rose-300 shadow-lg shadow-rose-500/10 font-bold'
                : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs">STONEWALL</span>
              {posture === PostureLevel.STONEWALL && <Lock className="w-4 h-4 text-rose-400" />}
            </div>
            <p className="text-[11px] font-normal opacity-80">
              Hard defensive lockdown. All durable state mutations blocked.
            </p>
          </button>
        </div>
      </div>

      {/* Evaluation Harness & KMS Rotation Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Substrate Evaluation Harness */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
              Automated Replayable Evaluation Harness
            </h3>
            <button
              onClick={handleRunEval}
              disabled={isEvaluating}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20 text-xs font-semibold transition-all"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isEvaluating ? 'Running Audit...' : 'Run Audit Harness'}</span>
            </button>
          </div>

          {evalResult ? (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2 text-slate-300">
              <div className="flex items-center justify-between font-bold">
                <span>EVALUATION STATUS:</span>
                <span
                  className={
                    evalResult.eval_status === 'SUCCESS' ? 'text-emerald-400' : 'text-rose-400'
                  }
                >
                  {evalResult.eval_status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>MERKLE DAG INTEGRITY:</span>
                <span className="text-cyan-300">{evalResult.merkle_dag_integrity}</span>
              </div>
              <div className="flex items-center justify-between">
                <span>ARTIFACTS EVALUATED:</span>
                <span className="text-slate-200">{evalResult.total_artifacts_evaluated}</span>
              </div>
              <div>
                <span className="text-slate-500">PROMPT REGISTRY SHA-256 HASHES:</span>
                <div className="mt-1 space-y-1 text-[10px] text-slate-400">
                  <div>Planner: {evalResult.registered_prompts?.planner?.slice(0, 24)}...</div>
                  <div>ADT Compiler: {evalResult.registered_prompts?.adt_compiler?.slice(0, 24)}...</div>
                  <div>Versa Core: {evalResult.registered_prompts?.versa_core?.slice(0, 24)}...</div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-4 text-center">
              Click 'Run Audit Harness' to test complete end-to-end replayability and zero-drift prompt hashes.
            </p>
          )}
        </div>

        {/* KMS Secret Key Rotation */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">
              Production KMS Key Management
            </h3>
            <button
              onClick={handleRotateKey}
              disabled={isRotatingKey}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/20 text-xs font-semibold transition-all"
            >
              <Key className="w-3.5 h-3.5" />
              <span>{isRotatingKey ? 'Rotating Key...' : 'Rotate Key Identifier (KID)'}</span>
            </button>
          </div>

          <p className="text-xs text-slate-400">
            Rotates HMAC SHA-256 active signing secrets without invalidating historical Merkle DAG signatures.
          </p>
        </div>
      </div>

      {/* Tiered Tool Execution Policy Governor Intercept Test Suite */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4 font-mono">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                Tiered Policy Governor Action Modals
              </h3>
              <p className="text-[11px] text-slate-400">
                Test actionable confirmation modals for Tier 2 and Tier 3 system-level actions proposed by Versa.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Tier 2 Test Trigger */}
          <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/30 space-y-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
              TIER 2 ELEVATED ACTION
            </span>
            <h4 className="text-xs font-bold text-slate-200">System State Parameter Mutation</h4>
            <p className="text-[11px] text-slate-400">
              Proposes modifying long-term system memory parameters or posture levels.
            </p>
            <button
              onClick={() =>
                onProposeTierAction?.({
                  id: `action-${Date.now()}`,
                  toolName: 'memory.update_weights',
                  tier: 2,
                  targetSystem: 'MemoryVaultEngine',
                  params: { decayFactor: 0.85, confidenceFloor: 0.70 },
                  impactAnalysis:
                    'Re-evaluates confidence weights across all episodic facts. Requires confirmation before mutating persistent state.',
                  postureContext: posture,
                })
              }
              className="w-full py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold transition-all flex items-center justify-center gap-2"
            >
              <Terminal className="w-3.5 h-3.5" /> Trigger Tier 2 Intercept Modal
            </button>
          </div>

          {/* Tier 3 Test Trigger */}
          <div className="p-4 rounded-xl bg-slate-950 border border-rose-500/30 space-y-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
              TIER 3 CRITICAL ACTION
            </span>
            <h4 className="text-xs font-bold text-slate-200">Critical Substrate Purge / Reset</h4>
            <p className="text-[11px] text-slate-400">
              Proposes high-impact operations like database resets or emergency lockdowns.
            </p>
            <button
              onClick={() =>
                onProposeTierAction?.({
                  id: `action-${Date.now()}`,
                  toolName: 'database.reset',
                  tier: 3,
                  targetSystem: 'AnamnesisPersistentStore',
                  params: { scope: 'FULL_CACHE_AND_BURNOUT_LOGS', confirmToken: 'RESET_2026' },
                  impactAnalysis:
                    'HIGH RISK: Purges cached execution results and resets active KMS sessions. High-impact action under governor rules.',
                  postureContext: posture,
                })
              }
              className="w-full py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition-all flex items-center justify-center gap-2"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Trigger Tier 3 Intercept Modal
            </button>
          </div>
        </div>
      </div>

      {/* Burn Log & Quarantined Branches */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Burn Log */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-amber-400 font-bold uppercase tracking-wider text-xs border-b border-slate-800 pb-2">
            <Flame className="w-4 h-4" />
            <span>Burn Log (Negative Knowledge)</span>
          </div>

          <div className="space-y-3 max-h-60 overflow-y-auto">
            {burnLog.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                <div className="font-bold text-slate-200">{item.reason}</div>
                <div className="text-[10px] text-amber-400">Path: {item.failedPath}</div>
                <div className="text-[10px] text-slate-400">Constraint: {item.mitigationConstraint}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Counterfactual Quarantine */}
        <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-rose-400 font-bold uppercase tracking-wider text-xs border-b border-slate-800 pb-2">
            <Lock className="w-4 h-4" />
            <span>Counterfactual Quarantine</span>
          </div>

          {quarantine.length > 0 ? (
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {quarantine.map((q) => (
                <div key={q.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                  <div className="font-bold text-slate-200">{q.artifactId}</div>
                  <div className="text-[10px] text-rose-400">Reason: {q.reason}</div>
                  <div className="text-[10px] text-slate-400">Threat Level: {q.threatLevel}</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-8 text-center">
              No quarantined branches. Isolated unsafe branches remain recorded without history deletion.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
