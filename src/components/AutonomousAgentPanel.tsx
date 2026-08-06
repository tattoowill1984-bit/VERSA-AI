import React, { useState } from 'react';
import {
  Terminal,
  Cpu,
  Workflow,
  CheckCircle2,
  Play,
  Layers,
  Sparkles,
  Zap,
  ArrowRight,
  ShieldCheck,
  Brain,
  ListTodo,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { AutonomousToolCall, DeepReasoningProof, LongHorizonGoal } from '../types.js';

interface AutonomousAgentPanelProps {
  onExecutePrompt: (prompt: string) => Promise<void>;
  isExecuting: boolean;
  recentTools?: AutonomousToolCall[];
  latestProof?: DeepReasoningProof;
  activeGoal?: LongHorizonGoal;
}

export const AutonomousAgentPanel: React.FC<AutonomousAgentPanelProps> = ({
  onExecutePrompt,
  isExecuting,
  recentTools = [],
  latestProof,
  activeGoal,
}) => {
  const [activeTab, setActiveTab] = useState<'tools' | 'deep_reasoning' | 'long_horizon'>('tools');

  // Custom tool execution playground states
  const [selectedTool, setSelectedTool] = useState<'terminal_command' | 'code_sandbox' | 'math_prover' | 'api_navigator'>('terminal_command');
  const [toolParam, setToolParam] = useState('git status --verify-invariants');
  const [toolOutput, setToolOutput] = useState<AutonomousToolCall | null>(null);
  const [isToolRunning, setIsToolRunning] = useState(false);

  // Custom math/logic puzzle query
  const [puzzlePrompt, setPuzzlePrompt] = useState(
    'Prove that for any prime p > 3, p^2 - 1 is divisible by 24 using zero-shot invariant deduction.'
  );

  // Custom long horizon objective
  const [goalObjective, setGoalObjective] = useState(
    'Deploy multi-region microservice cluster with zero-drift Merkle state synchronization across 10,000 steps.'
  );

  const handleRunCustomTool = async () => {
    setIsToolRunning(true);
    setToolOutput(null);
    try {
      const args = selectedTool === 'terminal_command' ? { cmd: toolParam } : selectedTool === 'code_sandbox' ? { code: toolParam } : { query: toolParam };
      const res = await fetch('/api/versa/tools/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolName: selectedTool, args }),
      });
      const data = await res.json();
      setToolOutput(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsToolRunning(false);
    }
  };

  const handleTriggerDeepReasoning = async () => {
    await onExecutePrompt(puzzlePrompt);
  };

  const handleTriggerLongHorizon = async () => {
    await onExecutePrompt(`Workflow Goal: ${goalObjective}`);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Cpu className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-bold font-mono text-slate-100 flex items-center gap-2">
              Autonomous Agent & Reasoning Fabric
              <span className="text-xs px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-mono">
                v2.0 Active
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Multi-step terminal execution, zero-shot formal proofs & long-horizon goal trajectories.
            </p>
          </div>
        </div>

        {/* Tab Navigation Controls */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 font-mono text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('tools')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'tools'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Autonomous Tools</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('deep_reasoning')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'deep_reasoning'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Deep Reasoning</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('long_horizon')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
              activeTab === 'long_horizon'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Workflow className="w-3.5 h-3.5" />
            <span>Long-Horizon Goals</span>
          </button>
        </div>
      </div>

      {/* TAB 1: AUTONOMOUS TOOLS */}
      {activeTab === 'tools' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Direct Tool Runner */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-cyan-400 flex items-center gap-2">
                  <Terminal className="w-4 h-4" /> Custom Tool Execution Terminal
                </span>
                <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> CBAC Enforced
                </span>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-slate-400">Select Tool Subsystem:</label>
                <select
                  value={selectedTool}
                  onChange={(e: any) => setSelectedTool(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  <option value="terminal_command">Terminal Command Runner (Virtual Shell)</option>
                  <option value="code_sandbox">Code Sandbox REPL & Evaluator</option>
                  <option value="math_prover">Formal Math & Symbolic Logic Solver</option>
                  <option value="api_navigator">Web & API Endpoint Navigator</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-slate-400">Command / Expression Argument:</label>
                <textarea
                  value={toolParam}
                  onChange={(e) => setToolParam(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="button"
                onClick={handleRunCustomTool}
                disabled={isToolRunning}
                className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-mono text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-50"
              >
                {isToolRunning ? <Cpu className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                <span>Execute Autonomous Tool Action</span>
              </button>

              {toolOutput && (
                <div className="p-3 rounded-lg bg-slate-900 border border-cyan-500/40 space-y-2 text-xs font-mono">
                  <div className="flex items-center justify-between text-[11px] text-cyan-300">
                    <span>Tool: {toolOutput.toolName} ({toolOutput.executionTimeMs}ms)</span>
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> {toolOutput.status}
                    </span>
                  </div>
                  <pre className="p-2 rounded bg-slate-950 text-slate-300 text-[11px] overflow-x-auto whitespace-pre-wrap border border-slate-800">
                    {toolOutput.output}
                  </pre>
                </div>
              )}
            </div>

            {/* Execution History Feed */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <span className="text-xs font-mono font-bold text-slate-300 flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" /> Recent Tool Invocations Log
              </span>

              {recentTools.length === 0 ? (
                <div className="p-6 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-800 rounded-lg">
                  No automated tool calls recorded in current session. Execute a query with "run command" or "eval code" to see real-time agent tool traces.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                  {recentTools.map((t, idx) => (
                    <div key={t.toolId || idx} className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono font-bold text-cyan-300">
                        <span>{t.toolName} [{t.category.toUpperCase()}]</span>
                        <span className="text-[10px] text-slate-400">{t.executionTimeMs}ms</span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-300 truncate">{t.output.split('\n')[0]}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DEEP REASONING & SYNTHETIC PROBLEM SOLVING */}
      {activeTab === 'deep_reasoning' && (
        <div className="space-y-6">
          <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-cyan-400 flex items-center gap-2">
                <Brain className="w-4 h-4" /> Zero-Shot Formal Proof & Logic Solver
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Einstein Deductive Vector + Sabrina Red-Team
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-slate-400">Mathematical Proof or Logic Puzzle Prompt:</label>
              <textarea
                value={puzzlePrompt}
                onChange={(e) => setPuzzlePrompt(e.target.value)}
                rows={2}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="button"
              onClick={handleTriggerDeepReasoning}
              disabled={isExecuting}
              className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-mono text-xs transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-50"
            >
              {isExecuting ? <Cpu className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Execute Deep Reasoning Proof Request</span>
            </button>
          </div>

          {latestProof ? (
            <div className="p-5 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-xs font-mono text-slate-400">Proof Artifact ID: {latestProof.proofId}</span>
                  <h3 className="text-sm font-bold font-mono text-cyan-300">{latestProof.problemType}</h3>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold font-mono text-emerald-400 flex items-center gap-1 justify-end">
                    <CheckCircle2 className="w-4 h-4" /> Q.E.D. VERIFIED
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Epistemic Confidence: {(latestProof.epistemicConfidence * 100).toFixed(0)}%
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-mono text-slate-400 font-bold">Premise / Target:</span>
                <p className="p-2.5 rounded bg-slate-900 text-xs font-mono text-slate-200 border border-slate-800">
                  {latestProof.premise}
                </p>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-mono text-slate-400 font-bold">Step-by-Step Formal Derivation:</span>
                <div className="space-y-2">
                  {latestProof.steps.map((s) => (
                    <div key={s.stepNumber} className="p-3 rounded bg-slate-900 border border-slate-800 flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-bold font-mono flex items-center justify-center shrink-0">
                        {s.stepNumber}
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-xs font-mono text-slate-100 font-bold">{s.statement}</p>
                        <p className="text-[11px] font-mono text-slate-400">Justification: {s.justification}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                {latestProof.invariants.map((inv, idx) => (
                  <span key={idx} className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-300">
                    ✓ {inv}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-800 rounded-xl">
              No formal proof generated yet in current turn. Click "Execute Deep Reasoning Proof Request" above or ask a mathematical proof in FrontDoor Chat.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: LONG-HORIZON GOAL TRACKER */}
      {activeTab === 'long_horizon' && (
        <div className="space-y-6">
          <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold text-cyan-400 flex items-center gap-2">
                <Workflow className="w-4 h-4" /> Long-Horizon Goal & State Trajectory Planner
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                1000s Step Intent Persistence
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono text-slate-400">Target Multi-Step Workflow Objective:</label>
              <textarea
                value={goalObjective}
                onChange={(e) => setGoalObjective(e.target.value)}
                rows={2}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="button"
              onClick={handleTriggerLongHorizon}
              disabled={isExecuting}
              className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-mono text-xs transition-all flex items-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-50"
            >
              {isExecuting ? <Cpu className="w-4 h-4 animate-spin" /> : <ListTodo className="w-4 h-4" />}
              <span>Initialize Long-Horizon Goal</span>
            </button>
          </div>

          {activeGoal ? (
            <div className="p-5 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono text-slate-400">Goal ID: {activeGoal.goalId}</span>
                  <h3 className="text-sm font-bold font-mono text-cyan-300">{activeGoal.title}</h3>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                    STATUS: {activeGoal.status}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>Milestone Progress</span>
                  <span>Step {activeGoal.currentStepIndex + 1} of {activeGoal.milestones.length}</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-500"
                    style={{ width: `${((activeGoal.currentStepIndex + 1) / activeGoal.milestones.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* Milestones list */}
              <div className="space-y-2">
                <span className="text-xs font-mono text-slate-400 font-bold">Execution Milestones & Invariants:</span>
                <div className="space-y-2">
                  {activeGoal.milestones.map((m) => (
                    <div
                      key={m.stepIndex}
                      className={`p-3 rounded-lg border flex items-start justify-between gap-3 ${
                        m.status === 'COMPLETED'
                          ? 'bg-slate-900/80 border-emerald-500/30 text-emerald-300'
                          : m.status === 'IN_PROGRESS'
                          ? 'bg-slate-900 border-cyan-500/50 text-cyan-300 animate-pulse'
                          : 'bg-slate-900/40 border-slate-800 text-slate-500'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold font-mono">Step {m.stepIndex}: {m.title}</span>
                          {m.invariantsChecked && (
                            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/30">
                              Invariants ✓
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 font-mono">{m.description}</p>
                        {m.output && (
                          <p className="text-[11px] font-mono text-slate-300 bg-slate-950 p-2 rounded border border-slate-800">
                            Output: {m.output}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cryptographic Checkpoints */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <span className="text-xs font-mono text-slate-400 font-bold">State Checkpoint Ledger ({activeGoal.checkpoints.length}):</span>
                <div className="space-y-1.5">
                  {activeGoal.checkpoints.map((chk, idx) => (
                    <div key={idx} className="p-2 rounded bg-slate-900 text-[11px] font-mono text-slate-400 border border-slate-800 flex items-center justify-between">
                      <span>{chk.summary}</span>
                      <span className="text-cyan-400 font-bold">{chk.stateHash}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-800 rounded-xl">
              No active long-horizon goal initialized. Enter an objective above to launch a persistent trajectory.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
