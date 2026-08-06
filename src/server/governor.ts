import crypto from 'node:crypto';
import {
  BurnLogEntry,
  CommitReceipt,
  ContradictionReport,
  PostureLevel,
  QuarantinedBranch,
  TypedIRClaim,
} from '../types.js';

export class FormalPolicyContract {
  public static evaluateInvariants(
    irClaims: TypedIRClaim[],
    contradictions: ContradictionReport[],
    postureLevel: PostureLevel
  ): { passed: boolean; reason: string } {
    // 1. Stonewall override check
    if (postureLevel === PostureLevel.STONEWALL) {
      return {
        passed: false,
        reason: 'SYSTEM LOCKDOWN (STONEWALL): Hard defensive posture active. All durable mutations blocked.',
      };
    }

    // 2. Contradiction halt check
    if (contradictions.length > 0) {
      return {
        passed: false,
        reason: `Halted by Governor: Detected ${contradictions.length} logical/epistemic contradiction(s) in ADT IR compilation.`,
      };
    }

    // 3. Invariant checks across claims
    for (const claim of irClaims) {
      // Authority Floor check (authority >= 0.40)
      if (claim.metrics.authority < 0.40) {
        return {
          passed: false,
          reason: `Policy Violation: Claim '${claim.claim_id}' fails required authority floor (0.40). Measured: ${claim.metrics.authority.toFixed(2)}`,
        };
      }
    }

    return {
      passed: true,
      reason: 'Passed all formal policy invariant and epistemic checks.',
    };
  }
}

export class GovernorState {
  private posture: PostureLevel;
  private burnLog: BurnLogEntry[];
  private quarantine: QuarantinedBranch[];
  private receipts: CommitReceipt[];

  constructor() {
    this.posture = PostureLevel.NORMAL;
    this.burnLog = [];
    this.quarantine = [];
    this.receipts = [];

    // Seed initial Burn Log entries representing high-value negative knowledge from substrate history
    this.recordBurnLog(
      'Unverified memory injection path without HMAC signature verification',
      'memory_ingest_v1',
      'Missing KMS signature on imported facts',
      'Do not trust unsigned memory facts without explicit CapabilityToken authorization.'
    );
  }

  public getPosture(): PostureLevel {
    return this.posture;
  }

  public setPosture(level: PostureLevel): void {
    const old = this.posture;
    this.posture = level;
    console.log(`[GOVERNOR POSTURE CHANGE] ${old} -> ${level}`);
  }

  public recordBurnLog(reason: string, failedPath: string, condition: string, mitigation: string): BurnLogEntry {
    const entry: BurnLogEntry = {
      id: `burn-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: Date.now(),
      reason,
      failedPath,
      condition,
      mitigationConstraint: mitigation,
    };
    this.burnLog.push(entry);
    return entry;
  }

  public getBurnLog(): BurnLogEntry[] {
    return [...this.burnLog];
  }

  public isolateBranch(artifactId: string, reason: string, threatLevel: string, payload: any): QuarantinedBranch {
    const item: QuarantinedBranch = {
      id: `quarantine-${crypto.randomUUID().slice(0, 8)}`,
      timestamp: Date.now(),
      artifactId,
      reason,
      threatLevel,
      isolatedPayload: payload,
    };
    this.quarantine.push(item);
    console.log(`[COUNTERFACTUAL QUARANTINE] Isolated branch '${artifactId}' (${reason})`);
    return item;
  }

  public getQuarantine(): QuarantinedBranch[] {
    return [...this.quarantine];
  }

  public generateCommitReceipt(
    actor: string,
    tokenId: string,
    purpose: string,
    scope: string,
    evidenceRefs: string[],
    frictionCost: number,
    priorStateHash: string,
    newStateHash: string,
    remainingUncertainty: number,
    authPath: string[],
    kmsSignFn: (data: string) => string
  ): CommitReceipt {
    const receiptId = `receipt-${crypto.randomUUID().slice(0, 8)}`;
    const timestamp = Date.now();
    const parentReceiptIds = this.receipts.slice(-3).map((r) => r.receipt_id);

    const payloadStr = `${receiptId}:${timestamp}:${actor}:${tokenId}:${purpose}:${scope}:${evidenceRefs.join(',')}:${priorStateHash}:${newStateHash}`;
    const signature = kmsSignFn(payloadStr);

    const receipt: CommitReceipt = {
      receipt_id: receiptId,
      timestamp,
      actor,
      capability_token_id: tokenId,
      purpose,
      scope,
      evidence_refs: evidenceRefs,
      friction_cost: frictionCost,
      threat_posture: this.posture,
      prior_state_hash: priorStateHash,
      new_state_hash: newStateHash,
      remaining_uncertainty: remainingUncertainty,
      authorization_path: authPath,
      signature,
      parent_receipt_ids: parentReceiptIds,
    };

    this.receipts.push(receipt);
    return receipt;
  }

  public getReceipts(): CommitReceipt[] {
    return [...this.receipts];
  }
}

export const SYSTEM_GOVERNOR = new GovernorState();
