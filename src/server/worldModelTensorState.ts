import crypto from 'node:crypto';
import { TimescaleTier, EpistemicVector } from './worldModelPredictionEngine.js';

// --- TENSOR STRUCTURE DEFINITIONS ---

export interface EntityTensorNode {
  id: string;
  name: string;
  category: 'person' | 'object' | 'location' | 'concept' | 'system';
  featureVector: number[]; // d-dimensional vector representation [0..1]
  timescale: TimescaleTier;
  persistentIdentity: string;
  confidence: number;
  epistemicState: EpistemicVector;
  lastUpdated: number;
}

export interface RelationshipTensorEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relationType: 'causes' | 'influences' | 'owns' | 'near' | 'affects' | 'depends_on';
  weight: number; // [0..1] Causal link strength
  causalProbability: number; // P(Target | Source)
  timescale: TimescaleTier;
  lastUpdated: number;
}

export interface TemporalTensorTrajectory {
  entityId: string;
  entityName: string;
  pastState: string;
  currentState: string;
  predictedFutureState: string;
  velocityVector: number[]; // Rate of feature state shift [df/dt]
  horizonTimestamp: number;
  decayRate: number; // Lambda decay per timescale
  historicalSnapshots: { timestamp: number; state: string; errorDelta: number }[];
}

export interface UncertaintyTensorMetric {
  targetId: string;
  targetType: 'entity' | 'relationship';
  kappaConfidence: number; // Subjective probability
  evidenceStrength: number; // Grounded evidence weight
  entropy: number; // Information entropy [0..1]
  historicalErrorDelta: number[]; // Last N error prediction deltas
  volatility: number; // Upsilon variance metric
  contradiction: number; // Conflict score
}

export interface ModelRevisionReceipt {
  revisionId: string;
  reasoningPassId: string;
  passType: string;
  priorPrediction: string;
  observedOutput: string;
  predictionErrorDelta: number; // Error Magnitude ||y_obs - y_pred||
  tensorChanges: {
    entitiesModified: number;
    relationshipsModified: number;
    trajectoriesUpdated: number;
    uncertaintyAdjusted: number;
  };
  revisedTimescales: TimescaleTier[];
  activeInquiryTriggered?: string;
  timestamp: number;
}

// --- WORLD MODEL TENSOR STATE MANAGER ---

export class WorldModelTensorStateManager {
  private entityTensor: Map<string, EntityTensorNode> = new Map();
  private relationshipTensor: Map<string, RelationshipTensorEdge> = new Map();
  private temporalTensor: Map<string, TemporalTensorTrajectory> = new Map();
  private uncertaintyTensor: Map<string, UncertaintyTensorMetric> = new Map();
  private revisionHistory: ModelRevisionReceipt[] = [];
  private activeInquiries: string[] = [];

  constructor() {
    this.bootstrapGroundingTensors();
  }

  private bootstrapGroundingTensors() {
    // 1. Entity Tensor Initialization
    const userNode: EntityTensorNode = {
      id: 'ent-user-will',
      name: 'Will (Primary Operator)',
      category: 'person',
      featureVector: [1.0, 0.96, 0.99, 0.92, 0.88, 0.95],
      timescale: TimescaleTier.SLOW,
      persistentIdentity: 'usr-will-master-identity',
      confidence: 0.99,
      epistemicState: {
        kappaConfidence: 0.99,
        alphaAuthority: 1.0,
        sigmaStability: 0.98,
        upsilonVolatility: 0.02,
        cContradiction: 0.0,
      },
      lastUpdated: Date.now(),
    };

    const versaNode: EntityTensorNode = {
      id: 'ent-versa-core',
      name: 'VERSA Substrate (Cognitive Core)',
      category: 'system',
      featureVector: [1.0, 1.0, 0.98, 0.95, 0.90, 0.99],
      timescale: TimescaleTier.SLOW,
      persistentIdentity: 'sys-versa-substrate',
      confidence: 1.0,
      epistemicState: {
        kappaConfidence: 1.0,
        alphaAuthority: 1.0,
        sigmaStability: 0.99,
        upsilonVolatility: 0.01,
        cContradiction: 0.0,
      },
      lastUpdated: Date.now(),
    };

    const prefNode: EntityTensorNode = {
      id: 'ent-pref-dark-mode',
      name: 'Preference: High-Contrast Obsidian Theme',
      category: 'concept',
      featureVector: [0.90, 0.85, 0.80, 0.70, 0.60, 0.75],
      timescale: TimescaleTier.MEDIUM,
      persistentIdentity: 'ctx-workspace-theme',
      confidence: 0.92,
      epistemicState: {
        kappaConfidence: 0.92,
        alphaAuthority: 0.85,
        sigmaStability: 0.80,
        upsilonVolatility: 0.12,
        cContradiction: 0.0,
      },
      lastUpdated: Date.now(),
    };

    const sensoryNode: EntityTensorNode = {
      id: 'ent-fast-desk-sensor',
      name: 'Active Sensor Stream (Frame Ingress)',
      category: 'object',
      featureVector: [0.75, 0.60, 0.40, 0.85, 0.30, 0.50],
      timescale: TimescaleTier.FAST,
      persistentIdentity: 'obj-transient-sensor-frame',
      confidence: 0.78,
      epistemicState: {
        kappaConfidence: 0.78,
        alphaAuthority: 0.65,
        sigmaStability: 0.35,
        upsilonVolatility: 0.40,
        cContradiction: 0.05,
      },
      lastUpdated: Date.now(),
    };

    this.entityTensor.set(userNode.id, userNode);
    this.entityTensor.set(versaNode.id, versaNode);
    this.entityTensor.set(prefNode.id, prefNode);
    this.entityTensor.set(sensoryNode.id, sensoryNode);

    // 2. Relationship Tensor Initialization
    const rel1: RelationshipTensorEdge = {
      id: 'rel-user-versa',
      sourceId: 'ent-user-will',
      targetId: 'ent-versa-core',
      relationType: 'causes',
      weight: 0.98,
      causalProbability: 0.96,
      timescale: TimescaleTier.SLOW,
      lastUpdated: Date.now(),
    };

    const rel2: RelationshipTensorEdge = {
      id: 'rel-user-pref',
      sourceId: 'ent-user-will',
      targetId: 'ent-pref-dark-mode',
      relationType: 'owns',
      weight: 0.91,
      causalProbability: 0.88,
      timescale: TimescaleTier.MEDIUM,
      lastUpdated: Date.now(),
    };

    const rel3: RelationshipTensorEdge = {
      id: 'rel-versa-sensor',
      sourceId: 'ent-versa-core',
      targetId: 'ent-fast-desk-sensor',
      relationType: 'affects',
      weight: 0.75,
      causalProbability: 0.70,
      timescale: TimescaleTier.FAST,
      lastUpdated: Date.now(),
    };

    this.relationshipTensor.set(rel1.id, rel1);
    this.relationshipTensor.set(rel2.id, rel2);
    this.relationshipTensor.set(rel3.id, rel3);

    // 3. Temporal Tensor Initialization
    this.temporalTensor.set('ent-user-will', {
      entityId: 'ent-user-will',
      entityName: 'Will (Primary Operator)',
      pastState: 'Will initialized system intent and grounding constraints.',
      currentState: 'Will issuing prompt instructions to Versa Sentinel.',
      predictedFutureState: 'Will expects continuous model revisions and predictive memory stability.',
      velocityVector: [0.01, 0.02, -0.01, 0.00, 0.01, 0.00],
      horizonTimestamp: Date.now() + 120000,
      decayRate: 0.01,
      historicalSnapshots: [
        { timestamp: Date.now() - 3600000, state: 'System bootstrap initiated.', errorDelta: 0.05 },
        { timestamp: Date.now() - 1800000, state: 'Epistemic state vector aligned.', errorDelta: 0.02 },
      ],
    });

    this.temporalTensor.set('ent-versa-core', {
      entityId: 'ent-versa-core',
      entityName: 'VERSA Substrate (Cognitive Core)',
      pastState: 'System boot and Merkle DAG genesis commit.',
      currentState: 'Active reasoning loop with tensor prediction engine.',
      predictedFutureState: 'Self-correcting model revision with active inquiry generation.',
      velocityVector: [0.00, 0.01, 0.01, 0.00, 0.02, 0.00],
      horizonTimestamp: Date.now() + 300000,
      decayRate: 0.005,
      historicalSnapshots: [
        { timestamp: Date.now() - 3600000, state: 'Substrate v2.0 initialized.', errorDelta: 0.01 },
      ],
    });

    // 4. Uncertainty Tensor Initialization
    for (const entity of this.entityTensor.values()) {
      this.uncertaintyTensor.set(entity.id, {
        targetId: entity.id,
        targetType: 'entity',
        kappaConfidence: entity.epistemicState.kappaConfidence,
        evidenceStrength: entity.epistemicState.alphaAuthority,
        entropy: Number((1.0 - entity.epistemicState.sigmaStability).toFixed(3)),
        historicalErrorDelta: [0.02, 0.05, 0.03],
        volatility: entity.epistemicState.upsilonVolatility,
        contradiction: entity.epistemicState.cContradiction,
      });
    }
  }

  /**
   * Generates a Prior Prediction vector/text before executing an AI reasoning pass.
   */
  public generateReasoningPrior(inputPrompt: string): { priorPrediction: string; expectedFeatureVector: number[] } {
    const user = this.entityTensor.get('ent-user-will');
    const lower = inputPrompt.toLowerCase();

    if (lower.includes('tensor') || lower.includes('state') || lower.includes('model')) {
      return {
        priorPrediction: 'Predicting explicit tensor state update and model revision request.',
        expectedFeatureVector: [0.95, 0.90, 0.85, 0.80, 0.70, 0.90],
      };
    }
    if (lower.includes('code') || lower.includes('run') || lower.includes('tool')) {
      return {
        priorPrediction: 'Predicting request for autonomous execution, code sandboxing, or tool dispatch.',
        expectedFeatureVector: [0.80, 0.95, 0.90, 0.85, 0.60, 0.88],
      };
    }
    return {
      priorPrediction: `Predicting coherent reasoning pass aligned with operator identity '${user?.name || 'Will'}'.`,
      expectedFeatureVector: user?.featureVector || [0.9, 0.9, 0.9, 0.9, 0.9, 0.9],
    };
  }

  /**
   * MAIN MODEL REVISION ENGINE:
   * Connects directly to the AI reasoning pass execution lifecycle.
   * Calculates Prediction Error = || Observed Output - Prior Prediction ||
   * Revises Entity, Relationship, Temporal, and Uncertainty Tensors dynamically.
   */
  public performModelRevision(
    inputPrompt: string,
    passContext: {
      passId: string;
      passType: string;
      outputText: string;
      metadata?: any;
    }
  ): ModelRevisionReceipt {
    const prior = this.generateReasoningPrior(inputPrompt);

    // Compute Tensor Prediction Error Delta (Surprise metric [0.0 - 1.0])
    const lowerObs = passContext.outputText.toLowerCase() + ' ' + inputPrompt.toLowerCase();
    const lowerPred = prior.priorPrediction.toLowerCase();

    const obsWords = new Set(lowerObs.split(/\s+/));
    const predWords = new Set(lowerPred.split(/\s+/));
    const intersection = [...obsWords].filter((w) => predWords.has(w)).length;
    const union = new Set([...obsWords, ...predWords]).size;
    const similarity = union > 0 ? intersection / union : 0.1;

    // Error Magnitude (0.0 = perfect match, 1.0 = total surprise)
    const errorMagnitude = Math.min(0.95, Math.max(0.04, Number((1.0 - similarity).toFixed(4))));

    let entitiesModified = 0;
    let relationshipsModified = 0;
    let trajectoriesUpdated = 0;
    let uncertaintyAdjusted = 0;
    const revisedTimescales: TimescaleTier[] = [TimescaleTier.FAST];

    // --- 1. REVISE ENTITY TENSOR ---
    const sensoryId = `ent-fast-${crypto.randomUUID().slice(0, 6)}`;
    const newSensoryNode: EntityTensorNode = {
      id: sensoryId,
      name: `Pass Observation: "${inputPrompt.slice(0, 32)}..."`,
      category: 'concept',
      featureVector: [
        Math.random(),
        Math.random(),
        errorMagnitude,
        0.85,
        0.50,
        Number((1.0 - errorMagnitude).toFixed(2)),
      ],
      timescale: TimescaleTier.FAST,
      persistentIdentity: `obs-pass-${passContext.passId}`,
      confidence: Number((0.95 - errorMagnitude * 0.3).toFixed(2)),
      epistemicState: {
        kappaConfidence: Number((0.95 - errorMagnitude * 0.3).toFixed(2)),
        alphaAuthority: 0.80,
        sigmaStability: Number((0.30 * (1 - errorMagnitude)).toFixed(2)),
        upsilonVolatility: errorMagnitude,
        cContradiction: errorMagnitude > 0.5 ? 0.15 : 0.0,
      },
      lastUpdated: Date.now(),
    };

    this.entityTensor.set(sensoryId, newSensoryNode);
    entitiesModified++;

    // Prune fast entities exceeding buffer limit (keep max 8)
    const fastNodes = Array.from(this.entityTensor.values()).filter((e) => e.timescale === TimescaleTier.FAST);
    if (fastNodes.length > 8) {
      fastNodes.sort((a, b) => a.lastUpdated - b.lastUpdated);
      const toDelete = fastNodes.slice(0, fastNodes.length - 8);
      toDelete.forEach((n) => this.entityTensor.delete(n.id));
    }

    // Medium timescale entity update when error magnitude > 0.30 or keywords present
    if (errorMagnitude > 0.30 || lowerObs.includes('prefer') || lowerObs.includes('update') || lowerObs.includes('rule')) {
      revisedTimescales.push(TimescaleTier.MEDIUM);
      const medId = `ent-med-${crypto.randomUUID().slice(0, 6)}`;
      this.entityTensor.set(medId, {
        id: medId,
        name: `Contextual Focus: ${passContext.passType}`,
        category: 'concept',
        featureVector: [0.85, 0.80, errorMagnitude, 0.90, 0.70, 0.80],
        timescale: TimescaleTier.MEDIUM,
        persistentIdentity: `ctx-${passContext.passType.toLowerCase().replace(/\s+/g, '_')}`,
        confidence: 0.88,
        epistemicState: {
          kappaConfidence: 0.88,
          alphaAuthority: 0.85,
          sigmaStability: 0.75,
          upsilonVolatility: Number((errorMagnitude * 0.5).toFixed(2)),
          cContradiction: 0.0,
        },
        lastUpdated: Date.now(),
      });
      entitiesModified++;
    }

    // Slow timescale entity update when error magnitude > 0.70 AND grounding keywords present
    if (errorMagnitude > 0.70 && (lowerObs.includes('axiom') || lowerObs.includes('identity') || lowerObs.includes('sovereign'))) {
      revisedTimescales.push(TimescaleTier.SLOW);
      const versaCore = this.entityTensor.get('ent-versa-core');
      if (versaCore) {
        versaCore.epistemicState.upsilonVolatility = Number((versaCore.epistemicState.upsilonVolatility + 0.05).toFixed(2));
        versaCore.lastUpdated = Date.now();
        entitiesModified++;
      }
    }

    // --- 2. REVISE RELATIONSHIP TENSOR ---
    const versaNode = this.entityTensor.get('ent-versa-core');
    if (versaNode) {
      const relId = `rel-${crypto.randomUUID().slice(0, 6)}`;
      this.relationshipTensor.set(relId, {
        id: relId,
        sourceId: 'ent-versa-core',
        targetId: sensoryId,
        relationType: 'influences',
        weight: Number((1.0 - errorMagnitude * 0.5).toFixed(2)),
        causalProbability: Number((0.90 - errorMagnitude * 0.4).toFixed(2)),
        timescale: TimescaleTier.FAST,
        lastUpdated: Date.now(),
      });
      relationshipsModified++;
    }

    // --- 3. REVISE TEMPORAL TENSOR (Trajectory Updates) ---
    const userTrajectory = this.temporalTensor.get('ent-user-will');
    if (userTrajectory) {
      userTrajectory.pastState = userTrajectory.currentState;
      userTrajectory.currentState = `Executed pass [${passContext.passType}] with prompt "${inputPrompt.slice(0, 35)}..."`;
      userTrajectory.predictedFutureState = `Predicting next interaction trajectory based on error delta ${(errorMagnitude * 100).toFixed(1)}%.`;
      userTrajectory.horizonTimestamp = Date.now() + 180000;
      userTrajectory.historicalSnapshots.push({
        timestamp: Date.now(),
        state: passContext.passType,
        errorDelta: errorMagnitude,
      });
      if (userTrajectory.historicalSnapshots.length > 10) userTrajectory.historicalSnapshots.shift();
      trajectoriesUpdated++;
    }

    // --- 4. REVISE UNCERTAINTY TENSOR ---
    for (const [id, metric] of this.uncertaintyTensor.entries()) {
      metric.historicalErrorDelta.push(errorMagnitude);
      if (metric.historicalErrorDelta.length > 8) metric.historicalErrorDelta.shift();

      // Update volatility (upsilon) using exponential moving average
      const eta = 0.25;
      metric.volatility = Number(((1 - eta) * metric.volatility + eta * errorMagnitude).toFixed(3));
      metric.entropy = Number(Math.min(1.0, Math.max(0.01, metric.volatility * 1.2)).toFixed(3));
      uncertaintyAdjusted++;
    }

    // --- ACTIVE INQUIRY TRIGGER ---
    let activeInquiry: string | undefined = undefined;
    if (errorMagnitude > 0.45) {
      activeInquiry = `Tensor Model Revision Inquiry: High prediction error delta detected (${(errorMagnitude * 100).toFixed(1)}%). Re-evaluating assumptions for "${inputPrompt.slice(0, 40)}".`;
      if (!this.activeInquiries.includes(activeInquiry)) {
        this.activeInquiries.unshift(activeInquiry);
        if (this.activeInquiries.length > 6) this.activeInquiries.pop();
      }
    }

    // Create Revision Receipt
    const receipt: ModelRevisionReceipt = {
      revisionId: `rev-${crypto.randomUUID().slice(0, 8)}`,
      reasoningPassId: passContext.passId,
      passType: passContext.passType,
      priorPrediction: prior.priorPrediction,
      observedOutput: passContext.outputText.slice(0, 150),
      predictionErrorDelta: errorMagnitude,
      tensorChanges: {
        entitiesModified,
        relationshipsModified,
        trajectoriesUpdated,
        uncertaintyAdjusted,
      },
      revisedTimescales,
      activeInquiryTriggered: activeInquiry,
      timestamp: Date.now(),
    };

    this.revisionHistory.unshift(receipt);
    if (this.revisionHistory.length > 25) this.revisionHistory.pop();

    return receipt;
  }

  /**
   * Retrieves full Tensor State payload for visual inspection, dashboarding, and telemetry.
   */
  public getTensorStateSummary() {
    const entities = Array.from(this.entityTensor.values());
    const relationships = Array.from(this.relationshipTensor.values());
    const trajectories = Array.from(this.temporalTensor.values());
    const uncertainties = Array.from(this.uncertaintyTensor.values());

    const totalErrors = this.revisionHistory.reduce((sum, r) => sum + r.predictionErrorDelta, 0);
    const avgError = this.revisionHistory.length > 0 ? Number((totalErrors / this.revisionHistory.length).toFixed(3)) : 0.12;
    const calibrationScore = Math.max(0, Math.min(100, Math.round((1 - avgError) * 100)));

    return {
      entityTensor: {
        nodes: entities,
        count: entities.length,
        byTimescale: {
          fast: entities.filter((e) => e.timescale === TimescaleTier.FAST).length,
          medium: entities.filter((e) => e.timescale === TimescaleTier.MEDIUM).length,
          slow: entities.filter((e) => e.timescale === TimescaleTier.SLOW).length,
        },
      },
      relationshipTensor: {
        edges: relationships,
        count: relationships.length,
      },
      temporalTensor: {
        trajectories,
        count: trajectories.length,
      },
      uncertaintyTensor: {
        metrics: uncertainties,
        count: uncertainties.length,
      },
      modelRevision: {
        recentRevisions: [...this.revisionHistory],
        totalRevisionsPerformed: this.revisionHistory.length,
        averagePredictionError: avgError,
        calibrationScore,
        activeInquiries: [...this.activeInquiries],
      },
      timestamp: Date.now(),
    };
  }
}

export const SYSTEM_TENSOR_STATE = new WorldModelTensorStateManager();
