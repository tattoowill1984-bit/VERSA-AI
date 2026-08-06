import React from 'react';
import { ShieldAlert, ShieldCheck, AlertTriangle, Cpu, Terminal, X, Check, Lock, Shield } from 'lucide-react';

export interface ProposedTierAction {
  id: string;
  toolName: string;
  tier: 2 | 3;
  targetSystem: string;
  params: Record<string, any>;
  impactAnalysis: string;
  postureContext: string;
}

interface PolicyGovernorModalProps {
  action: ProposedTierAction | null;
  onApprove: (action: ProposedTierAction) => void;
  onReject: (action: ProposedTierAction, reason: string) => void;
  onClose: () => void;
}

export const PolicyGovernorModal: React.FC<PolicyGovernorModalProps> = ({
  action,
  onApprove,
  onReject,
  onClose,
}) => {
  if (!action) return null;

  const isTier3 = action.tier === 3;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md font-mono animate-fade-in">
      <div
        className={`w-full max-w-xl rounded-2xl border bg-slate-900 shadow-2xl overflow-hidden space-y-0 ${
          isTier3
            ? 'border-rose-500/60 shadow-[0_0_30px_rgba(244,63,94,0.25)]'
            : 'border-amber-500/60 shadow-[0_0_30px_rgba(245,158,11,0.2)]'
        }`}
      >
        {/* Modal Banner Header */}
        <div
          className={`p-4 sm:p-5 flex items-center justify-between border-b ${
            isTier3
              ? 'bg-rose-950/40 border-rose-500/30 text-rose-300'
              : 'bg-amber-950/40 border-amber-500/30 text-amber-300'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl border ${
                isTier3
                  ? 'bg-rose-500/20 border-rose-500/40 text-rose-400'
                  : 'bg-amber-500/20 border-amber-500/40 text-amber-400'
              }`}
            >
              <ShieldAlert className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                    isTier3
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  Tier {action.tier} Action
                </span>
                <span className="text-xs font-bold text-slate-100">
                  Deterministic Policy Intercept
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-100 mt-0.5">
                {isTier3 ? 'CRITICAL SYSTEM ACTION CONFIRMATION' : 'ELEVATED SYSTEM MUTATION PROPOSAL'}
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Details Body */}
        <div className="p-5 space-y-4 text-xs">
          {/* Tool Identifier & Target System */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 uppercase">Proposed Tool:</span>
              <div className="font-bold text-cyan-400 flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5" />
                {action.toolName}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] text-slate-500 uppercase">Target System:</span>
              <div className="font-bold text-indigo-400 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                {action.targetSystem}
              </div>
            </div>
          </div>

          {/* Action Parameter Payload */}
          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Action Parameters Payload:</span>
            <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 overflow-x-auto text-[11px] leading-relaxed">
              {JSON.stringify(action.params, null, 2)}
            </pre>
          </div>

          {/* Impact Analysis & Posture Policy */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 text-slate-300 font-bold">
              <AlertTriangle className={`w-4 h-4 ${isTier3 ? 'text-rose-400' : 'text-amber-400'}`} />
              <span>Safety & Policy Impact Analysis</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed">{action.impactAnalysis}</p>
            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-500">
              <span>Active Posture: {action.postureContext}</span>
              <span>Governor Gate ID: {action.id}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            onClick={() => onReject(action, 'User vetoed Tier action via Policy Governor modal.')}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/40 font-bold transition-all flex items-center gap-1.5 text-xs"
          >
            <X className="w-4 h-4" /> Veto / Reject Action
          </button>

          <button
            onClick={() => onApprove(action)}
            className={`px-5 py-2 rounded-xl font-bold transition-all flex items-center gap-1.5 text-xs shadow-lg ${
              isTier3
                ? 'bg-rose-500 hover:bg-rose-400 text-slate-950 shadow-rose-500/20'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/20'
            }`}
          >
            <Check className="w-4 h-4" /> Approve & Execute Tier Action
          </button>
        </div>
      </div>
    </div>
  );
};
