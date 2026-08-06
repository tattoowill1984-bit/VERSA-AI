import React, { useEffect, useState } from 'react';
import { Header } from './components/Header.js';
import { FrontDoorChat } from './components/FrontDoorChat.js';
import { SpineVisualizer } from './components/SpineVisualizer.js';
import { MerkleDagInspector } from './components/MerkleDagInspector.js';
import { EpistemicInspector } from './components/EpistemicInspector.js';
import { GovernancePanel } from './components/GovernancePanel.js';
import { MemoryVaultInspector } from './components/MemoryVaultInspector.js';
import { ContinuousSensoryPanel } from './components/ContinuousSensoryPanel.js';
import { BurnLogEntry, CommitReceipt, MerkleNode, PostureLevel, QuarantinedBranch, VersaExecutionResult } from './types.js';
import { useCameraStream } from './hooks/useCameraStream.js';

export default function App() {
  const [activeTab, setActiveTab] = useState<'chat' | 'spine' | 'dag' | 'epistemic' | 'governance' | 'memory'>('chat');
  const [posture, setPosture] = useState<PostureLevel>(PostureLevel.NORMAL);
  const [activeKid, setActiveKid] = useState<string>('kid-2026-q3-001');
  const [ledgerNodes, setLedgerNodes] = useState<MerkleNode[]>([]);
  const [executionHistory, setExecutionHistory] = useState<VersaExecutionResult[]>([]);
  const [isExecuting, setIsExecuting] = useState(false);

  const cameraStream = useCameraStream();

  const [burnLog, setBurnLog] = useState<BurnLogEntry[]>([]);
  const [quarantine, setQuarantine] = useState<QuarantinedBranch[]>([]);
  const [commitReceipts, setCommitReceipts] = useState<CommitReceipt[]>([]);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/versa/status');
      if (res.ok) {
        const data = await res.json();
        setPosture(data.posture);
        setActiveKid(data.activeKid);
      }
    } catch (e) {
      console.error('Failed to fetch status:', e);
    }
  };

  const fetchLedger = async () => {
    try {
      const res = await fetch('/api/versa/ledger');
      if (res.ok) {
        const data = await res.json();
        setLedgerNodes(data.nodes || []);
      }
    } catch (e) {
      console.error('Failed to fetch ledger:', e);
    }
  };

  const fetchGovernance = async () => {
    try {
      const res = await fetch('/api/versa/governance');
      if (res.ok) {
        const data = await res.json();
        setPosture(data.posture);
        setBurnLog(data.burnLog || []);
        setQuarantine(data.quarantine || []);
        setCommitReceipts(data.commitReceipts || []);
      }
    } catch (e) {
      console.error('Failed to fetch governance:', e);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchLedger();
    fetchGovernance();
  }, []);

  const handleExecutePrompt = async (
    promptText: string,
    options?: { imageData?: { mimeType: string; data: string }; modality?: 'text' | 'vision' | 'audio' }
  ): Promise<VersaExecutionResult | null> => {
    setIsExecuting(true);
    try {
      const res = await fetch('/api/versa/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: promptText,
          imageData: options?.imageData,
          modality: options?.modality,
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.details || errData.error || 'Execution failed');
      }

      const result: VersaExecutionResult = await res.json();
      setExecutionHistory((prev) => [result, ...prev]);

      // Refresh status & ledger
      await fetchStatus();
      await fetchLedger();
      await fetchGovernance();

      return result;
    } catch (err: any) {
      console.error('Task execution error:', err);
      return null;
    } finally {
      setIsExecuting(false);
    }
  };

  const handleUpdatePosture = async (level: PostureLevel) => {
    try {
      const res = await fetch('/api/versa/posture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level }),
      });
      if (res.ok) {
        const data = await res.json();
        setPosture(data.newPosture);
      }
    } catch (e) {
      console.error('Failed to update posture:', e);
    }
  };

  const handleRotateKmsKey = async () => {
    try {
      const res = await fetch('/api/versa/kms/rotate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveKid(data.activeKid);
        await fetchGovernance();
      }
    } catch (e) {
      console.error('Failed to rotate KMS key:', e);
    }
  };

  const handleRunEvaluation = async () => {
    const res = await fetch('/api/versa/evaluate', { method: 'POST' });
    return await res.json();
  };

  const handleVerifyDagIntegrity = async () => {
    const res = await fetch('/api/versa/ledger/verify');
    return await res.json();
  };

  const handleTraceLineage = async (artifactId: string) => {
    const res = await fetch(`/api/versa/ledger/lineage/${artifactId}`);
    return await res.json();
  };

  const lastExecution = executionHistory[0] || null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-200">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        posture={posture}
        activeKid={activeKid}
        ledgerLength={ledgerNodes.length}
        onRefreshStatus={() => {
          fetchStatus();
          fetchLedger();
          fetchGovernance();
        }}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {activeTab === 'chat' && (
          <div className="space-y-6">
            <ContinuousSensoryPanel
              posture={posture}
              cameraStream={cameraStream}
              onCaptureFrame={(imageData) => {
                handleExecutePrompt('Optical Frame Observation: Continuous situational awareness tick. Describe environment.', {
                  imageData,
                  modality: 'vision',
                });
              }}
            />
            <FrontDoorChat
              onExecutePrompt={handleExecutePrompt}
              isExecuting={isExecuting}
              history={executionHistory}
              cameraStream={cameraStream}
            />
          </div>
        )}

        {activeTab === 'spine' && <SpineVisualizer lastExecution={lastExecution} />}

        {activeTab === 'dag' && (
          <MerkleDagInspector
            nodes={ledgerNodes}
            onVerifyIntegrity={handleVerifyDagIntegrity}
            onTraceLineage={handleTraceLineage}
            onRefreshLedger={fetchLedger}
          />
        )}

        {activeTab === 'epistemic' && <EpistemicInspector lastExecution={lastExecution} />}

        {activeTab === 'governance' && (
          <GovernancePanel
            posture={posture}
            onUpdatePosture={handleUpdatePosture}
            onRotateKmsKey={handleRotateKmsKey}
            onRunEvaluation={handleRunEvaluation}
            burnLog={burnLog}
            quarantine={quarantine}
            commitReceipts={commitReceipts}
          />
        )}

        {activeTab === 'memory' && <MemoryVaultInspector executionHistory={executionHistory} />}
      </main>
    </div>
  );
}
