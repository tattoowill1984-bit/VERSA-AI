import { ImmutableEventLedger } from './ledger.js';
import { RegistryRepository } from './registry.js';

export class SubstrateEvaluationHarness {
  public static runFullEvaluation(
    ledger: ImmutableEventLedger,
    registry: RegistryRepository
  ): {
    eval_status: 'SUCCESS' | 'FAILED';
    merkle_dag_integrity: 'VALID' | 'CORRUPTED';
    registered_prompts: Record<string, string | null>;
    total_artifacts_evaluated: number;
    audit_timestamp: number;
  } {
    console.log('[EVAL HARNESS] Initiating full substrate replay and cryptographic audit...');

    // 1. Verify Complete Merkle DAG Cryptographic Integrity
    const dagResult = ledger.verifyDagIntegrity();
    const dagValid = dagResult.isValid;

    // 2. Check Registry Prompts and Version Hashes
    const plannerSpec = registry.get('planner_prompt', 'v2.1.0');
    const adtSpec = registry.get('adt_compiler_prompt', 'v3.0.0');
    const coreSpec = registry.get('versa_core_system_prompt', 'v2.5.0');

    const specsValid =
      plannerSpec !== undefined &&
      adtSpec !== undefined &&
      coreSpec !== undefined &&
      registry.verifyIntegrity('planner_prompt', 'v2.1.0') &&
      registry.verifyIntegrity('adt_compiler_prompt', 'v3.0.0');

    const status = dagValid && specsValid ? 'SUCCESS' : 'FAILED';

    return {
      eval_status: status,
      merkle_dag_integrity: dagValid ? 'VALID' : 'CORRUPTED',
      registered_prompts: {
        planner: plannerSpec ? plannerSpec.content_hash : null,
        adt_compiler: adtSpec ? adtSpec.content_hash : null,
        versa_core: coreSpec ? coreSpec.content_hash : null,
      },
      total_artifacts_evaluated: ledger.getLength(),
      audit_timestamp: Date.now(),
    };
  }
}
