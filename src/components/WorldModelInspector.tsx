import React, { useState, useEffect } from 'react';
import {
  Globe,
  Zap,
  Activity,
  Layers,
  Clock,
  HelpCircle,
  TrendingUp,
  Cpu,
  RefreshCw,
  GitCommit,
  CheckCircle2,
  AlertTriangle,
  BrainCircuit,
  Eye,
  Sliders,
  Sparkles,
} from 'lucide-react';

interface EntityVector {
  id: string;
  name: string;
  category: 'person' | 'object' | 'location' | 'concept';
  features: number[];
  timescale: 'FAST' | 'MEDIUM' | 'SLOW';
  persistentIdentity: string;
  confidence: number;
  lastUpdated: number;
}

interface RelationshipVector {
  id: string;
  sourceEntityId: string;
  targetEntityId: string;
  relationType: 'causes' | 'influences' | 'owns' | 'near' | 'affects' | 'depends_on';
  weight: number;
  causalProbability: number;
  timescale: 'FAST' | 'MEDIUM' | 'SLOW';
}

interface TemporalTrajectory {
  entityId: string;
  pastState: string;
  currentState: string;
  predictedFutureState: string;
  predictedTimestamp: number;
  confidence: number;
}

interface WorldModelSummary {
  entities: EntityVector[];
  relationships: RelationshipVector[];
  trajectories: TemporalTrajectory[];
  timescaleBreakdown: {
    fast: number;
    medium: number;
    slow: number;
  };
  recentPredictionError: number;
  calibrationScore: number;
  activeInquiries: string[];
  totalPredictionsEvaluated: number;
}

export const WorldModelInspector: React.FC = () => {
  const [data, setData] = useState<WorldModelSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedTimescale, setSelectedTimescale] = useState<'ALL' | 'FAST' | 'MEDIUM' | 'SLOW'>('ALL');
  const [activeTab, setActiveTab] = useState<'TENSORS' | 'TIMESCALES' | 'ACTIVE_LEARNING' | 'PREDICTION_CYCLE'>('TENSORS');

  const fetchWorldModel = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/versa/world-model');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch world model:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorldModel();
    const interval = setInterval(fetchWorldModel, 4000);
    return () => clearInterval(interval);
  }, []);

  const filteredEntities = data?.entities.filter((e) => {
    if (selectedTimescale === 'ALL') return true;
    return e.timescale === selectedTimescale;
  });

  return (
    <div id="world-model-inspector" className="p-6 max-w-7xl mx-auto space-y-6 text-slate-100">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-slate-900/90 rounded-2xl border border-indigo-500/30 backdrop-blur-md shadow-2xl">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-xl border border-indigo-500/40 text-indigo-400">
            <Globe className="w-8 h-8 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-white">World Model Prediction Engine</h1>
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Prediction vs Reality Machine
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-1">
              Multi-timescale reality tensors (FAST, MEDIUM, SLOW), prediction error dynamics, causal relationships & active learning inquiries.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchWorldModel}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium rounded-xl border border-slate-700 transition-all shadow-md"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-indigo-400' : ''}`} />
            Refresh Tensors
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 flex items-center gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{data?.entities.length || 0}</div>
            <div className="text-xs text-slate-400">Persistent Entities</div>
          </div>
        </div>

        <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 flex items-center gap-4">
          <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-lg">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{data?.relationships.length || 0}</div>
            <div className="text-xs text-slate-400">Causal Relationships</div>
          </div>
        </div>

        <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 flex items-center gap-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-amber-300">
              {data ? `${(data.recentPredictionError * 100).toFixed(1)}%` : '0%'}
            </div>
            <div className="text-xs text-slate-400">Prediction Surprise Error ($\delta$)</div>
          </div>
        </div>

        <div className="p-4 bg-slate-900/80 rounded-xl border border-slate-800 flex items-center gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-emerald-300">{data?.calibrationScore || 100}%</div>
            <div className="text-xs text-slate-400">Calibration Accuracy</div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 gap-2">
        <button
          onClick={() => setActiveTab('TENSORS')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'TENSORS'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          Entity & Relation Tensors
        </button>

        <button
          onClick={() => setActiveTab('TIMESCALES')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'TIMESCALES'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock className="w-4 h-4" />
          Timescale Hierarchy (Fast / Med / Slow)
        </button>

        <button
          onClick={() => setActiveTab('PREDICTION_CYCLE')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'PREDICTION_CYCLE'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Zap className="w-4 h-4" />
          Prediction Cycle Diagram
        </button>

        <button
          onClick={() => setActiveTab('ACTIVE_LEARNING')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'ACTIVE_LEARNING'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <HelpCircle className="w-4 h-4" />
          Active Learning Inquiries ({data?.activeInquiries.length || 0})
        </button>
      </div>

      {/* TAB 1: TENSORS */}
      {activeTab === 'TENSORS' && (
        <div className="space-y-6">
          {/* Timescale filter buttons */}
          <div className="flex items-center gap-2 bg-slate-900/60 p-1.5 rounded-xl border border-slate-800 w-fit">
            <span className="text-xs text-slate-400 px-3 font-medium">Filter Timescale:</span>
            {(['ALL', 'FAST', 'MEDIUM', 'SLOW'] as const).map((ts) => (
              <button
                key={ts}
                onClick={() => setSelectedTimescale(ts)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedTimescale === ts
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {ts}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Entity Tensor Column */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <Layers className="w-5 h-5 text-indigo-400" />
                Entity Tensor Representations
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredEntities?.map((ent) => (
                  <div
                    key={ent.id}
                    className="p-4 bg-slate-900/90 rounded-xl border border-slate-800 hover:border-indigo-500/40 transition-all space-y-3 shadow-md"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-sm font-bold text-white flex items-center gap-2">
                          {ent.name}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5 font-mono">{ent.persistentIdentity}</div>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md border ${
                          ent.timescale === 'FAST'
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : ent.timescale === 'MEDIUM'
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        {ent.timescale}
                      </span>
                    </div>

                    {/* Vector feature values visualization */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                        <span>Tensor Features:</span>
                        <span>Confidence: {(ent.confidence * 100).toFixed(0)}%</span>
                      </div>
                      <div className="flex gap-1">
                        {ent.features.map((val, idx) => (
                          <div key={idx} className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div
                              className="bg-indigo-500 h-full rounded-full transition-all"
                              style={{ width: `${Math.round(val * 100)}%` }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Relationship Tensor Column */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-cyan-400" />
                Causal Relationship Adjacency
              </h3>

              <div className="space-y-3">
                {data?.relationships.map((rel) => {
                  const source = data.entities.find((e) => e.id === rel.sourceEntityId);
                  const target = data.entities.find((e) => e.id === rel.targetEntityId);
                  return (
                    <div key={rel.id} className="p-3 bg-slate-900/90 rounded-xl border border-slate-800 text-xs space-y-2">
                      <div className="flex items-center justify-between text-slate-300 font-medium">
                        <span className="truncate max-w-[110px]">{source?.name || rel.sourceEntityId}</span>
                        <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-300 rounded font-mono text-[10px] font-bold">
                          --[{rel.relationType}]--&gt;
                        </span>
                        <span className="truncate max-w-[110px]">{target?.name || rel.targetEntityId}</span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                        <span>Weight: {(rel.weight * 100).toFixed(0)}%</span>
                        <span>Causal Prob: {(rel.causalProbability * 100).toFixed(0)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TIMESCALES */}
      {activeTab === 'TIMESCALES' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* FAST Timescale Box */}
            <div className="p-5 bg-slate-900/90 rounded-xl border border-amber-500/30 space-y-3">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-base">
                <Zap className="w-5 h-5" />
                FAST Timescale
              </div>
              <p className="text-xs text-slate-300">
                Sensory & frame-by-frame visual observations. Updates every second. Rapid decay half-life (~15s) for instant reality adaptation.
              </p>
              <div className="p-3 bg-slate-950/80 rounded-lg text-xs space-y-2 border border-amber-500/20 font-mono">
                <div className="text-slate-400">Active Tensors: <span className="text-amber-300 font-bold">{data?.timescaleBreakdown.fast || 0}</span></div>
                <div className="text-slate-400">Update Rate: <span className="text-white">Continuous / Per Frame</span></div>
                <div className="text-slate-400">Revision Gate: <span className="text-amber-400">Instant on any $\delta &gt; 0.05$</span></div>
              </div>
            </div>

            {/* MEDIUM Timescale Box */}
            <div className="p-5 bg-slate-900/90 rounded-xl border border-cyan-500/30 space-y-3">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-base">
                <Clock className="w-5 h-5" />
                MEDIUM Timescale
              </div>
              <p className="text-xs text-slate-300">
                User preferences, workspace context, active subgoals. Updates per conversation session. Decay half-life (~24h).
              </p>
              <div className="p-3 bg-slate-950/80 rounded-lg text-xs space-y-2 border border-cyan-500/20 font-mono">
                <div className="text-slate-400">Active Tensors: <span className="text-cyan-300 font-bold">{data?.timescaleBreakdown.medium || 0}</span></div>
                <div className="text-slate-400">Update Rate: <span className="text-white">Per Task / Session</span></div>
                <div className="text-slate-400">Revision Gate: <span className="text-cyan-400">Requires $\delta &gt; 0.35$ or explicit preference</span></div>
              </div>
            </div>

            {/* SLOW Timescale Box */}
            <div className="p-5 bg-slate-900/90 rounded-xl border border-emerald-500/30 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-base">
                <Sliders className="w-5 h-5" />
                SLOW Timescale
              </div>
              <p className="text-xs text-slate-300">
                Core identity ("Will is primary user"), KMS signing roots, governance rules. High decay half-life (~30d). High evidence threshold.
              </p>
              <div className="p-3 bg-slate-950/80 rounded-lg text-xs space-y-2 border border-emerald-500/20 font-mono">
                <div className="text-slate-400">Active Tensors: <span className="text-emerald-300 font-bold">{data?.timescaleBreakdown.slow || 0}</span></div>
                <div className="text-slate-400">Update Rate: <span className="text-white">Permanent / Quorum Gated</span></div>
                <div className="text-slate-400">Revision Gate: <span className="text-emerald-400">High Evidence ($\delta &gt; 0.75$) + Sentinel Approval</span></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PREDICTION CYCLE DIAGRAM */}
      {activeTab === 'PREDICTION_CYCLE' && (
        <div className="p-6 bg-slate-900/90 rounded-xl border border-slate-800 space-y-6">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-indigo-400" />
            Prediction vs Reality Architecture Pipeline
          </h3>

          <div className="p-4 bg-slate-950 rounded-xl font-mono text-xs text-indigo-300 leading-relaxed overflow-x-auto border border-indigo-500/30 shadow-inner">
            <pre className="whitespace-pre">
{`REALITY OBSERVATION
        ↓
  Perception Layer (Text, Vision, Audio, Sensors)
        ↓
┌──────────────────────────────────────────────────────────┐
│              WORLD MODEL REALITY TENSORS                │
├──────────────────────────┬───────────────────────────────┤
│ Entity Tensor            │ Relationship Tensor           │
│ "what exists"            │ "causes / affects / owns"     │
├──────────────────────────┼───────────────────────────────┤
│ Temporal Tensor          │ Uncertainty Tensor            │
│ "past → present → future"│ "confidence / ambiguity"      │
└──────────────────────────┴───────────────────────────────┘
        ↓
  Prediction Engine (Generates Prior Expectation)
        ↓
  Compare Prediction vs Reality Observation
        ↓
  Calculate Prediction Error Delta (Surprise Metric δ)
        ↓
  Model Revision Dynamics Gated by Timescale Hierarchy
  [FAST (15s) ──> MEDIUM (24h) ──> SLOW (30d)]`}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 4: ACTIVE LEARNING */}
      {activeTab === 'ACTIVE_LEARNING' && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-purple-400" />
            Active Learning Inquiries Engine
          </h3>
          <p className="text-sm text-slate-400">
            When uncertainty exceeds thresholds ($\delta &gt; 0.50$), Versa autonomously generates inquiry prompts to maximize uncertainty reduction.
          </p>

          <div className="space-y-3">
            {data?.activeInquiries && data.activeInquiries.length > 0 ? (
              data.activeInquiries.map((inq, idx) => (
                <div key={idx} className="p-4 bg-slate-900/90 rounded-xl border border-purple-500/30 text-sm text-purple-200 flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-white">Inquiry #{idx + 1}</div>
                    <div className="mt-1 font-mono text-xs">{inq}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 bg-slate-900/60 rounded-xl border border-slate-800 text-center text-slate-400 text-sm">
                Zero active learning inquiries pending. World model uncertainty is within normal bounds.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
