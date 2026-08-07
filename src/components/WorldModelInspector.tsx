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
  ShieldAlert,
} from 'lucide-react';

interface EpistemicVector {
  kappaConfidence: number;
  alphaAuthority: number;
  sigmaStability: number;
  upsilonVolatility: number;
  cContradiction: number;
}

interface EntityVector {
  id: string;
  name: string;
  category: 'person' | 'object' | 'location' | 'concept';
  features: number[];
  timescale: 'FAST' | 'MEDIUM' | 'SLOW';
  persistentIdentity: string;
  confidence: number;
  epistemicState?: EpistemicVector;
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

interface TensorStateSummary {
  entityTensor: {
    nodes: EntityVector[];
    count: number;
    byTimescale: { fast: number; medium: number; slow: number };
  };
  relationshipTensor: {
    edges: RelationshipVector[];
    count: number;
  };
  temporalTensor: {
    trajectories: {
      entityId: string;
      entityName: string;
      pastState: string;
      currentState: string;
      predictedFutureState: string;
      velocityVector: number[];
      horizonTimestamp: number;
      decayRate: number;
    }[];
    count: number;
  };
  uncertaintyTensor: {
    metrics: {
      targetId: string;
      targetType: string;
      kappaConfidence: number;
      evidenceStrength: number;
      entropy: number;
      historicalErrorDelta: number[];
      volatility: number;
      contradiction: number;
    }[];
    count: number;
  };
  modelRevision: {
    recentRevisions: {
      revisionId: string;
      reasoningPassId: string;
      passType: string;
      priorPrediction: string;
      observedOutput: string;
      predictionErrorDelta: number;
      tensorChanges: {
        entitiesModified: number;
        relationshipsModified: number;
        trajectoriesUpdated: number;
        uncertaintyAdjusted: number;
      };
      revisedTimescales: string[];
      activeInquiryTriggered?: string;
      timestamp: number;
    }[];
    totalRevisionsPerformed: number;
    averagePredictionError: number;
    calibrationScore: number;
    activeInquiries: string[];
  };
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
  tensorState?: TensorStateSummary;
}

export const WorldModelInspector: React.FC = () => {
  const [data, setData] = useState<WorldModelSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedTimescale, setSelectedTimescale] = useState<'ALL' | 'FAST' | 'MEDIUM' | 'SLOW'>('ALL');
  const [activeTab, setActiveTab] = useState<'TEMPORAL_EVIDENCE' | 'TENSORS' | 'MODEL_REVISION' | 'TIMESCALES' | 'ACTIVE_LEARNING' | 'PREDICTION_CYCLE'>('TEMPORAL_EVIDENCE');

  // Temporal Evidence state
  const [temporalSummary, setTemporalSummary] = useState<any>(null);
  const [obs1, setObs1] = useState<string>('Detected arm movement near desk edge.');
  const [obs2, setObs2] = useState<string>('Hand moves below visual field.');
  const [obs3, setObs3] = useState<string>('Object appears in hand.');
  const [simulatingPostdiction, setSimulatingPostdiction] = useState<boolean>(false);
  const [postdictionResult, setPostdictionResult] = useState<any>(null);

  // Interactive Model Revision Trigger state
  const [testPrompt, setTestPrompt] = useState<string>('Verify prediction error and execute explicit model revision pass.');
  const [testOutput, setTestOutput] = useState<string>('Observed AI reasoning pass output with updated epistemic invariants.');
  const [revising, setRevising] = useState<boolean>(false);
  const [lastRevisionReceipt, setLastRevisionReceipt] = useState<any>(null);

  const fetchWorldModel = async () => {
    try {
      setLoading(true);
      const [wmRes, tempRes] = await Promise.all([
        fetch('/api/versa/world-model'),
        fetch('/api/versa/temporal-evidence'),
      ]);
      if (wmRes.ok) {
        const json = await wmRes.json();
        setData(json);
      }
      if (tempRes.ok) {
        const tempJson = await tempRes.json();
        setTemporalSummary(tempJson);
      }
    } catch (err) {
      console.error('Failed to fetch world model or temporal evidence:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatePostdictionSequence = async () => {
    try {
      setSimulatingPostdiction(true);
      const winId = `win-sim-${Date.now()}`;

      // Ingest 3 sequential observations
      const res1 = await fetch('/api/versa/temporal-evidence/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modality: 'camera',
          source: 'sim_optical_cam',
          preliminary_interpretation: obs1,
          window_id: winId,
        }),
      });
      const data1 = await res1.json();

      const res2 = await fetch('/api/versa/temporal-evidence/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modality: 'camera',
          source: 'sim_optical_cam',
          preliminary_interpretation: obs2,
          window_id: winId,
          predecessor_ids: data1.observation ? [data1.observation.observation_id] : [],
        }),
      });
      const data2 = await res2.json();

      await fetch('/api/versa/temporal-evidence/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modality: 'camera',
          source: 'sim_optical_cam',
          preliminary_interpretation: obs3,
          window_id: winId,
          predecessor_ids: data2.observation ? [data2.observation.observation_id] : [],
        }),
      });

      // Trigger postdiction evaluation
      const postRes = await fetch('/api/versa/temporal-evidence/postdiction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ window_id: winId }),
      });

      if (postRes.ok) {
        const postData = await postRes.json();
        setPostdictionResult(postData.result);
        await fetchWorldModel();
      }
    } catch (err) {
      console.error('Failed to simulate postdiction sequence:', err);
    } finally {
      setSimulatingPostdiction(false);
    }
  };

  const handleTriggerRevisionPass = async () => {
    if (!testPrompt.trim()) return;
    try {
      setRevising(true);
      const res = await fetch('/api/versa/world-model/revision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputPrompt: testPrompt,
          outputText: testOutput,
          passType: 'INTERACTIVE_UI_REVISION_PASS',
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setLastRevisionReceipt(json.receipt);
        await fetchWorldModel();
      }
    } catch (err) {
      console.error('Failed to execute model revision pass:', err);
    } finally {
      setRevising(false);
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
      <div className="flex border-b border-slate-800 gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('TEMPORAL_EVIDENCE')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'TEMPORAL_EVIDENCE'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Clock className="w-4 h-4 text-cyan-400" />
          Temporal Evidence & Postdiction
        </button>

        <button
          onClick={() => setActiveTab('TENSORS')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'TENSORS'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          World Model Tensors (4 Structural Tensors)
        </button>

        <button
          onClick={() => setActiveTab('MODEL_REVISION')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'MODEL_REVISION'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-lg'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          Model Revision Engine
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

      {/* TAB 0: TEMPORAL EVIDENCE & POSTDICTION */}
      {activeTab === 'TEMPORAL_EVIDENCE' && (
        <div className="space-y-6">
          {/* Axiom 5 Header Banner */}
          <div className="p-6 bg-slate-900/90 rounded-2xl border border-cyan-500/40 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-6 h-6 text-cyan-400" />
                <h3 className="text-lg font-bold text-white">Temporal Evidence Integration & Postdiction Substrate</h3>
              </div>
              <span className="px-3 py-1 bg-cyan-500/20 text-cyan-300 text-xs font-mono font-bold rounded-lg border border-cyan-500/40 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-cyan-400" />
                AXIOM 5: Provisional Interpretation ≠ Committed Belief
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Sensory observations enter in a <span className="text-cyan-300 font-mono font-bold">PROVISIONAL</span> state. Subsequent multimodal evidence in an open temporal window triggers postdiction-inspired interpretation maturation—<span className="text-amber-300 font-bold">without ever overwriting or altering original raw observations</span>.
            </p>

            {/* Metric counters */}
            {temporalSummary && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 font-mono text-xs">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase">Total Observations</div>
                  <div className="text-lg font-bold text-white">{temporalSummary.counts?.totalObservations || 0}</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase">Provisional Observations</div>
                  <div className="text-lg font-bold text-cyan-400">{temporalSummary.counts?.provisionalObservations || 0}</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase">Revised Interpretations</div>
                  <div className="text-lg font-bold text-amber-400">{temporalSummary.counts?.revisedObservations || 0}</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase">Committed Windows</div>
                  <div className="text-lg font-bold text-emerald-400">{temporalSummary.counts?.committedWindows || 0}</div>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Postdiction Simulation Engine */}
          <div className="p-6 bg-slate-900/90 rounded-2xl border border-indigo-500/30 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Interactive Postdiction Sequence Simulator</h3>
              </div>
              <span className="text-xs font-mono text-indigo-300">Observation Sequence (t1 → t2 → t3)</span>
            </div>
            <p className="text-xs text-slate-400">
              Test how later evidence in a temporal sequence ($t_2, t_3$) postdictively refines the interpretation of an earlier sensory observation ($t_1$), while preserving $t_1$'s original sensory description in immutable lineage logs.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
              <div>
                <label className="block text-[11px] font-bold text-cyan-400 uppercase mb-1">t1: Observation A (Provisional)</label>
                <input
                  type="text"
                  value={obs1}
                  onChange={(e) => setObs1(e.target.value)}
                  className="w-full bg-slate-950 text-slate-100 p-2.5 rounded-xl border border-slate-800 focus:border-cyan-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-indigo-400 uppercase mb-1">t2: Observation B (Predecessor)</label>
                <input
                  type="text"
                  value={obs2}
                  onChange={(e) => setObs2(e.target.value)}
                  className="w-full bg-slate-950 text-slate-100 p-2.5 rounded-xl border border-slate-800 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-amber-400 uppercase mb-1">t3: Observation C (Evidence)</label>
                <input
                  type="text"
                  value={obs3}
                  onChange={(e) => setObs3(e.target.value)}
                  className="w-full bg-slate-950 text-slate-100 p-2.5 rounded-xl border border-slate-800 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleSimulatePostdictionSequence}
                disabled={simulatingPostdiction}
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${simulatingPostdiction ? 'animate-spin' : ''}`} />
                {simulatingPostdiction ? 'Integrating Temporal Evidence...' : 'Execute Postdiction Integration'}
              </button>
            </div>

            {/* Postdiction Execution Receipt */}
            {postdictionResult && (
              <div className="p-4 bg-slate-950 rounded-xl border border-emerald-500/40 text-xs font-mono space-y-3 mt-4">
                <div className="flex items-center justify-between text-emerald-400 font-bold">
                  <span>Postdiction Execution Receipt [{postdictionResult.window_id}]</span>
                  <span className="text-cyan-300">Classification: {postdictionResult.classification}</span>
                </div>
                <div className="text-slate-300">{postdictionResult.status}</div>

                {postdictionResult.lineages && postdictionResult.lineages.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="text-amber-400 font-bold uppercase text-[10px]">Postdictive Revision Lineage Audit:</div>
                    {postdictionResult.lineages.map((lin: any, idx: number) => (
                      <div key={idx} className="p-3 bg-slate-900/90 rounded-lg border border-slate-800 space-y-1">
                        <div className="flex justify-between text-slate-400 text-[10px]">
                          <span>Obs ID: {lin.observation_id}</span>
                          <span className="text-cyan-400 font-bold">Merkle DAG: {lin.merkle_hash?.slice(0, 12)}...</span>
                        </div>
                        <div className="text-red-300/80 line-through">Original Sensory Record (Immutable): "{lin.original_observation}"</div>
                        <div className="text-emerald-300 font-bold">Revised Interpretation: "{lin.revised_interpretation}"</div>
                        <div className="text-slate-400 text-[11px]">Reason: {lin.reason_for_revision}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Active Temporal Windows */}
          <div className="p-6 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              Active Temporal Evidence Windows ({temporalSummary?.windows?.length || 0})
            </h3>

            {temporalSummary?.windows && temporalSummary.windows.length > 0 ? (
              <div className="space-y-3">
                {temporalSummary.windows.map((win: any) => (
                  <div key={win.window_id} className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-cyan-400 font-bold">{win.window_id}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        win.state === 'COMMITTED' ? 'bg-emerald-500/20 text-emerald-300' :
                        win.state === 'REVISED' ? 'bg-amber-500/20 text-amber-300' :
                        win.state === 'INTEGRATING' ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {win.state}
                      </span>
                    </div>
                    <div className="text-slate-300">{win.synthesis_interpretation}</div>
                    <div className="text-[10px] text-slate-500">
                      Observations bound: {win.observation_ids?.length || 0} • Timeout: {win.timeout_ms}ms
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 bg-slate-950 text-center text-slate-400 text-xs rounded-xl">
                No active temporal windows. Ingest observations or run the simulator above.
              </div>
            )}
          </div>
        </div>
      )}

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
                        <span>Confidence ($\kappa$): {(ent.confidence * 100).toFixed(0)}%</span>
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

                    {/* Epistemic State Metrics */}
                    {ent.epistemicState && (
                      <div className="pt-2 border-t border-slate-800/80 grid grid-cols-4 gap-1 text-[10px] font-mono text-center">
                        <div className="bg-slate-950 p-1 rounded border border-slate-800">
                          <span className="text-slate-500 block">$\alpha$ Auth</span>
                          <span className="text-cyan-400 font-bold">{(ent.epistemicState.alphaAuthority * 100).toFixed(0)}%</span>
                        </div>
                        <div className="bg-slate-950 p-1 rounded border border-slate-800">
                          <span className="text-slate-500 block">$\sigma$ Stab</span>
                          <span className="text-teal-400 font-bold">{(ent.epistemicState.sigmaStability * 100).toFixed(0)}%</span>
                        </div>
                        <div className="bg-slate-950 p-1 rounded border border-slate-800">
                          <span className="text-slate-500 block">$\upsilon$ Vol</span>
                          <span className="text-amber-400 font-bold">{(ent.epistemicState.upsilonVolatility * 100).toFixed(0)}%</span>
                        </div>
                        <div className="bg-slate-950 p-1 rounded border border-slate-800">
                          <span className="text-slate-500 block">c Con</span>
                          <span className="text-rose-400 font-bold">{ent.epistemicState.cContradiction}</span>
                        </div>
                      </div>
                    )}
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

              {/* Uncertainty Tensor Metrics Box */}
              {data?.tensorState?.uncertaintyTensor && (
                <div className="p-4 bg-slate-900/90 rounded-xl border border-slate-800 space-y-3 mt-6">
                  <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-amber-400" />
                    Uncertainty Tensor (T_Uncertainty)
                  </h4>
                  <div className="space-y-2 text-xs font-mono">
                    {data.tensorState.uncertaintyTensor.metrics.slice(0, 4).map((m, idx) => (
                      <div key={idx} className="p-2 bg-slate-950 rounded border border-slate-800/80 flex items-center justify-between">
                        <span className="text-slate-300 truncate max-w-[120px]">{m.targetId}</span>
                        <div className="flex gap-2 text-[10px]">
                          <span className="text-cyan-400">$\kappa$: {(m.kappaConfidence * 100).toFixed(0)}%</span>
                          <span className="text-amber-400">$\upsilon$: {(m.volatility * 100).toFixed(0)}%</span>
                          <span className="text-purple-400">Entropy: {m.entropy}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: MODEL REVISION */}
      {activeTab === 'MODEL_REVISION' && (
        <div className="space-y-6">
          {/* Interactive Model Revision Pass Trigger */}
          <div className="p-6 bg-slate-900/90 rounded-2xl border border-amber-500/30 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-amber-400" />
                <h3 className="text-lg font-bold text-white">Interactive Model Revision Trigger</h3>
              </div>
              <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 text-xs font-mono font-bold rounded-lg border border-amber-500/30">
                Prediction Error Revision Engine
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Each AI reasoning pass compares prior model predictions against observed outputs, computes prediction error ($\delta$), and performs dynamic tensor updates across Entity, Relationship, Temporal, and Uncertainty tensors.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Pass Input / Prompt:</label>
                <textarea
                  value={testPrompt}
                  onChange={(e) => setTestPrompt(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 text-slate-100 p-3 text-xs font-mono rounded-xl border border-slate-800 focus:border-amber-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 uppercase mb-1">Pass Observed Output / Result:</label>
                <textarea
                  value={testOutput}
                  onChange={(e) => setTestOutput(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 text-slate-100 p-3 text-xs font-mono rounded-xl border border-slate-800 focus:border-amber-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleTriggerRevisionPass}
                disabled={revising}
                className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-600 hover:to-indigo-700 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${revising ? 'animate-spin' : ''}`} />
                {revising ? 'Computing Prediction Error...' : 'Execute Model Revision Pass'}
              </button>
            </div>

            {lastRevisionReceipt && (
              <div className="p-4 bg-slate-950 rounded-xl border border-indigo-500/40 text-xs font-mono space-y-2 mt-4">
                <div className="flex items-center justify-between text-indigo-300 font-bold">
                  <span>Model Revision Receipt #{lastRevisionReceipt.revisionId}</span>
                  <span className="text-amber-400">Surprise Error Delta ($\delta$): {(lastRevisionReceipt.predictionErrorDelta * 100).toFixed(1)}%</span>
                </div>
                <div className="text-slate-400">Prior Prediction: <span className="text-slate-200">{lastRevisionReceipt.priorPrediction}</span></div>
                <div className="text-slate-400">Revised Timescales: <span className="text-cyan-400">[{lastRevisionReceipt.revisedTimescales.join(', ')}]</span></div>
                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-center text-[11px]">
                  <div className="bg-slate-900 p-2 rounded">Entities: {lastRevisionReceipt.tensorChanges.entitiesModified}</div>
                  <div className="bg-slate-900 p-2 rounded">Relations: {lastRevisionReceipt.tensorChanges.relationshipsModified}</div>
                  <div className="bg-slate-900 p-2 rounded">Trajectories: {lastRevisionReceipt.tensorChanges.trajectoriesUpdated}</div>
                  <div className="bg-slate-900 p-2 rounded">Uncertainty: {lastRevisionReceipt.tensorChanges.uncertaintyAdjusted}</div>
                </div>
              </div>
            )}
          </div>

          {/* Model Revision Log History */}
          <div className="p-6 bg-slate-900/90 rounded-2xl border border-slate-800 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-400" />
              Recent Model Revision Receipts History
            </h3>

            {data?.tensorState?.modelRevision?.recentRevisions && data.tensorState.modelRevision.recentRevisions.length > 0 ? (
              <div className="space-y-3">
                {data.tensorState.modelRevision.recentRevisions.map((rev) => (
                  <div key={rev.revisionId} className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-indigo-400 font-bold">{rev.passType} [{rev.revisionId}]</span>
                      <span className="text-amber-400 font-bold">Error Delta: {(rev.predictionErrorDelta * 100).toFixed(1)}%</span>
                    </div>
                    <div className="text-slate-300">Prior: {rev.priorPrediction}</div>
                    <div className="text-slate-400 truncate">Observed: {rev.observedOutput}</div>
                    <div className="text-[10px] text-slate-500">{new Date(rev.timestamp).toLocaleTimeString()}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 bg-slate-950 text-center text-slate-400 text-xs rounded-xl">
                No previous model revision passes recorded yet. Submit a query or trigger a test pass above.
              </div>
            )}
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
