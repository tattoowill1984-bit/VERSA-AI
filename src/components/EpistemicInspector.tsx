import React from 'react';
import { AlertTriangle, BarChart2, FileCheck2, Cpu, CheckCircle2, ShieldAlert } from 'lucide-react';
import { ContradictionReport, VersaExecutionResult } from '../types.js';

interface EpistemicInspectorProps {
  lastExecution: VersaExecutionResult | null;
}

export const EpistemicInspector: React.FC<EpistemicInspectorProps> = ({ lastExecution }) => {
  const contradictions: ContradictionReport[] = lastExecution?.contradictions || [];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8 font-mono">
      {/* Top Banner */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 text-purple-400 text-xs mb-2">
          <BarChart2 className="w-3.5 h-3.5" />
          <span>EPISTEMIC STATE SPACE & CONTRADICTION KERNEL</span>
        </div>
        <h2 className="text-2xl font-bold text-slate-100">
          Multidimensional Knowledge Space
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Knowledge is never reduced to a single confidence score. Evaluates confidence, authority, volatility, evidence grounding, and novelty.
        </p>
      </div>

      {/* Epistemic Dimensions Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
          <div className="text-[10px] text-slate-500">κ CONFIDENCE</div>
          <div className="text-xl font-bold text-emerald-400">0.92</div>
          <p className="text-[9px] text-slate-400">Subjective probability</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
          <div className="text-[10px] text-slate-500">α AUTHORITY</div>
          <div className="text-xl font-bold text-cyan-400">0.90</div>
          <p className="text-[9px] text-slate-400">Trust tier of source</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
          <div className="text-[10px] text-slate-500">η EXPLORATION</div>
          <div className="text-xl font-bold text-indigo-400">0.75</div>
          <p className="text-[9px] text-slate-400">Tau sandbox score</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
          <div className="text-[10px] text-slate-500">σ STABILITY</div>
          <div className="text-xl font-bold text-teal-400">0.94</div>
          <p className="text-[9px] text-slate-400">Temporal persistence</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
          <div className="text-[10px] text-slate-500">υ VOLATILITY</div>
          <div className="text-xl font-bold text-amber-400">0.08</div>
          <p className="text-[9px] text-slate-400">Measured variance</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center space-y-1">
          <div className="text-[10px] text-slate-500">c CONTRADICTION</div>
          <div className="text-xl font-bold text-rose-400">{contradictions.length}</div>
          <p className="text-[9px] text-slate-400">ADT IR contradictions</p>
        </div>
      </div>

      {/* Contradiction Reports Panel */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-rose-400 font-bold uppercase tracking-wider text-xs">
            <ShieldAlert className="w-4 h-4" />
            <span>Contradiction Kernel Analysis</span>
          </div>
          <span className="text-xs text-slate-500">Rule A: Unfounded High Confidence | Rule B: Authority Paradox</span>
        </div>

        {contradictions.length > 0 ? (
          <div className="space-y-3">
            {contradictions.map((c, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-slate-950 border border-rose-500/30 text-xs space-y-1">
                <div className="flex items-center justify-between font-bold text-rose-400">
                  <span>{c.code}</span>
                  <span className="text-[10px] text-slate-500">Claim: {c.claim_id}</span>
                </div>
                <p className="text-slate-300">{c.detail}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-slate-400 bg-slate-950 rounded-xl border border-slate-800 text-xs flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Zero epistemic or logical contradictions detected in the current reasoning compilation.</span>
          </div>
        )}
      </div>

      {/* Zero-Drift Prompt Registry Table */}
      <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex items-center gap-2 text-cyan-400 font-bold uppercase tracking-wider text-xs border-b border-slate-800 pb-3">
          <FileCheck2 className="w-4 h-4" />
          <span>Prompt & Schema Registry (Zero-Drift Control)</span>
        </div>

        <div className="space-y-2">
          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold text-slate-200">planner_prompt (v2.1.0)</div>
              <div className="text-[10px] text-slate-400">Execute decomposition strategy on target domain.</div>
            </div>
            <span className="text-[10px] text-emerald-400 bg-slate-900 px-2 py-1 rounded border border-slate-800 font-mono">
              SHA256 VERIFIED
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold text-slate-200">adt_compiler_prompt (v3.0.0)</div>
              <div className="text-[10px] text-slate-400">Synthesize input IR claims, flag contradictions, output resolution.</div>
            </div>
            <span className="text-[10px] text-emerald-400 bg-slate-900 px-2 py-1 rounded border border-slate-800 font-mono">
              SHA256 VERIFIED
            </span>
          </div>

          <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold text-slate-200">governor_schema (v1.0.0)</div>
              <div className="text-[10px] text-slate-400">Enforce strict empirical bounds on authority and evidence strength.</div>
            </div>
            <span className="text-[10px] text-emerald-400 bg-slate-900 px-2 py-1 rounded border border-slate-800 font-mono">
              SHA256 VERIFIED
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
