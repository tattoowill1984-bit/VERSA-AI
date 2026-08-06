import React, { useState } from 'react';
import { Layers, Shield, Cpu, GitMerge, Lock, CheckCircle2, ArrowDown, Activity, FileCheck, Terminal } from 'lucide-react';
import { VersaExecutionResult } from '../types.js';

interface SpineVisualizerProps {
  lastExecution: VersaExecutionResult | null;
}

export const SpineVisualizer: React.FC<SpineVisualizerProps> = ({ lastExecution }) => {
  const [selectedLayer, setSelectedLayer] = useState<string | null>(null);

  const spineLayers = [
    {
      id: 'human_will',
      name: 'HUMAN / WILL',
      subtitle: 'Intent Anchor & Reality-Bound Filter',
      desc: 'Captures authentic human intent and lived context. What is the human actually trying to do?',
      type: 'HUMAN',
    },
    {
      id: 'capability_fabric',
      name: 'CAPABILITY FABRIC',
      subtitle: 'Governed Interface to External Power',
      desc: 'Mints cryptographic capability tokens signed by KMS. Enforces Capability ≠ Permission.',
      type: 'SECURITY',
    },
    {
      id: 'observation_envelope',
      name: 'OBSERVATION ENVELOPE',
      subtitle: 'Raw Signal Ingress & Epistemic Packaging',
      desc: 'Wraps input signal with source, context, timestamp, modality, provenance, and uncertainty metrics.',
      type: 'INGRESS',
    },
    {
      id: 'fast_loop',
      name: 'FAST LOOP',
      subtitle: 'Immediate Operational Triage',
      desc: 'Handles immediate operational triage (Ignore, Process, Defer, Protect, Escalate) at sub-second latency.',
      type: 'TRIAGE',
    },
    {
      id: 'anamnesis_memgate',
      name: 'ANAMNESIS / MEMGATE',
      subtitle: 'Historical Memory & Interrogation Boundary',
      desc: 'Evaluates retrieved facts for relevance, temporal validity, provenance, scope, and safety. Remember without obeying.',
      type: 'MEMORY',
    },
    {
      id: 'epistemic_contradiction',
      name: 'EPISTEMIC STATE & CONTRADICTION KERNEL',
      subtitle: 'Multidimensional Epistemic Space & ADT Compiler',
      desc: 'Compiles Merkle DAG artifacts into ADT IR claims. Identifies Unfounded High Confidence and Authority Paradoxes.',
      type: 'ANALYSIS',
    },
    {
      id: 'cognitive_fabric',
      name: 'COGNITIVE FABRIC (WILL, EINSTEIN, SABRINA)',
      subtitle: 'Dialectical Multi-Vector Reasoning',
      desc: 'Independent vector generation across Intent Anchor (Will), Formal Invariants (Einstein), and Blind-spot Hunter (Sabrina).',
      type: 'REASONING',
    },
    {
      id: 'uwam_consultation',
      name: 'UWAM / MULTI-MODEL CONSULTATION',
      subtitle: 'Gemini Foundation Substrate',
      desc: 'Consults Gemini model substrate for candidate synthesis without granting direct state mutation authority.',
      type: 'AI_MODEL',
    },
    {
      id: 'shadow_tau',
      name: 'SHADOW SIMULATOR & TAU SANDBOX',
      subtitle: 'Counterfactual Analysis & Friction Map',
      desc: 'Evaluates 2nd/3rd order effects, failure modes, and reversibility in an isolated predictive universe.',
      type: 'SANDBOX',
    },
    {
      id: 'sentinel_governor',
      name: 'SENTINEL GOVERNOR & FORMAL CONTRACTS',
      subtitle: 'Zero-Tolerance Policy Audit',
      desc: 'Verifies zero-tolerance invariants, authority floors (>= 0.40), and threat posture rules before commit.',
      type: 'GOVERNANCE',
    },
    {
      id: 'commit_receipt',
      name: 'COMMIT RECEIPT & IMMUTABLE LEDGER',
      subtitle: 'Merkle Evidence DAG Mutation',
      desc: 'Generates cryptographically signed Commit Receipt and commits state transition into append-only Merkle DAG.',
      type: 'MUTATION',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono text-cyan-400 mb-2">
          <Layers className="w-3.5 h-3.5" />
          <span>COGNITIVE SUBSTRATE EXECUTION SPINE</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-100">
          The Complete Execution Spine (Anamnesis Sentinel v2.0)
        </h2>
        <p className="text-xs text-slate-400 font-mono mt-1">
          A coupled dynamical system operating across Fast Loop, Echo Reflection, and Sentinel Governance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Spine Flow Column */}
        <div className="lg:col-span-2 space-y-3">
          {spineLayers.map((layer, idx) => {
            const stepData = lastExecution?.spineTrace.find((s) => s.name.toLowerCase().includes(layer.name.split(' ')[0].toLowerCase()));
            const isSelected = selectedLayer === layer.id;

            return (
              <React.Fragment key={layer.id}>
                <div
                  onClick={() => setSelectedLayer(layer.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 border-cyan-500/60 shadow-lg shadow-cyan-500/10'
                      : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-md bg-slate-800 text-slate-400 font-mono text-xs flex items-center justify-center font-bold">
                        {idx + 1}
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-slate-200 font-mono">{layer.name}</h3>
                        <p className="text-xs text-slate-400">{layer.subtitle}</p>
                      </div>
                    </div>

                    {stepData ? (
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          stepData.status === 'PASSED'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}
                      >
                        {stepData.status}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-600">INVARIANT</span>
                    )}
                  </div>

                  {isSelected && (
                    <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-300 font-mono leading-relaxed space-y-2">
                      <p>{layer.desc}</p>
                      {stepData?.details && (
                        <div className="p-2 rounded bg-slate-950 border border-slate-800 text-cyan-300 text-[11px]">
                          <strong>Live Substrate Trace:</strong> {stepData.details}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {idx < spineLayers.length - 1 && (
                  <div className="flex justify-center my-0.5">
                    <ArrowDown className="w-4 h-4 text-slate-700" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Live Substrate Inspector Panel */}
        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 font-mono text-xs space-y-4">
            <div className="flex items-center gap-2 text-cyan-400 font-bold uppercase tracking-wider border-b border-slate-800 pb-2">
              <Activity className="w-4 h-4" />
              <span>Substrate Telemetry</span>
            </div>

            <div>
              <div className="text-slate-500">LAST EXECUTION ID:</div>
              <div className="text-slate-200 font-bold">{lastExecution?.executionId || 'No active run'}</div>
            </div>

            <div>
              <div className="text-slate-500">GOVERNANCE POSTURE:</div>
              <div className="text-emerald-400 font-bold">{lastExecution?.postureLevel || 'NORMAL'}</div>
            </div>

            <div>
              <div className="text-slate-500">COMMIT RECEIPT:</div>
              <div className="text-cyan-300 font-bold truncate">
                {lastExecution?.commitReceipt?.receipt_id || 'Pending commit'}
              </div>
            </div>

            <div>
              <div className="text-slate-500">MERKLE LEAF HASH:</div>
              <div className="text-indigo-400 font-bold truncate">
                {lastExecution?.leafMerkleNode?.merkle_hash || 'Pending leaf node'}
              </div>
            </div>

            <div>
              <div className="text-slate-500">FRICTION COST (TAU):</div>
              <div className="text-amber-400 font-bold">
                {lastExecution?.tauSimulation ? `${(lastExecution.tauSimulation.frictionCost * 100).toFixed(0)}%` : '0%'}
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 font-mono text-xs space-y-3">
            <div className="flex items-center gap-2 text-indigo-400 font-bold uppercase tracking-wider border-b border-slate-800 pb-2">
              <Shield className="w-4 h-4" />
              <span>Constitutional Invariants</span>
            </div>
            <ul className="space-y-2 text-slate-400 text-[11px] list-disc pl-4">
              <li>Capability ≠ Permission</li>
              <li>Observation ≠ Truth</li>
              <li>Truth ≠ Authority</li>
              <li>Authority ≠ Memory</li>
              <li>Memory ≠ Permission to Act</li>
              <li>Uncertainty must not be silently converted into certainty</li>
              <li>Contradiction must not be erased</li>
              <li>Commit = Real</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
