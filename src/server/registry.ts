import crypto from 'node:crypto';
import { VersionedArtifactSpec } from '../types.js';

export class RegistryRepository {
  private registry: Map<string, VersionedArtifactSpec>;

  constructor() {
    this.registry = new Map();
    this.bootstrapDefaults();
  }

  private bootstrapDefaults() {
    this.register(
      'planner_prompt',
      'v2.1.0',
      'Execute decomposition strategy on target domain with intent alignment and epistemic validation.'
    );
    this.register(
      'adt_compiler_prompt',
      'v3.0.0',
      'Synthesize input IR claims, flag contradictions, output resolution and grounding score.'
    );
    this.register(
      'governor_schema',
      'v1.0.0',
      'Enforce strict empirical bounds on authority and evidence strength. Zero tolerance for ungrounded claims.'
    );
    this.register(
      'versa_core_system_prompt',
      'v2.5.0',
      'You are Versa AI, an autonomous, persistent, governed cognitive machine. Truth before confidence. You admit when you do not know. Remember without obeying. Keep paddling.'
    );
  }

  public register(artifactId: string, version: string, content: string): VersionedArtifactSpec {
    const contentHash = crypto.createHash('sha256').update(content, 'utf-8').digest('hex');
    const spec: VersionedArtifactSpec = {
      artifact_id: artifactId,
      version,
      content,
      content_hash: contentHash,
    };
    const key = `${artifactId}:${version}`;
    this.registry.set(key, spec);
    console.log(`[REGISTRY] Registered '${key}' (SHA256: ${contentHash.slice(0, 12)})`);
    return spec;
  }

  public get(artifactId: string, version: string): VersionedArtifactSpec | undefined {
    return this.registry.get(`${artifactId}:${version}`);
  }

  public getAll(): VersionedArtifactSpec[] {
    return Array.from(this.registry.values());
  }

  public verifyIntegrity(artifactId: string, version: string): boolean {
    const spec = this.get(artifactId, version);
    if (!spec) return false;
    const computedHash = crypto.createHash('sha256').update(spec.content, 'utf-8').digest('hex');
    return computedHash === spec.content_hash;
  }
}

export const SYSTEM_REGISTRY = new RegistryRepository();
