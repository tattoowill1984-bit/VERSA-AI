import { describe, it, expect, beforeEach } from 'vitest';
import { ProductionKMS } from '../server/kms.js';
import { CapabilityGuard } from '../server/cbac.js';
import { PermissionNamespace, PostureLevel, CapabilityToken } from '../types.js';
import { AutonomousToolRegistry } from '../server/autonomousTools.js';
import { SYSTEM_GOVERNOR } from '../server/governor.js';

describe('VERSA Security Hardening & Boundary Test Suite', () => {
  let kms: ProductionKMS;
  let guard: CapabilityGuard;

  beforeEach(() => {
    process.env.GABBY_HMAC_SECRET = 'test_secret_key_security_suite_2026';
    kms = new ProductionKMS();
    guard = new CapabilityGuard(kms);
    SYSTEM_GOVERNOR.setPosture(PostureLevel.NORMAL);
  });

  it('KMS fails closed when no HMAC secret is configured in non-test mode', () => {
    delete process.env.GABBY_HMAC_SECRET;
    delete process.env.VERSA_HMAC_SECRET;
    const prevEnv = process.env.NODE_ENV;
    delete process.env.NODE_ENV;
    delete process.env.VITEST;
    delete process.env.VITEST_WORKER_ID;

    expect(() => new ProductionKMS()).toThrow(/FATAL KMS SECURITY ERROR/);

    // Restore test env
    process.env.NODE_ENV = prevEnv;
    process.env.VITEST = 'true';
    process.env.GABBY_HMAC_SECRET = 'test_secret_key_security_suite_2026';
  });

  it('CapabilityGuard accepts valid signed capability tokens for granted namespace', () => {
    const token = guard.mintToken('user-123', [PermissionNamespace.READ_MEMORY], 5, 3600);
    const auth = guard.authorize(token, PermissionNamespace.READ_MEMORY);
    expect(auth.authorized).toBe(true);
  });

  it('CapabilityGuard rejects forged / tampered capability tokens', () => {
    const token = guard.mintToken('user-123', [PermissionNamespace.READ_MEMORY], 5, 3600);
    const tamperedToken: CapabilityToken = {
      ...token,
      signature: token.signature.replace(/[0-9a-f]/, 'a'), // Alter signature
    };
    const auth = guard.authorize(tamperedToken, PermissionNamespace.READ_MEMORY);
    expect(auth.authorized).toBe(false);
    expect(auth.reason).toContain('Invalid cryptographic signature');
  });

  it('CapabilityGuard rejects expired capability tokens', () => {
    const expiredToken = guard.mintToken('user-123', [PermissionNamespace.READ_MEMORY], 5, -10); // TTL -10s
    const auth = guard.authorize(expiredToken, PermissionNamespace.READ_MEMORY);
    expect(auth.authorized).toBe(false);
    expect(auth.reason).toContain('Token expired');
  });

  it('CapabilityGuard enforces namespace boundary', () => {
    const token = guard.mintToken('user-123', [PermissionNamespace.READ_MEMORY], 5, 3600);
    const auth = guard.authorize(token, PermissionNamespace.ADMIN_GOVERNANCE);
    expect(auth.authorized).toBe(false);
    expect(auth.reason).toContain("Namespace 'admin:governance' not granted");
  });

  it('CapabilityGuard elevates to STONEWALL if required visual presence is missing for sensitive namespaces', () => {
    const token = guard.mintToken('user-123', [PermissionNamespace.EXECUTE_TOOL], 5, 3600);
    const auth = guard.authorize(token, PermissionNamespace.EXECUTE_TOOL, {
      requireVisualPresence: true,
      visualPresence: { cameraActive: false, operatorFaceDetected: false },
    });
    expect(auth.authorized).toBe(false);
    expect(auth.elevatedStonewall).toBe(true);
    expect(SYSTEM_GOVERNOR.getPosture()).toBe(PostureLevel.STONEWALL);
  });

  it('Code sandbox and logic solver tools return safe, non-misleading outputs', async () => {
    const registry = new AutonomousToolRegistry();

    // Math calculation
    const mathCall = await registry.executeTool('code_sandbox', { expression: '2 + 3 * 4' });
    expect(mathCall.output).toContain('Computed Result: 14');

    // Code static check
    const codeCall = await registry.executeTool('code_sandbox', { code: 'console.log("hello");' });
    expect(codeCall.output).toContain('CODE SANDBOX EXECUTION');

    // Logic solver labeling
    const logicCall = await registry.executeTool('math_prover', { problem: 'All men are mortal' });
    expect(logicCall.output).toContain('HEURISTIC LOGIC EVALUATOR');
    expect(logicCall.output).not.toContain('100% formal certainty');
    expect(logicCall.output).not.toContain('Q.E.D.');
  });
});
