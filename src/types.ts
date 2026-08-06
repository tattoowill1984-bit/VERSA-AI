export enum ArtifactType {
  OBSERVATION = 'OBSERVATION',
  TOOL_RESULT = 'TOOL_RESULT',
  MEMORY_FACT = 'MEMORY_FACT',
  DERIVED_CLAIM = 'DERIVED_CLAIM',
}

export enum PermissionNamespace {
  READ_MEMORY = 'memory:read',
  WRITE_MEMORY = 'memory:write',
  EXECUTE_TOOL = 'tool:execute',
  NETWORK_OUTBOUND = 'net:outbound',
  ADMIN_GOVERNANCE = 'admin:governance',
}

export enum PostureLevel {
  NORMAL = 'NORMAL',
  DUCK = 'DUCK',       // Lil Duck model - honest progress through incomplete understanding ("Keep paddling")
  RAPTOR = 'RAPTOR',     // Elevated analytical defense & red-teaming
  STONEWALL = 'STONEWALL', // Hard defensive lockdown
}

export interface EpistemicMetrics {
  confidence: number;       // [0.0 - 1.0] Subjective probability
  evidence_strength: number; // [0.0 - 1.0] Empirical grounding quality
  authority: number;        // [0.0 - 1.0] Trust tier of source
  uncertainty: number;      // [0.0 - 1.0] Measured volatility/variance
  novelty: number;          // [0.0 - 1.0] Divergence score from historical baseline
}

export interface FormalArtifact {
  artifact_id: string;
  artifact_type: ArtifactType;
  payload: Record<string, any>;
  metrics: EpistemicMetrics;
  parent_ids: string[];
  created_at: number;
  last_validated_at: number;
  expires_at?: number;
  embedding_model: string;
  embedding_version: string;
  retrieval_score: number;
  schema_version: string;
}

export interface MerkleNode {
  artifact: FormalArtifact;
  parent_merkle_hashes: string[];
  kid: string;
  hmac_signature: string;
  merkle_hash: string;
}

export interface CapabilityToken {
  token_id: string;
  issuer: string;
  granted_to: string;
  allowed_namespaces: PermissionNamespace[];
  max_invocations: number;
  expires_at: number;
  signature: string;
}

export interface TypedIRClaim {
  claim_id: string;
  artifact_type: ArtifactType;
  causal_parents: string[];
  payload: Record<string, any>;
  metrics: EpistemicMetrics;
}

export interface ContradictionReport {
  code: string;
  claim_id: string;
  detail: string;
  timestamp: number;
}

export interface CommitReceipt {
  receipt_id: string;
  timestamp: number;
  actor: string;
  capability_token_id: string;
  purpose: string;
  scope: string;
  evidence_refs: string[];
  friction_cost: number;
  threat_posture: PostureLevel;
  prior_state_hash: string;
  new_state_hash: string;
  remaining_uncertainty: number;
  authorization_path: string[];
  signature: string;
  parent_receipt_ids: string[];
}

export interface VersionedArtifactSpec {
  artifact_id: string;
  version: string;
  content: string;
  content_hash: string;
}

export interface ReasoningVector {
  vector: 'WILL' | 'EINSTEIN' | 'SABRINA' | 'SPECIALIST' | 'UWAM' | 'TAU';
  perspective: string;
  claimText: string;
  epistemic: EpistemicMetrics;
  concerns?: string[];
}

export interface ExecutionSpineStep {
  stepId: string;
  name: string;
  layer: string;
  status: 'PENDING' | 'ACTIVE' | 'PASSED' | 'FLAGGED' | 'HALTED';
  details: string;
  data?: any;
  timestamp: number;
}

export interface AutonomousToolCall {
  toolId: string;
  toolName: string;
  category: 'terminal' | 'code_sandbox' | 'math_prover' | 'memory_vault' | 'api_navigator';
  args: Record<string, any>;
  status: 'SUCCESS' | 'FAILED' | 'RUNNING';
  output: string;
  executionTimeMs: number;
  timestamp: number;
}

export interface LongHorizonMilestone {
  stepIndex: number;
  title: string;
  description: string;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING' | 'HALTED';
  output?: string;
  invariantsChecked: boolean;
}

export interface LongHorizonGoal {
  goalId: string;
  title: string;
  targetObjective: string;
  milestones: LongHorizonMilestone[];
  currentStepIndex: number;
  status: 'ACTIVE' | 'COMPLETED' | 'PAUSED';
  created_at: number;
  updated_at: number;
  checkpoints: { timestamp: number; stateHash: string; summary: string }[];
}

export interface DeepReasoningProof {
  proofId: string;
  problemType: 'FORMAL_MATH_PROOF' | 'NOVEL_LOGIC_PUZZLE' | 'ZERO_SHOT_DEDUCTION';
  premise: string;
  steps: { stepNumber: number; statement: string; justification: string; verified: boolean }[];
  invariants: string[];
  epistemicConfidence: number;
  qed: boolean;
}

export interface VersaExecutionResult {
  executionId: string;
  userPrompt: string;
  response: string;
  spineTrace: ExecutionSpineStep[];
  cognitiveVectors: ReasoningVector[];
  contradictions: ContradictionReport[];
  postureLevel: PostureLevel;
  commitReceipt?: CommitReceipt;
  leafMerkleNode?: MerkleNode;
  tauSimulation?: {
    counterfactualsCount: number;
    frictionCost: number;
    safeguardsTriggered: boolean;
    findings: string[];
  };
  toolInvocations?: AutonomousToolCall[];
  deepReasoningProof?: DeepReasoningProof;
  activeLongHorizonGoal?: LongHorizonGoal;
  governancePassed: boolean;
  governanceReason: string;
}

export interface BurnLogEntry {
  id: string;
  timestamp: number;
  reason: string;
  failedPath: string;
  condition: string;
  mitigationConstraint: string;
}

export interface QuarantinedBranch {
  id: string;
  timestamp: number;
  artifactId: string;
  reason: string;
  threatLevel: string;
  isolatedPayload: any;
}

export interface AnamnesisMemoryItem {
  id: string;
  category: 'profile' | 'fact' | 'context' | 'preference';
  key: string;
  value: string;
  epistemic: EpistemicMetrics;
  created_at: number;
  source: string;
}

export interface RuntimeTelemetry {
  loopTickRateHz: number;
  proposalLatencyMs: number;
  memoryUsageMb: number;
  posture: PostureLevel;
  activeKid: string;
  dagNodeCount: number;
  memoryCount: number;
  activeSensors: {
    cameraEyes: boolean;
    speechEars: boolean;
    speechVoiceOut: boolean;
  };
  lastObservationTimestamp: number;
  processHealth: 'OPTIMAL' | 'DEGRADED' | 'LOCKED';
}

