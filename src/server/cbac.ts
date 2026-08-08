import crypto from 'node:crypto';
import { CapabilityToken, PermissionNamespace, PostureLevel } from '../types.js';
import { ProductionKMS } from './kms.js';
import { SYSTEM_GOVERNOR } from './governor.js';

export interface VisualPresenceEnvelope {
  cameraActive: boolean;
  operatorFaceDetected: boolean;
  confidenceScore?: number;
  lastFrameTimestamp?: number;
}

export class CapabilityGuard {
  private kms: ProductionKMS;
  private invocationCounts: Map<string, number>;

  constructor(kms: ProductionKMS) {
    this.kms = kms;
    this.invocationCounts = new Map();
  }

  public getCanonicalBytes(token: Omit<CapabilityToken, 'signature'>): Buffer {
    const sortedNs = [...token.allowed_namespaces].sort();
    const data = `${token.token_id}:${token.issuer}:${token.granted_to}:${sortedNs.join(',')}:${token.max_invocations}:${token.expires_at}`;
    return Buffer.from(data, 'utf-8');
  }

  public mintToken(
    grantedTo: string,
    namespaces: PermissionNamespace[],
    maxInvocations: number = 10,
    ttlSeconds: number = 3600
  ): CapabilityToken {
    const tokenId = `cap-${crypto.randomUUID().slice(0, 8)}`;
    const expiresAt = (Date.now() / 1000) + ttlSeconds;
    const { kid } = this.kms.getActiveKey();

    const unsignedToken: Omit<CapabilityToken, 'signature'> = {
      token_id: tokenId,
      issuer: kid,
      granted_to: grantedTo,
      allowed_namespaces: namespaces,
      max_invocations: maxInvocations,
      expires_at: expiresAt,
    };

    const canonical = this.getCanonicalBytes(unsignedToken);
    const signature = this.kms.signPayload(kid, canonical);

    return {
      ...unsignedToken,
      signature,
    };
  }

  public authorize(
    token: CapabilityToken,
    requiredNamespace: PermissionNamespace,
    options?: {
      visualPresence?: VisualPresenceEnvelope;
      requireVisualPresence?: boolean;
    }
  ): { authorized: boolean; reason?: string; elevatedStonewall?: boolean } {
    // 1. Cryptographic signature check
    const unsignedToken: Omit<CapabilityToken, 'signature'> = {
      token_id: token.token_id,
      issuer: token.issuer,
      granted_to: token.granted_to,
      allowed_namespaces: token.allowed_namespaces,
      max_invocations: token.max_invocations,
      expires_at: token.expires_at,
    };

    const canonical = this.getCanonicalBytes(unsignedToken);
    if (!this.kms.verify(token.issuer, canonical, token.signature)) {
      console.error(`[SECURITY ALERT] Invalid capability token signature: ${token.token_id}`);
      return { authorized: false, reason: 'Invalid cryptographic signature' };
    }

    // 2. Expiration check
    if ((Date.now() / 1000) > token.expires_at) {
      console.error(`[SECURITY ALERT] Capability token expired: ${token.token_id}`);
      return { authorized: false, reason: 'Token expired' };
    }

    // 3. Namespace inclusion check
    if (!token.allowed_namespaces.includes(requiredNamespace)) {
      console.error(`[SECURITY ALERT] Namespace '${requiredNamespace}' not granted in token ${token.token_id}`);
      return { authorized: false, reason: `Namespace '${requiredNamespace}' not granted` };
    }

    // 4. VISUAL PRESENCE CAPABILITY GUARD (Preventing Remote Hijacking)
    const isSensitiveNamespace =
      requiredNamespace === PermissionNamespace.EXECUTE_TOOL ||
      requiredNamespace === PermissionNamespace.WRITE_MEMORY ||
      requiredNamespace === PermissionNamespace.NETWORK_OUTBOUND;

    if (options?.requireVisualPresence || isSensitiveNamespace) {
      const envelope = options?.visualPresence;
      const isVerified = envelope && envelope.cameraActive && envelope.operatorFaceDetected;

      if (!isVerified) {
        console.warn(`[VISUAL SESSION SECURITY ALERT] Remote hijacking defense triggered. Operator face missing in continuous stream for namespace '${requiredNamespace}'. Elevating to STONEWALL posture.`);
        SYSTEM_GOVERNOR.setPosture(PostureLevel.STONEWALL);
        SYSTEM_GOVERNOR.recordBurnLog(
          `Unanchored execution attempt without operator visual presence for namespace ${requiredNamespace}`,
          'cbac_capability_guard_visual_anchor',
          'Camera inactive or operator face not recognized in active optical envelope',
          'Require active operator visual face anchor before executing privileged commands.'
        );
        return {
          authorized: false,
          reason: `[SECURITY ALERT: VISUAL_PRESENCE_FAIL] Operator face anchor not recognized in continuous camera stream. Action blocked to prevent remote hijacking. System elevated to STONEWALL posture.`,
          elevatedStonewall: true,
        };
      }
    }

    // 5. Invocation limit check
    const currentUsage = this.invocationCounts.get(token.token_id) || 0;
    if (currentUsage >= token.max_invocations) {
      console.error(`[SECURITY ALERT] Invocation quota exceeded for token: ${token.token_id}`);
      return { authorized: false, reason: 'Invocation quota exceeded' };
    }

    this.invocationCounts.set(token.token_id, currentUsage + 1);
    return { authorized: true };
  }

  public getUsage(tokenId: string): number {
    return this.invocationCounts.get(tokenId) || 0;
  }
}

