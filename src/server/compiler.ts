import { ArtifactType, ContradictionReport, TypedIRClaim } from '../types.js';
import { ImmutableEventLedger } from './ledger.js';

export class ReasoningCompiler {
  public static compileDagToIR(ledger: ImmutableEventLedger): TypedIRClaim[] {
    const compiledIR: TypedIRClaim[] = [];
    for (const node of ledger.getAllNodes()) {
      const art = node.artifact;
      if (
        art.artifact_type === ArtifactType.TOOL_RESULT ||
        art.artifact_type === ArtifactType.DERIVED_CLAIM ||
        art.artifact_type === ArtifactType.MEMORY_FACT ||
        art.artifact_type === ArtifactType.OBSERVATION
      ) {
        compiledIR.push({
          claim_id: art.artifact_id,
          artifact_type: art.artifact_type,
          causal_parents: art.parent_ids,
          payload: art.payload,
          metrics: art.metrics,
        });
      }
    }
    return compiledIR;
  }

  public static analyzeContradictions(irClaims: TypedIRClaim[]): ContradictionReport[] {
    const contradictions: ContradictionReport[] = [];

    for (const claim of irClaims) {
      const m = claim.metrics;

      // Rule A: Unfounded high confidence (high confidence > 0.85 with low evidence grounding < 0.50)
      if (m.confidence > 0.85 && m.evidence_strength < 0.50) {
        contradictions.push({
          code: 'UNFOUNDED_HIGH_CONFIDENCE',
          claim_id: claim.claim_id,
          detail: `Confidence (${m.confidence.toFixed(2)}) exceeds evidence grounding (${m.evidence_strength.toFixed(2)}) for claim ${claim.claim_id}.`,
          timestamp: Date.now(),
        });
      }

      // Rule B: Authority-Uncertainty Paradox (high uncertainty > 0.60 paired with high authority > 0.80)
      if (m.uncertainty > 0.60 && m.authority > 0.80) {
        contradictions.push({
          code: 'AUTHORITY_UNCERTAINTY_PARADOX',
          claim_id: claim.claim_id,
          detail: `High uncertainty (${m.uncertainty.toFixed(2)}) conflicts with high authority rating (${m.authority.toFixed(2)}) for claim ${claim.claim_id}.`,
          timestamp: Date.now(),
        });
      }

      // Rule C: High Novelty without evidence check
      if (m.novelty > 0.90 && m.evidence_strength < 0.40) {
        contradictions.push({
          code: 'UNGROUNDED_NOVELTY_ALERT',
          claim_id: claim.claim_id,
          detail: `High divergence/novelty (${m.novelty.toFixed(2)}) lacks empirical grounding (${m.evidence_strength.toFixed(2)}).`,
          timestamp: Date.now(),
        });
      }
    }

    return contradictions;
  }
}

