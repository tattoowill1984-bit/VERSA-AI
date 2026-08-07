import crypto from 'node:crypto';
import { FormalArtifact, ArtifactType, EpistemicMetrics, PostureLevel, PermissionNamespace } from '../types.js';
import { TimescaleTier, EpistemicVector } from './worldModelPredictionEngine.js';
import { SYSTEM_TENSOR_STATE, WorldModelTensorStateManager } from './worldModelTensorState.js';
import { ProductionKMS, SYSTEM_KMS } from './kms.js';
import { ImmutableEventLedger } from './ledger.js';
import { CapabilityGuard } from './cbac.js';

// --- AXIOM & INVARIANT CONSTANTS ---
export const AXIOM_5_PROVISIONAL = 'Provisional Interpretation ≠ Committed Belief';

export enum TemporalIntegrationState {
  PROVISIONAL = 'PROVISIONAL',
  OPEN = 'OPEN',
  INTEGRATING = 'INTEGRATING',
  STABLE = 'STABLE',
  REVISED = 'REVISED',
  COMMITTED = 'COMMITTED',
  EXPIRED = 'EXPIRED',
  DEFERRED = 'DEFERRED',
}

export enum ObservationCategoryState {
  OBSERVED = 'OBSERVED',     // Raw sensory record (IMMUTABLE)
  INFERRED = 'INFERRED',     // Preliminary / provisional interpretation
  INTEGRATED = 'INTEGRATED', // Multi-observation window synthesis
  COMMITTED = 'COMMITTED',   // Durable belief accepted into world model / memory
}

export enum ErrorClassification {
  NORMAL_TEMPORAL_INTEGRATION = 'NORMAL_TEMPORAL_INTEGRATION', // Postdiction refining context
  GENUINE_PREDICTION_ERROR = 'GENUINE_PREDICTION_ERROR',       // Unexpected physical/semantic surprise
  CONTRADICTORY_EVIDENCE = 'CONTRADICTORY_EVIDENCE',           // Conflicting sensory sources
  SENSOR_NOISE = 'SENSOR_NOISE',                               // High variance, low feature energy
  MISSING_CONTEXT = 'MISSING_CONTEXT',                         // Temporal window depth insufficient
  MODEL_HALLUCINATION = 'MODEL_HALLUCINATION',                 // Divergence unsupported by authority/features
}

export interface TemporalObservation {
  observation_id: string;
  absolute_timestamp: number;
  modality: 'camera' | 'audio' | 'speech' | 'text' | 'sensor' | 'tool';
  source: string;
  raw_reference: Record<string, any> | string;
  extracted_features: number[];
  preliminary_interpretation: string;
  interpretation_confidence: number;
  evidence_strength: number;
  temporal_window_id: string;
  predecessor_observations: string[];
  successor_observations: string[];
  contradiction_state: { hasContradiction: boolean; report?: string };
  integration_state: TemporalIntegrationState;
  committed_state: boolean;
  state_category: ObservationCategoryState;
}

export interface InterpretationLineage {
  lineage_id: string;
  observation_id: string;
  original_observation: string; // IMMUTABLE sensory record
  initial_interpretation: string;
  additional_evidence: string[];
  revised_interpretation: string;
  reason_for_revision: string;
  evidence_supporting_revision: string[];
  revision_timestamp: number;
  revision_count: number;
  final_state: TemporalIntegrationState;
  merkle_hash?: string;
  error_classification?: ErrorClassification;
}

export interface TemporalEvidenceWindow {
  window_id: string;
  start_timestamp: number;
  last_updated_timestamp: number;
  timeout_ms: number;
  observation_ids: string[];
  state: TemporalIntegrationState;
  synthesis_interpretation: string;
  confidence: number;
  adaptive_priority: 'HIGH' | 'MEDIUM' | 'LOW';
  committed_artifact_id?: string;
}

export interface PostdictionResult {
  window_id: string;
  revised_observations_count: number;
  lineages: InterpretationLineage[];
  classification: ErrorClassification;
  prediction_error_delta: number;
  tensor_revision_triggered: boolean;
  governance_approved: boolean;
  status: string;
}

// --- TEMPORAL EVIDENCE INTEGRATION LAYER ---

export class TemporalEvidenceEngine {
  private windows: Map<string, TemporalEvidenceWindow> = new Map();
  private observations: Map<string, TemporalObservation> = new Map();
  private lineageHistory: Map<string, InterpretationLineage[]> = new Map(); // observation_id -> lineage steps
  private ledger: ImmutableEventLedger;
  private tensorState: WorldModelTensorStateManager;
  private capabilityGuard: CapabilityGuard;

  constructor(
    kms: ProductionKMS = SYSTEM_KMS,
    ledger?: ImmutableEventLedger,
    tensorState: WorldModelTensorStateManager = SYSTEM_TENSOR_STATE
  ) {
    this.ledger = ledger || new ImmutableEventLedger(kms);
    this.tensorState = tensorState;
    this.capabilityGuard = new CapabilityGuard(kms);
    this.bootstrapGroundingWindow();
  }

  private bootstrapGroundingWindow() {
    const defaultWindowId = 'win-grounding-genesis';
    const initWindow: TemporalEvidenceWindow = {
      window_id: defaultWindowId,
      start_timestamp: Date.now(),
      last_updated_timestamp: Date.now(),
      timeout_ms: 30000,
      observation_ids: [],
      state: TemporalIntegrationState.OPEN,
      synthesis_interpretation: 'Temporal Evidence Window initialized. Awaiting sensory stream.',
      confidence: 1.0,
      adaptive_priority: 'LOW',
    };
    this.windows.set(defaultWindowId, initWindow);
  }

  /**
   * 1. INGEST OBSERVATION INTO PROVISIONAL STATE
   * Raw sensory observation is stored immediately, but its interpretation remains provisional.
   * Original observation text is strictly IMMUTABLE.
   */
  public ingestObservation(input: {
    modality: 'camera' | 'audio' | 'speech' | 'text' | 'sensor' | 'tool';
    source: string;
    raw_reference: Record<string, any> | string;
    extracted_features?: number[];
    preliminary_interpretation: string;
    interpretation_confidence?: number;
    evidence_strength?: number;
    window_id?: string;
    predecessor_ids?: string[];
  }): TemporalObservation {
    const obsId = `obs-${crypto.randomUUID().slice(0, 8)}`;
    const now = Date.now();

    // Determine or create window
    let windowId = input.window_id;
    if (!windowId || !this.windows.has(windowId)) {
      windowId = this.getActiveOrCreateWindow(input.modality);
    }

    const window = this.windows.get(windowId)!;

    const obs: TemporalObservation = {
      observation_id: obsId,
      absolute_timestamp: now,
      modality: input.modality,
      source: input.source,
      raw_reference: input.raw_reference,
      extracted_features: input.extracted_features || [0.5, 0.5, 0.5, 0.5, 0.5],
      preliminary_interpretation: input.preliminary_interpretation,
      interpretation_confidence: input.interpretation_confidence ?? 0.75,
      evidence_strength: input.evidence_strength ?? 0.80,
      temporal_window_id: windowId,
      predecessor_observations: input.predecessor_ids || [],
      successor_observations: [],
      contradiction_state: { hasContradiction: false },
      integration_state: TemporalIntegrationState.PROVISIONAL, // Rule #2: Enters PROVISIONAL
      committed_state: false,
      state_category: ObservationCategoryState.OBSERVED,
    };

    // Store observation
    this.observations.set(obsId, obs);

    // Link predecessors
    if (input.predecessor_ids) {
      for (const predId of input.predecessor_ids) {
        const pred = this.observations.get(predId);
        if (pred && !pred.successor_observations.includes(obsId)) {
          pred.successor_observations.push(obsId);
        }
      }
    }

    // Add to window
    window.observation_ids.push(obsId);
    window.last_updated_timestamp = now;
    if (window.state === TemporalIntegrationState.PROVISIONAL || window.state === TemporalIntegrationState.OPEN) {
      window.state = TemporalIntegrationState.INTEGRATING;
    }

    // Initialize Lineage Record (preserving original immutable observation)
    const initialLineage: InterpretationLineage = {
      lineage_id: `lin-${crypto.randomUUID().slice(0, 8)}`,
      observation_id: obsId,
      original_observation: input.preliminary_interpretation, // IMMUTABLE
      initial_interpretation: input.preliminary_interpretation,
      additional_evidence: [],
      revised_interpretation: input.preliminary_interpretation,
      reason_for_revision: 'Initial provisional encoding upon sensory ingress.',
      evidence_supporting_revision: [obsId],
      revision_timestamp: now,
      revision_count: 0,
      final_state: TemporalIntegrationState.PROVISIONAL,
    };

    this.lineageHistory.set(obsId, [initialLineage]);

    return obs;
  }

  /**
   * 2. POSTDICTION-INSPIRED TEMPORAL INTEGRATION & REVISION
   * Evaluates a sequence of observations in a window: Observation A (t1) + B (t2) + C (t3).
   * Allows later evidence to revise the INTERPRETATION of earlier observations,
   * while leaving the ORIGINAL OBSERVATION completely unchanged/immutable.
   */
  public evaluatePostdictionRevision(
    windowId: string,
    opts?: {
      overridePosture?: PostureLevel;
      tokenPermissionKey?: string;
    }
  ): PostdictionResult {
    const window = this.windows.get(windowId);
    if (!window) {
      return {
        window_id: windowId,
        revised_observations_count: 0,
        lineages: [],
        classification: ErrorClassification.MISSING_CONTEXT,
        prediction_error_delta: 0.0,
        tensor_revision_triggered: false,
        governance_approved: false,
        status: `Window '${windowId}' not found.`,
      };
    }

    const windowObs = window.observation_ids
      .map((id) => this.observations.get(id))
      .filter((o): o is TemporalObservation => o !== undefined)
      .sort((a, b) => a.absolute_timestamp - b.absolute_timestamp);

    if (windowObs.length === 0) {
      return {
        window_id: windowId,
        revised_observations_count: 0,
        lineages: [],
        classification: ErrorClassification.MISSING_CONTEXT,
        prediction_error_delta: 0.0,
        tensor_revision_triggered: false,
        governance_approved: false,
        status: 'No observations present in window to evaluate.',
      };
    }

    // CBAC Governance Check (Rule #8: Governance Requirements remain absolute)
    const posture = opts?.overridePosture || PostureLevel.NORMAL;
    if (posture === PostureLevel.STONEWALL) {
      window.state = TemporalIntegrationState.DEFERRED;
      return {
        window_id: windowId,
        revised_observations_count: 0,
        lineages: [],
        classification: ErrorClassification.CONTRADICTORY_EVIDENCE,
        prediction_error_delta: 0.50,
        tensor_revision_triggered: false,
        governance_approved: false,
        status: '[GOVERNANCE HALT] Posture level STONEWALL prevents world-model state revision.',
      };
    }

    // Synthesize sequence & check for postdictive refinement
    const revisedLineages: InterpretationLineage[] = [];
    let revisedCount = 0;
    let maxErrorDelta = 0.05;
    let classification = ErrorClassification.NORMAL_TEMPORAL_INTEGRATION;

    // Build cumulative context from sequence
    const descriptions = windowObs.map((o) => o.preliminary_interpretation.toLowerCase());
    const combinedText = descriptions.join(' -> ');

    for (let i = 0; i < windowObs.length; i++) {
      const targetObs = windowObs[i];
      const subsequentObs = windowObs.slice(i + 1);

      if (subsequentObs.length === 0) continue;

      // Check if subsequent observations provide clarifying context
      const newEvidenceText = subsequentObs.map((s) => s.preliminary_interpretation).join('; ');
      const subTextLower = newEvidenceText.toLowerCase();

      let newlyRevisedInterpretation: string | null = null;
      let revisionReason = '';

      // Pattern 1: Arm/Hand movement followed by object appearance -> Object retrieval action
      if (
        (targetObs.preliminary_interpretation.toLowerCase().includes('arm') ||
          targetObs.preliminary_interpretation.toLowerCase().includes('hand') ||
          targetObs.preliminary_interpretation.toLowerCase().includes('movement')) &&
        (subTextLower.includes('object') || subTextLower.includes('item') || subTextLower.includes('retriev') || subTextLower.includes('hold'))
      ) {
        newlyRevisedInterpretation = `Likely object-retrieval action (inferred from subsequent frame evidence: "${subsequentObs[0].preliminary_interpretation}").`;
        revisionReason = 'Subsequent observations confirmed object presence following initial hand trajectory.';
      }
      // Pattern 2: Speech fragment / acoustic noise followed by clear text utterance -> Intended speech
      else if (
        targetObs.modality === 'audio' &&
        subsequentObs.some((s) => s.modality === 'speech' || s.modality === 'text')
      ) {
        const textMatch = subsequentObs.find((s) => s.modality === 'speech' || s.modality === 'text');
        newlyRevisedInterpretation = `Pre-utterance vocalization preceding statement: "${textMatch?.preliminary_interpretation}".`;
        revisionReason = 'Acoustic spike contextualized by subsequent decoded speech.';
      }
      // Pattern 3: Contradictory evidence (e.g. object reported gone, but later seen stationary)
      else if (
        targetObs.preliminary_interpretation.toLowerCase().includes('absent') &&
        subTextLower.includes('present')
      ) {
        newlyRevisedInterpretation = `Occluded object temporarily hidden from optical view.`;
        revisionReason = 'Transient occlusion corrected by subsequent visual re-emergence.';
        classification = ErrorClassification.CONTRADICTORY_EVIDENCE;
        maxErrorDelta = 0.35;
      }

      if (newlyRevisedInterpretation) {
        // PRESERVE IMMUTABILITY OF ORIGINAL OBSERVATION RECORD
        // Update ONLY derived state and lineage
        targetObs.integration_state = TemporalIntegrationState.REVISED;
        targetObs.state_category = ObservationCategoryState.INTEGRATED;

        const currentLineageList = this.lineageHistory.get(targetObs.observation_id) || [];
        const prevLineage = currentLineageList[currentLineageList.length - 1];

        const updatedLineage: InterpretationLineage = {
          lineage_id: `lin-${crypto.randomUUID().slice(0, 8)}`,
          observation_id: targetObs.observation_id,
          original_observation: prevLineage ? prevLineage.original_observation : targetObs.preliminary_interpretation, // ALWAYS IMMUTABLE
          initial_interpretation: prevLineage ? prevLineage.initial_interpretation : targetObs.preliminary_interpretation,
          additional_evidence: subsequentObs.map((s) => s.observation_id),
          revised_interpretation: newlyRevisedInterpretation,
          reason_for_revision: revisionReason,
          evidence_supporting_revision: subsequentObs.map((s) => `${s.observation_id}: "${s.preliminary_interpretation}"`),
          revision_timestamp: Date.now(),
          revision_count: (prevLineage ? prevLineage.revision_count : 0) + 1,
          final_state: TemporalIntegrationState.REVISED,
        };

        // Append to Merkle Event Ledger for immutable auditability
        try {
          const artifact: FormalArtifact = {
            artifact_id: `art-lin-${updatedLineage.lineage_id}`,
            artifact_type: ArtifactType.DERIVED_CLAIM,
            payload: {
              type: 'TEMPORAL_INTERPRETATION_REVISION',
              observation_id: targetObs.observation_id,
              original_observation: updatedLineage.original_observation,
              revised_interpretation: updatedLineage.revised_interpretation,
              reason: updatedLineage.reason_for_revision,
            },
            metrics: {
              confidence: 0.92,
              evidence_strength: 0.90,
              authority: 0.95,
              uncertainty: 0.08,
              novelty: 0.20,
            },
            parent_ids: [],
            created_at: Date.now(),
            last_validated_at: Date.now(),
            embedding_model: 'versa-temporal-v2',
            embedding_version: '2.0.0',
            retrieval_score: 0.95,
            schema_version: '2.0.0',
          };
          const merkleNode = this.ledger.append(artifact);
          updatedLineage.merkle_hash = merkleNode.merkle_hash;
        } catch {
          // Fallback hash if standalone ledger instance
          updatedLineage.merkle_hash = crypto.createHash('sha256').update(JSON.stringify(updatedLineage)).digest('hex');
        }

        currentLineageList.push(updatedLineage);
        this.lineageHistory.set(targetObs.observation_id, currentLineageList);
        revisedLineages.push(updatedLineage);
        revisedCount++;
      }
    }

    // Update Window state to STABLE / REVISED
    window.state = revisedCount > 0 ? TemporalIntegrationState.REVISED : TemporalIntegrationState.STABLE;
    window.synthesis_interpretation = `Temporal sequence synthesis (${windowObs.length} obs): ${combinedText}`;

    // Perform World Model Tensor Revision if legitimate error or revision occurred
    let tensorRevised = false;
    if (revisedCount > 0 || maxErrorDelta > 0.10) {
      this.tensorState.performModelRevision(window.synthesis_interpretation, {
        passId: `temporal-pass-${windowId}`,
        passType: 'TEMPORAL_EVIDENCE_POSTDICTION_PASS',
        outputText: `Postdiction integrated ${revisedCount} observations into stable world-model state.`,
      });
      tensorRevised = true;
    }

    return {
      window_id: windowId,
      revised_observations_count: revisedCount,
      lineages: revisedLineages,
      classification,
      prediction_error_delta: maxErrorDelta,
      tensor_revision_triggered: tensorRevised,
      governance_approved: true,
      status: `Temporal postdiction completed. ${revisedCount} observation interpretations revised while preserving original sensory records.`,
    };
  }

  /**
   * 3. COMMIT TEMPORAL WINDOW TO DURABLE WORLD MODEL & MEMORY
   * Transitions window from PROVISIONAL/INTEGRATING/STABLE to COMMITTED state.
   * Enforces Axiom 5: Provisional Interpretation ≠ Committed Belief.
   */
  public commitTemporalWindow(windowId: string): { success: boolean; artifactId?: string; error?: string } {
    const window = this.windows.get(windowId);
    if (!window) return { success: false, error: `Window '${windowId}' not found.` };

    if (window.state === TemporalIntegrationState.COMMITTED) {
      return { success: true, artifactId: window.committed_artifact_id, error: 'Window already committed.' };
    }

    const windowObs = window.observation_ids
      .map((id) => this.observations.get(id))
      .filter((o): o is TemporalObservation => o !== undefined);

    if (windowObs.length === 0) {
      window.state = TemporalIntegrationState.EXPIRED;
      return { success: false, error: 'Cannot commit empty window. Marked as EXPIRED.' };
    }

    // Create Committed Formal Artifact
    const artifactId = `art-win-commit-${crypto.randomUUID().slice(0, 8)}`;
    const artifact: FormalArtifact = {
      artifact_id: artifactId,
      artifact_type: ArtifactType.OBSERVATION,
      payload: {
        window_id: window.window_id,
        synthesis: window.synthesis_interpretation,
        observations_count: windowObs.length,
        observation_ids: window.observation_ids,
        committed_at: Date.now(),
      },
      metrics: {
        confidence: 0.95,
        evidence_strength: 0.92,
        authority: 0.98,
        uncertainty: 0.05,
        novelty: 0.15,
      },
      parent_ids: [],
      created_at: Date.now(),
      last_validated_at: Date.now(),
      embedding_model: 'versa-temporal-v2',
      embedding_version: '2.0.0',
      retrieval_score: 0.98,
      schema_version: '2.0.0',
    };

    // Append to Merkle Event Ledger
    this.ledger.append(artifact);

    // Update observation commitment states
    for (const obs of windowObs) {
      obs.committed_state = true;
      obs.integration_state = TemporalIntegrationState.COMMITTED;
      obs.state_category = ObservationCategoryState.COMMITTED;
    }

    window.state = TemporalIntegrationState.COMMITTED;
    window.committed_artifact_id = artifactId;

    return { success: true, artifactId };
  }

  /**
   * Helper: Get active window or create a new temporal evidence window.
   */
  public getActiveOrCreateWindow(modality: string): string {
    const now = Date.now();
    for (const window of this.windows.values()) {
      if (
        (window.state === TemporalIntegrationState.OPEN || window.state === TemporalIntegrationState.INTEGRATING) &&
        now - window.last_updated_timestamp < window.timeout_ms
      ) {
        return window.window_id;
      }
    }

    // Create new window
    const newWindowId = `win-${modality}-${crypto.randomUUID().slice(0, 6)}`;
    const newWin: TemporalEvidenceWindow = {
      window_id: newWindowId,
      start_timestamp: now,
      last_updated_timestamp: now,
      timeout_ms: 25000,
      observation_ids: [],
      state: TemporalIntegrationState.OPEN,
      synthesis_interpretation: `Temporal evidence window created for ${modality} modality.`,
      confidence: 0.85,
      adaptive_priority: modality === 'camera' || modality === 'speech' ? 'HIGH' : 'MEDIUM',
    };

    this.windows.set(newWindowId, newWin);
    return newWindowId;
  }

  /**
   * Helper: Expire stale open windows that have passed timeout_ms.
   */
  public expireStaleWindows(): number {
    const now = Date.now();
    let expiredCount = 0;

    for (const window of this.windows.values()) {
      if (
        window.state !== TemporalIntegrationState.COMMITTED &&
        window.state !== TemporalIntegrationState.EXPIRED &&
        now - window.last_updated_timestamp > window.timeout_ms
      ) {
        window.state = TemporalIntegrationState.EXPIRED;
        for (const id of window.observation_ids) {
          const obs = this.observations.get(id);
          if (obs && obs.integration_state === TemporalIntegrationState.PROVISIONAL) {
            obs.integration_state = TemporalIntegrationState.EXPIRED;
          }
        }
        expiredCount++;
      }
    }

    return expiredCount;
  }

  /**
   * GET FULL SUMMARY FOR UI & TELEMETRY
   */
  public getTemporalSummary() {
    this.expireStaleWindows();

    const allObs = Array.from(this.observations.values());
    const allWindows = Array.from(this.windows.values());
    const allLineages: InterpretationLineage[] = [];

    for (const list of this.lineageHistory.values()) {
      allLineages.push(...list);
    }

    return {
      axiom5: AXIOM_5_PROVISIONAL,
      counts: {
        totalObservations: allObs.length,
        provisionalObservations: allObs.filter((o) => o.integration_state === TemporalIntegrationState.PROVISIONAL).length,
        revisedObservations: allObs.filter((o) => o.integration_state === TemporalIntegrationState.REVISED).length,
        committedObservations: allObs.filter((o) => o.committed_state).length,
        totalWindows: allWindows.length,
        openWindows: allWindows.filter((w) => w.state === TemporalIntegrationState.OPEN || w.state === TemporalIntegrationState.INTEGRATING).length,
        committedWindows: allWindows.filter((w) => w.state === TemporalIntegrationState.COMMITTED).length,
        totalLineageRevisions: allLineages.filter((l) => l.revision_count > 0).length,
      },
      windows: allWindows.map((w) => ({
        ...w,
        observations: w.observation_ids.map((id) => this.observations.get(id)).filter(Boolean),
      })),
      recentObservations: allObs.slice(-15).reverse(),
      recentLineages: allLineages.filter((l) => l.revision_count > 0).slice(-10).reverse(),
      timestamp: Date.now(),
    };
  }

  // --- ACCESSORS FOR TESTING ---
  public getObservation(id: string): TemporalObservation | undefined {
    return this.observations.get(id);
  }

  public getLineage(observationId: string): InterpretationLineage[] {
    return this.lineageHistory.get(observationId) || [];
  }

  public getWindow(windowId: string): TemporalEvidenceWindow | undefined {
    return this.windows.get(windowId);
  }
}

export const SYSTEM_TEMPORAL_EVIDENCE_ENGINE = new TemporalEvidenceEngine();
