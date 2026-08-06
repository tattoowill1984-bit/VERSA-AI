import crypto from 'node:crypto';
import { FormalArtifact, MerkleNode } from '../types.js';
import { ProductionKMS } from './kms.js';

export class ImmutableEventLedger {
  private kms: ProductionKMS;
  private ledger: MerkleNode[];
  private hashIndex: Map<string, MerkleNode>;
  private artifactIdToHash: Map<string, string>;

  constructor(kms: ProductionKMS) {
    this.kms = kms;
    this.ledger = [];
    this.hashIndex = new Map();
    this.artifactIdToHash = new Map();
  }

  public computeMerkleHash(artifact: FormalArtifact, parentMerkleHashes: string[]): string {
    const canonicalObj = {
      artifact_id: artifact.artifact_id,
      type: artifact.artifact_type,
      payload: artifact.payload,
      metrics: artifact.metrics,
      parent_merkle_hashes: [...parentMerkleHashes].sort(),
    };
    const canonicalStr = JSON.stringify(canonicalObj);
    return crypto.createHash('sha256').update(canonicalStr, 'utf-8').digest('hex');
  }

  public getCanonicalBytes(merkleHash: string, kid: string, parentHashes: string[]): Buffer {
    const sortedParents = [...parentHashes].sort().join(',');
    const data = `${merkleHash}:${kid}:${sortedParents}`;
    return Buffer.from(data, 'utf-8');
  }

  public append(artifact: FormalArtifact): MerkleNode {
    const parentHashes: string[] = [];
    for (const pId of artifact.parent_ids) {
      const parentHash = this.artifactIdToHash.get(pId);
      if (!parentHash) {
        throw new Error(`[LEDGER ERROR] Missing parent artifact ID in ledger: ${pId}`);
      }
      parentHashes.push(parentHash);
    }

    const { kid } = this.kms.getActiveKey();
    const merkleHash = this.computeMerkleHash(artifact, parentHashes);
    const canonicalBytes = this.getCanonicalBytes(merkleHash, kid, parentHashes);
    const signature = this.kms.signPayload(kid, canonicalBytes);

    const node: MerkleNode = {
      artifact,
      parent_merkle_hashes: parentHashes,
      kid,
      hmac_signature: signature,
      merkle_hash: merkleHash,
    };

    this.ledger.push(node);
    this.hashIndex.set(merkleHash, node);
    this.artifactIdToHash.set(artifact.artifact_id, merkleHash);

    console.log(
      `[LEDGER APPEND] [${artifact.artifact_type}] '${artifact.artifact_id}' -> Merkle Hash: ${merkleHash.slice(0, 12)}...`
    );

    return node;
  }

  public verifyDagIntegrity(): { isValid: boolean; error?: string } {
    for (const node of this.ledger) {
      // 1. Recalculate Merkle Hash
      const recalculatedHash = this.computeMerkleHash(node.artifact, node.parent_merkle_hashes);
      if (recalculatedHash !== node.merkle_hash) {
        const err = `[INTEGRITY FAILURE] Node '${node.artifact.artifact_id}' Merkle hash mismatch!`;
        console.error(err);
        return { isValid: false, error: err };
      }

      // 2. Verify Cryptographic Signature
      const canonicalBytes = this.getCanonicalBytes(node.merkle_hash, node.kid, node.parent_merkle_hashes);
      if (!this.kms.verify(node.kid, canonicalBytes, node.hmac_signature)) {
        const err = `[INTEGRITY FAILURE] Node '${node.artifact.artifact_id}' signature failure!`;
        console.error(err);
        return { isValid: false, error: err };
      }

      // 3. Verify Parent Link Existence
      for (const pHash of node.parent_merkle_hashes) {
        if (!this.hashIndex.has(pHash)) {
          const err = `[INTEGRITY FAILURE] Parent Merkle hash '${pHash}' missing from index!`;
          console.error(err);
          return { isValid: false, error: err };
        }
      }
    }

    return { isValid: true };
  }

  public traceLineage(targetArtifactId: string): string[] {
    const visited: string[] = [];
    const queue: string[] = [targetArtifactId];

    while (queue.length > 0) {
      const currId = queue.shift()!;
      const mHash = this.artifactIdToHash.get(currId);
      if (mHash && this.hashIndex.has(mHash)) {
        const node = this.hashIndex.get(mHash)!;
        if (!visited.includes(currId)) {
          visited.push(currId);
        }
        for (const pHash of node.parent_merkle_hashes) {
          const pNode = this.hashIndex.get(pHash);
          if (pNode) {
            queue.push(pNode.artifact.artifact_id);
          }
        }
      }
    }

    return visited;
  }

  public getNodeByArtifactId(artifactId: string): MerkleNode | undefined {
    const mHash = this.artifactIdToHash.get(artifactId);
    return mHash ? this.hashIndex.get(mHash) : undefined;
  }

  public getAllNodes(): MerkleNode[] {
    return [...this.ledger];
  }

  public getLength(): number {
    return this.ledger.length;
  }
}
