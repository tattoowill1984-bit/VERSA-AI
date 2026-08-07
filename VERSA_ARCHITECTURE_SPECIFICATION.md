# VERSA AI SENTINEL ARCHITECTURE SPECIFICATION (v2.0)
## Governed Cognitive Substrate & World Model Tensor Engine

**System Status:** Production Specification v2.0  
**Domain:** Governed Cognitive Architecture / Multi-Timescale Substrate  
**Core Motto:** *Remember Without Obeying • Observe • Evaluate • Protect • Guide*

---

## 1. System Axioms & Invariants

VERSA AI Sentinel operates under four non-negotiable formal axioms. Any state transition violating these axioms is halted by the Sentinel Governor prior to side-effect commit.

```
+-----------------------------------------------------------------------------------+
|                                 SYSTEM AXIOMS                                     |
+-----------------------------------------------------------------------------------+
| 1. "Remember without obeying"  | Historical facts do not grant behavioral control.|
| 2. "Observation ≠ Truth"       | Perceptual input is uncalibrated evidence.       |
| 3. "Capability ≠ Authorization"| Code availability does not grant permission.    |
| 4. "Proposal ≠ Commit"         | Generative plans are un-sandboxed proposals.     |
+-----------------------------------------------------------------------------------+
```

---

## 2. Foundational 6-Layer Architecture

```
                                  USER & SENSOR INGRESS
                                            │
                                            ▼
+-----------------------------------------------------------------------------------+
| LAYER 1: CAPABILITY FABRIC                                                        |
|  - System Tool Registry • Local SLM Gating • Adaptive Zero-Token Filtering         |
+-----------------------------------------------------------------------------------+
                                            │
                                            ▼
+-----------------------------------------------------------------------------------+
| LAYER 2: ANAMNESIS MEMORY SYSTEM                                                  |
|  - Multi-Timescale Memory Vault • Vector Index • Fact-Index Schemas               |
+-----------------------------------------------------------------------------------+
                                            │
                                            ▼
+-----------------------------------------------------------------------------------+
| LAYER 3: EVIDENCE & LINEAGE LAYER                                                 |
|  - Cryptographic Merkle DAG • Block Hashes • Immutable State Chain               |
+-----------------------------------------------------------------------------------+
                                            │
                                            ▼
+-----------------------------------------------------------------------------------+
| LAYER 4: EPISTEMIC REASONING LAYER                                                |
|  - Epistemic Vector [κ, α, σ, υ, c] • World Model Tensor Engine (T_Entity, T_Rel) |
+-----------------------------------------------------------------------------------+
                                            │
                                            ▼
+-----------------------------------------------------------------------------------+
| LAYER 5: CONTRADICTION & GOVERNANCE ENGINE                                        |
|  - UWAM Formal Claims • CBAC (Capability-Based Access Control) • Posture Levels   |
+-----------------------------------------------------------------------------------+
                                            │
                                            ▼
+-----------------------------------------------------------------------------------+
| LAYER 6: REPLAYABLE EXECUTION FRAMEWORK                                           |
|  - Model Revision Engine • Predictor Error Delta • Sandboxed Replayable Loop      |
+-----------------------------------------------------------------------------------+
```

### Layer Details

#### Layer 1: Capability Fabric
* **System Tool Registry**: Dynamic enumeration of available tools, execution requirements, and capabilities (`KMS`, `LongHorizonPlanner`, `CodeSandbox`, `GoogleDrive`).
* **Local SLM Gating**: On-device 0.5B-2B parameter small language model (`LocalSLMClassifier`) performing pre-tokenization triage, zero-token filtering, and noise rejection before invoking cloud LLM reasoning paths.
* **Optical & Activity Bursting**: Continuous sensory streamer (`SensorStreamer`) sampling frame/audio feeds with movement entropy filters.

#### Layer 2: Anamnesis Memory System
* **Tri-Tier Storage**:
  * **Fast Tier (RAM/IndexedDB Cache)**: Sensory buffers, recent conversation turns, high-volatility telemetry (<10s decay).
  * **Medium Tier (Firestore/LocalStorage)**: Contextual preferences, active task graphs, dynamic posture levels (1h - 30d decay).
  * **Slow Tier (Merkle DAG)**: Grounding identity, core operator axioms, permanent cryptographic blocks (permanent).
* **Fact-Index Schema**: Structured key-value store with explicit authority scoring (`alphaAuthority`) and decay coefficients.

#### Layer 3: Evidence & Lineage Layer
* **Merkle DAG Blockchain**: Every reasoning pass, sensory observation, and tool invocation produces a content-addressed block with `parentHash`, `merkleRoot`, and `cryptoSignature`.
* **Tamper Evidence**: Re-verifies linear state lineage using SHA-256 block chains to prevent phantom state injection or historical manipulation.

#### Layer 4: Epistemic Reasoning Layer
* **Epistemic Vector Specification**:
  * $\kappa$ (Kappa - Subjective Confidence) $[0..1]$
  * $\alpha$ (Alpha - Source Authority) $[0..1]$
  * $\sigma$ (Sigma - Stability / Persistence) $[0..1]$
  * $\upsilon$ (Upsilon - Volatility / Variance) $[0..1]$
  * $c$ (c - Contradiction Score) $[0..1]$
* **World Model Tensor Structure**:
  1. **Entity Tensor ($T_{Entity}$)**: $N \times d$ feature vectors capturing state, category, and timescale.
  2. **Relationship Tensor ($T_{Relationship}$)**: $N \times N$ directed adjacency matrix with causal probabilities $P(Target \mid Source)$.
  3. **Temporal Tensor ($T_{Temporal}$)**: Velocity vectors $[\frac{df}{dt}]$, trajectories, and historical error deltas.
  4. **Uncertainty Tensor ($T_{Uncertainty}$)**: Entropy, volatility moving averages, and surprise vulnerabilities.

#### Layer 5: Contradiction & Governance Engine
* **Uncertainty-Weighted Assertion Mapping (UWAM)**: Extracts formal claim pairs $(C_i, C_j)$ and evaluates semantic contradiction metrics.
* **Capability-Based Access Control (CBAC)**: Granular token-based authorization map checking tool execution against current Posture Level (`DEFAULT`, `ELEVATED`, `STRICT`, `AIR_GAPPED`).

#### Layer 6: Replayable Execution Framework
* **Model Revision Engine**: Compares prior model predictions against observed outputs after every execution pass:
  $$\delta = 1.0 - \text{JaccardSimilarity}(Y_{observed}, Y_{predicted})$$
  Dynamically revises $T_{Entity}$, $T_{Rel}$, $T_{Temp}$, and $T_{Uncertainty}$.
* **Active Inquiry Generation**: Automatically spawns background learning queries when error magnitude exceeds surprise threshold ($\delta > 0.45$).

---

## 3. Continuous Cognitive Runtime Performance Targets

| Parameter | Operational Specification | Target / Constraint |
|---|---|---|
| **Loop Frequency** | Continuous sensory streaming | 100 ms - 500 ms frame cycle |
| **Local SLM Latency** | Edge triage & gating pass | < 35 ms |
| **Cloud Pass Latency** | Full UWAM + Epistemic Pass | < 1200 ms |
| **Heap Memory Floor** | Browser V8 heap footprint | < 180 MB |
| **Error Tolerance** | Prediction Error Delta ($\delta$) threshold | Baseline Target < 0.15 |
| **Merkle Validation** | Hash chain verification pass | < 5 ms per 100 blocks |

---

## 4. End-to-End Execution Flow Sequence

```
[ Operator Input / Sensory Stream ]
                │
                ▼
      ┌──────────────────┐
      │ Local SLM Gate   │ ──(Noise / Low Entropy)──► [ Zero-Token Drop ]
      └────────┬─────────┘
               │ (High Signal)
               ▼
   ┌──────────────────────┐
   │ World Model Predict  │ ──► Generates Prior Prediction Vector Y_pred
   └───────────┬──────────┘
               │
               ▼
   ┌──────────────────────┐
   │  Gemini AI Pass &    │ ──► Generates Candidate Action & UWAM Claims
   │  Epistemic Synthesis │
   └───────────┬──────────┘
               │
               ▼
   ┌──────────────────────┐
   │ Contradiction & CBAC │ ──(Policy Violation)──► [ Governor Block / Halt ]
   │    Governor Check    │
   └───────────┬──────────┘
               │ (Authorized)
               ▼
   ┌──────────────────────┐
   │ Tool Execution &     │ ──► Executes Action + Appends Merkle DAG Block
   │  Side-Effect Commit  │
   └───────────┬──────────┘
               │
               ▼
   ┌──────────────────────┐
   │ Model Revision Engine│ ──► Calculates δ = ||Y_obs - Y_pred||
   └───────────┬──────────┘    Revises T_Entity, T_Rel, T_Temp, T_Uncertainty
               │
               ▼
   [ State Revision Receipt Logged & UI Synchronized ]
```

---

## 5. Temporal Evidence Integration & Postdiction-Inspired Processing

> **Disclaimer & Engineering Context:**  
> This mechanism is an engineering abstraction inspired by neuroscience research (specifically perception postdiction and temporal integration loops) and is **NOT** a claim that Versa possesses human consciousness or human-like perception.

### 5.1 Core Principle & Axiom 5
```
PROVISIONAL OBSERVATION ≠ FINAL INTERPRETATION
Axiom 5: Provisional Interpretation ≠ Committed Belief
```
An observation is stored immediately upon sensory ingress, but its semantic interpretation remains provisional when temporal context is incomplete.

### 5.2 Observation State Categories
1. **Observed**: Raw, un-calibrated sensory description (IMMUTABLE).
2. **Inferred**: Preliminary, provisional interpretation assigned at ingress.
3. **Integrated**: Synthesized interpretation refined across an active temporal window.
4. **Committed**: Accepted belief committed into durable World Model Tensors ($T_{Entity}, T_{Rel}$) and Merkle DAG.

### 5.3 Postdiction Revision Sequence
When observation $A$ arrives at $t_1$, followed by $B$ at $t_2$ and $C$ at $t_3$:
- The original sensory record of $A$ ("Detected arm movement") is preserved immutably.
- The derived interpretation of $A$ is postdictively updated ("Likely object-retrieval action").
- Replayable lineage (`InterpretationLineage`) is stored in Anamnesis memory and bound to SHA-256 Merkle nodes.

### 5.4 Error Classification Matrix
Temporal integration explicitly distinguishes normal postdictive refinement from true model failure:
1. `NORMAL_TEMPORAL_INTEGRATION`: Subsequent frames clarify earlier ambiguous action.
2. `GENUINE_PREDICTION_ERROR`: Substantial physical divergence from predicted trajectory ($\delta > 0.35$).
3. `CONTRADICTORY_EVIDENCE`: Logical conflict between sensory modalities.
4. `SENSOR_NOISE`: High variance, low feature energy dropped by Local SLM Gate.
5. `MISSING_CONTEXT`: Window closed prematurely without sufficient depth.
6. `MODEL_HALLUCINATION`: Divergence unsupported by features or authority.

---

## 6. Summary & Verification

This architecture specification provides a complete, production-grade formal contract for VERSA AI Sentinel v2.0, establishing state preservation, epistemic governance, self-correcting predictive world model dynamics, and temporal evidence postdiction integration.
