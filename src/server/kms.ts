import crypto from 'node:crypto';

export class ProductionKMS {
  private activeKid: string;
  private keyStore: Map<string, Buffer>;
  private auditLog: Array<{ timestamp: number; action: string; details: string }>;

  constructor() {
    this.activeKid = 'kid-2026-q3-001';
    this.keyStore = new Map();
    
    const secret = process.env.GABBY_HMAC_SECRET || process.env.VERSA_HMAC_SECRET;
    if (!secret) {
      if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true' || process.env.VITEST_WORKER_ID) {
        // Safe test key for automated unit test suites only
        this.keyStore.set(this.activeKid, Buffer.from('test_suite_hmac_secret_key_environment_only_2026', 'utf-8'));
      } else {
        throw new Error('[FATAL KMS SECURITY ERROR] No HMAC secret configured! You MUST configure GABBY_HMAC_SECRET or VERSA_HMAC_SECRET environment variable.');
      }
    } else {
      this.keyStore.set(this.activeKid, Buffer.from(secret, 'utf-8'));
    }
    this.auditLog = [];

    this.logEvent('KMS_INIT', `Key manager initialized with active KID: ${this.activeKid}`);
  }

  private logEvent(action: string, details: string) {
    const event = {
      timestamp: Date.now() / 1000,
      action,
      details,
    };
    this.auditLog.push(event);
    console.log(`[KMS AUDIT] ${action}: ${details}`);
  }

  public getActiveKey(): { kid: string; secret: Buffer } {
    const secret = this.keyStore.get(this.activeKid);
    if (!secret) throw new Error(`Secret not found for active KID: ${this.activeKid}`);
    return { kid: this.activeKid, secret };
  }

  public rotateKey(newKid: string, newSecretStr: string): void {
    const oldKid = this.activeKid;
    this.keyStore.set(newKid, Buffer.from(newSecretStr, 'utf-8'));
    this.activeKid = newKid;
    this.logEvent('KEY_ROTATION', `Rotated active key from '${oldKid}' to '${newKid}'`);
  }

  public signPayload(kid: string, payload: string | Buffer): string {
    const key = this.keyStore.get(kid);
    if (!key) {
      this.logEvent('SIGN_FAILURE', `Unknown KID '${kid}' presented for signing.`);
      throw new Error(`Unknown KID: ${kid}`);
    }
    return crypto.createHmac('sha256', key).update(payload).digest('hex');
  }

  public verify(kid: string, payload: string | Buffer, signature: string): boolean {
    const key = this.keyStore.get(kid);
    if (!key) {
      this.logEvent('VERIFY_FAILURE', `Unknown KID '${kid}' presented for verification.`);
      return false;
    }
    const expected = crypto.createHmac('sha256', key).update(payload).digest('hex');
    const isValid = crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
    if (!isValid) {
      this.logEvent('VERIFY_FAILURE', `Signature mismatch for KID '${kid}'`);
    }
    return isValid;
  }

  public getAuditLog() {
    return [...this.auditLog];
  }
}

export const SYSTEM_KMS = new ProductionKMS();
