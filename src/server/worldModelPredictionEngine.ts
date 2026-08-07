import crypto from 'node:crypto';

export enum TimescaleTier {
  FAST = 'FAST',     // Sensory/Visual observations (seconds/frames) - High decay, instant revision
  MEDIUM = 'MEDIUM', // Preferences/Context/Subgoals (sessions/hours) - Moderate update rate
  SLOW = 'SLOW',     // Core Identity/Grounding Axioms (days/permanent) - High evidence threshold required
}

export interface EpistemicVector {
  kappaConfidence: number;  // Subjective probability [0..1]
  alphaAuthority: number;   // Trust tier of source [0..1]
  sigmaStability: number;   // Resistance to decay / temporal persistence [0..1]
  upsilonVolatility: number;// Measured variance / surprise vulnerability [0..1]
  cContradiction: number;   // Logical ambiguity / conflict magnitude [0..1]
}

export interface EntityVector {
  id: string;
  name: string;
  category: 'person' | 'object' | 'location' | 'concept';
  features: number[]; // Tensor representation
  timescale: TimescaleTier;
  persistentIdentity: string;
  confidence: number;
  epistemicState: EpistemicVector; // Synthesized Epistemic Vector
  lastUpdated: number;
}

export interface RelationshipVector {
  id: string;
  sourceEntityId: string;
  targetEntityId: string;
  relationType: 'causes' | 'influences' | 'owns' | 'near' | 'affects' | 'depends_on';
  weight: number; // 0.0 to 1.0 strength
  causalProbability: number;
  timescale: TimescaleTier;
}

export interface TemporalTrajectory {
  entityId: string;
  pastState: string;
  currentState: string;
  predictedFutureState: string;
  predictedTimestamp: number;
  confidence: number;
}

export interface UncertaintyMetrics {
  entityOrRelationId: string;
  confidence: number;
  evidenceStrength: number;
  ambiguity: number;
  historicalErrorDelta: number[];
}

export interface PredictionErrorResult {
  observation: string;
  prediction: string;
  errorMagnitude: number; // Surprise metric delta [0.0 - 1.0]
  revisedTimescales: TimescaleTier[];
  activeInquiryTriggered?: string;
  timestamp: number;
}

export interface WorldModelUpdateResult {
  predictionResult: PredictionErrorResult;
  entitiesCount: number;
  relationshipsCount: number;
  averagePredictionError: number;
  calibrationScore: number;
  activeInquiries: string[];
}

export class WorldModelPredictionEngine {
  private entities: Map<string, EntityVector> = new Map();
  private relationships: RelationshipVector[] = [];
  private trajectories: Map<string, TemporalTrajectory> = new Map();
  private uncertaintyMap: Map<string, UncertaintyMetrics> = new Map();
  private predictionHistory: PredictionErrorResult[] = [];
  private activeInquiries: string[] = [];

  constructor() {
    this.bootstrapGroundingWorldModel();
  }

  private bootstrapGroundingWorldModel() {
    // SLOW Timescale Core Grounding Identity
    const userEntity: EntityVector = {
      id: 'ent-user-will',
      name: 'Will (Primary User)',
      category: 'person',
      features: [1.0, 0.95, 0.99, 1.0, 0.88],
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

    const versaEntity: EntityVector = {
      id: 'ent-versa-core',
      name: 'Versa AI Substrate',
      category: 'concept',
      features: [0.99, 1.0, 0.9, 0.95, 0.98],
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

    // MEDIUM Timescale Preference & Context
    const preferenceEntity: EntityVector = {
      id: 'ent-pref-dark-mode',
      name: 'Dark Mode Workspace',
      category: 'concept',
      features: [0.8, 0.7, 0.9, 0.4, 0.6],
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

    // FAST Timescale Transient Visual/Sensory Observation
    const deskMugEntity: EntityVector = {
      id: 'ent-fast-mug',
      name: 'Ceramic Mug on Workspace Desk',
      category: 'object',
      features: [0.4, 0.3, 0.2, 0.9, 0.1],
      timescale: TimescaleTier.FAST,
      persistentIdentity: 'obj-transient-desk-mug',
      confidence: 0.75,
      epistemicState: {
        kappaConfidence: 0.75,
        alphaAuthority: 0.60,
        sigmaStability: 0.30,
        upsilonVolatility: 0.45,
        cContradiction: 0.05,
      },
      lastUpdated: Date.now(),
    };

    this.entities.set(userEntity.id, userEntity);
    this.entities.set(versaEntity.id, versaEntity);
    this.entities.set(preferenceEntity.id, preferenceEntity);
    this.entities.set(deskMugEntity.id, deskMugEntity);

    // Initial Relationship Tensor
    this.relationships.push(
      {
        id: 'rel-001',
        sourceEntityId: 'ent-user-will',
        targetEntityId: 'ent-versa-core',
        relationType: 'causes',
        weight: 0.98,
        causalProbability: 0.95,
        timescale: TimescaleTier.SLOW,
      },
      {
        id: 'rel-002',
        sourceEntityId: 'ent-user-will',
        targetEntityId: 'ent-pref-dark-mode',
        relationType: 'owns',
        weight: 0.90,
        causalProbability: 0.85,
        timescale: TimescaleTier.MEDIUM,
      },
      {
        id: 'rel-003',
        sourceEntityId: 'ent-fast-mug',
        targetEntityId: 'ent-user-will',
        relationType: 'near',
        weight: 0.70,
        causalProbability: 0.40,
        timescale: TimescaleTier.FAST,
      }
    );

    // Temporal Trajectories
    this.trajectories.set('ent-user-will', {
      entityId: 'ent-user-will',
      pastState: 'Will initialized system intent.',
      currentState: 'Will issuing real-time prompts to Versa.',
      predictedFutureState: 'Will expects predictive active responses and memory consistency.',
      predictedTimestamp: Date.now() + 60000,
      confidence: 0.95,
    });
  }

  /**
   * Generates a prediction prior based on current world model tensors before observing raw signal.
   */
  public generatePredictionPrior(observationContext: string): string {
    const user = this.entities.get('ent-user-will');
    const fastEntities = Array.from(this.entities.values()).filter((e) => e.timescale === TimescaleTier.FAST);

    if (observationContext.toLowerCase().includes('dark') || observationContext.toLowerCase().includes('theme')) {
      return 'Predicting user request regarding dark mode preferences or visual workspace aesthetics.';
    }
    if (observationContext.toLowerCase().includes('run') || observationContext.toLowerCase().includes('code') || observationContext.toLowerCase().includes('tool')) {
      return 'Predicting request for autonomous execution, terminal diagnostics, or code evaluation.';
    }
    if (fastEntities.length > 0) {
      return `Predicting steady-state continuity of recent sensory observations (${fastEntities.map((e) => e.name).join(', ')}).`;
    }
    return `Predicting interaction aligned with user identity '${user?.name || 'Will'}'.`;
  }

  /**
   * Main World Model Learning Cycle:
   * 1. Predict what happens next
   * 2. Compare prediction with reality
   * 3. Measure Prediction Error (Surprise Delta)
   * 4. Revise model across Timescale Hierarchy (FAST -> MEDIUM -> SLOW)
   * 5. Active learning inquiry generation if uncertainty is elevated
   */
  public processObservationAndRevise(observationText: string, metadata?: any): WorldModelUpdateResult {
    const priorPrediction = this.generatePredictionPrior(observationText);

    // Compute Prediction Error (Surprise Metric Delta)
    const lowerObs = observationText.toLowerCase();
    const lowerPred = priorPrediction.toLowerCase();

    // Word intersection / surprise metric approximation
    const obsWords = new Set(lowerObs.split(/\s+/));
    const predWords = new Set(lowerPred.split(/\s+/));
    const intersection = [...obsWords].filter((w) => predWords.has(w)).length;
    const union = new Set([...obsWords, ...predWords]).size;
    const overlapSimilarity = union > 0 ? intersection / union : 0;

    // Surprise Error Magnitude: 0.0 = perfect prediction, 1.0 = total surprise
    const errorMagnitude = Math.min(1.0, Math.max(0.05, 1.0 - overlapSimilarity));

    const revisedTimescales: TimescaleTier[] = [];

    // --- TIMESCALE HIERARCHY REVISION DYNAMICS ---

    // 1. FAST Timescale (Sensory / Frame level): Always updates immediately on any signal delta
    revisedTimescales.push(TimescaleTier.FAST);
    const transientId = `ent-fast-${crypto.randomUUID().slice(0, 6)}`;
    const newFastEntity: EntityVector = {
      id: transientId,
      name: `Sensory Frame: "${observationText.slice(0, 30)}..."`,
      category: 'object',
      features: [Math.random(), Math.random(), errorMagnitude, 0.8, 0.5],
      timescale: TimescaleTier.FAST,
      persistentIdentity: `frame-obs-${Date.now()}`,
      confidence: 0.85,
      epistemicState: {
        kappaConfidence: 0.85,
        alphaAuthority: 0.70,
        sigmaStability: 0.25,
        upsilonVolatility: errorMagnitude,
        cContradiction: errorMagnitude > 0.6 ? 0.2 : 0.0,
      },
      lastUpdated: Date.now(),
    };
    this.entities.set(transientId, newFastEntity);

    // Prune stale FAST entities (keep max 6 recent fast sensory observations)
    const fastEntities = Array.from(this.entities.values()).filter((e) => e.timescale === TimescaleTier.FAST);
    if (fastEntities.length > 6) {
      fastEntities.sort((a, b) => a.lastUpdated - b.lastUpdated);
      const toDelete = fastEntities.slice(0, fastEntities.length - 6);
      toDelete.forEach((e) => this.entities.delete(e.id));
    }

    // 2. MEDIUM Timescale (Preferences / Active Context): Updates when surprise error > 0.35 or preference keywords match
    if (
      errorMagnitude > 0.35 ||
      lowerObs.includes('like') ||
      lowerObs.includes('prefer') ||
      lowerObs.includes('mode') ||
      lowerObs.includes('set') ||
      lowerObs.includes('goal')
    ) {
      revisedTimescales.push(TimescaleTier.MEDIUM);

      const prefMatch = observationText.match(/(?:prefer|like|use|always)\s+([a-zA-Z0-9_\s]{3,30})/i);
      if (prefMatch && prefMatch[1]) {
        const prefVal = prefMatch[1].trim();
        const prefId = `ent-med-${crypto.randomUUID().slice(0, 6)}`;
        this.entities.set(prefId, {
          id: prefId,
          name: `User Preference: ${prefVal}`,
          category: 'concept',
          features: [0.9, 0.8, 0.7, 0.6, 0.5],
          timescale: TimescaleTier.MEDIUM,
          persistentIdentity: `pref-${prefVal.toLowerCase().replace(/\s+/g, '_')}`,
          confidence: 0.90,
          epistemicState: {
            kappaConfidence: 0.90,
            alphaAuthority: 0.85,
            sigmaStability: 0.75,
            upsilonVolatility: 0.15,
            cContradiction: 0.0,
          },
          lastUpdated: Date.now(),
        });
      }
    }

    // 3. SLOW Timescale (Core Identity / Grounding Axioms): Requires strong evidence threshold (errorMagnitude > 0.75 AND explicit identity claim)
    if (errorMagnitude > 0.75 && (lowerObs.includes('identity') || lowerObs.includes('master') || lowerObs.includes('axiom'))) {
      revisedTimescales.push(TimescaleTier.SLOW);
      // High threshold revision logged
    }

    // --- ACTIVE LEARNING INQUIRY GENERATION ---
    // A smart system asks: "What observation would reduce my uncertainty the most?"
    let activeInquiry: string | undefined = undefined;
    if (errorMagnitude > 0.50) {
      activeInquiry = `Active Inquiry: Surprise delta is high (${(errorMagnitude * 100).toFixed(0)}%). What specific constraint or detail regarding "${observationText.slice(0, 40)}" reduces uncertainty?`;
      if (!this.activeInquiries.includes(activeInquiry)) {
        this.activeInquiries.unshift(activeInquiry);
        if (this.activeInquiries.length > 5) this.activeInquiries.pop();
      }
    }

    // Record Prediction Result
    const predResult: PredictionErrorResult = {
      observation: observationText,
      prediction: priorPrediction,
      errorMagnitude,
      revisedTimescales,
      activeInquiryTriggered: activeInquiry,
      timestamp: Date.now(),
    };

    this.predictionHistory.unshift(predResult);
    if (this.predictionHistory.length > 20) this.predictionHistory.pop();

    // Compute calibration score (how close expected error matches actual error)
    const totalError = this.predictionHistory.reduce((sum, p) => sum + p.errorMagnitude, 0);
    const avgError = this.predictionHistory.length > 0 ? totalError / this.predictionHistory.length : 0.2;
    const calibrationScore = Math.max(0, Math.min(100, Math.round((1 - avgError) * 100)));

    return {
      predictionResult: predResult,
      entitiesCount: this.entities.size,
      relationshipsCount: this.relationships.length,
      averagePredictionError: Number(avgError.toFixed(3)),
      calibrationScore,
      activeInquiries: [...this.activeInquiries],
    };
  }

  public getWorldModelSummary() {
    const allEntities = Array.from(this.entities.values());
    const fastCount = allEntities.filter((e) => e.timescale === TimescaleTier.FAST).length;
    const medCount = allEntities.filter((e) => e.timescale === TimescaleTier.MEDIUM).length;
    const slowCount = allEntities.filter((e) => e.timescale === TimescaleTier.SLOW).length;

    const totalError = this.predictionHistory.reduce((sum, p) => sum + p.errorMagnitude, 0);
    const avgError = this.predictionHistory.length > 0 ? totalError / this.predictionHistory.length : 0.18;
    const calibrationScore = Math.max(0, Math.min(100, Math.round((1 - avgError) * 100)));

    return {
      entities: allEntities,
      relationships: [...this.relationships],
      trajectories: Array.from(this.trajectories.values()),
      timescaleBreakdown: {
        fast: fastCount,
        medium: medCount,
        slow: slowCount,
      },
      recentPredictionError: Number(avgError.toFixed(3)),
      calibrationScore,
      activeInquiries: [...this.activeInquiries],
      totalPredictionsEvaluated: this.predictionHistory.length,
    };
  }
}

export const SYSTEM_WORLD_MODEL = new WorldModelPredictionEngine();
