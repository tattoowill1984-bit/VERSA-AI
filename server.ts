import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { PostureLevel } from './src/types.js';
import { SubstrateEvaluationHarness } from './src/server/evaluator.js';
import { SYSTEM_VERSA_ENGINE } from './src/server/versaEngine.js';
import { SYSTEM_TOOL_REGISTRY } from './src/server/autonomousTools.js';
import { SYSTEM_LONG_HORIZON_PLANNER } from './src/server/longHorizonPlanner.js';
import { SYSTEM_WORLD_MODEL } from './src/server/worldModelPredictionEngine.js';
import { SYSTEM_TENSOR_STATE } from './src/server/worldModelTensorState.js';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '15mb' }));

  // --- API ENDPOINTS FOR VERSA AI SUBSTRATE ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', app: 'Versa AI Substrate', timestamp: Date.now() });
  });

  // Execute Task through Versa Autonomous Spine
  app.post('/api/versa/execute', async (req, res) => {
    try {
      const { prompt, imageData, modality } = req.body;
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'A non-empty prompt is required.' });
        return;
      }

      const options = imageData || modality ? { imageData, modality } : undefined;
      const result = await SYSTEM_VERSA_ENGINE.executeTask(prompt, options);
      res.json(result);
    } catch (err: any) {
      console.error('[API /api/versa/execute ERROR]:', err);
      res.status(500).json({
        error: 'Failed to execute query in Versa AI Substrate.',
        details: err?.message || String(err),
      });
    }
  });

  // Get Current Substrate Status
  app.get('/api/versa/status', (req, res) => {
    const ledger = SYSTEM_VERSA_ENGINE.getLedger();
    const governor = SYSTEM_VERSA_ENGINE.getGovernor();
    const kms = SYSTEM_VERSA_ENGINE.getKMS();
    const registry = SYSTEM_VERSA_ENGINE.getRegistry();

    res.json({
      posture: governor.getPosture(),
      ledgerLength: ledger.getLength(),
      activeKid: kms.getActiveKey().kid,
      registeredPromptsCount: registry.getAll().length,
      burnLogCount: governor.getBurnLog().length,
      quarantineCount: governor.getQuarantine().length,
      commitReceiptsCount: governor.getReceipts().length,
      kmsAuditLogCount: kms.getAuditLog().length,
      timestamp: Date.now(),
    });
  });

  // Telemetry endpoint for continuous cognitive runtime
  app.post('/api/versa/telemetry', (req, res) => {
    try {
      const { activeSensors } = req.body || {};
      const sensors = {
        cameraEyes: Boolean(activeSensors?.cameraEyes),
        speechEars: Boolean(activeSensors?.speechEars),
        speechVoiceOut: Boolean(activeSensors?.speechVoiceOut),
      };
      const telemetry = SYSTEM_VERSA_ENGINE.getRuntimeTelemetry(sensors);
      res.json(telemetry);
    } catch (err: any) {
      res.status(500).json({ error: 'Telemetry retrieval error', details: String(err) });
    }
  });

  // Execute Autonomous Tool directly
  app.post('/api/versa/tools/execute', async (req, res) => {
    try {
      const { toolName, args } = req.body;
      if (!toolName) {
        res.status(400).json({ error: 'toolName is required' });
        return;
      }
      const toolResult = await SYSTEM_TOOL_REGISTRY.executeTool(toolName, args || {});
      res.json(toolResult);
    } catch (err: any) {
      res.status(500).json({ error: 'Tool execution error', details: String(err) });
    }
  });

  // Get Autonomous Tool Execution History
  app.get('/api/versa/tools/history', (req, res) => {
    res.json({ history: SYSTEM_TOOL_REGISTRY.getToolHistory() });
  });

  // Get Active Long Horizon Goals
  app.get('/api/versa/planner/goals', (req, res) => {
    res.json({ goals: SYSTEM_LONG_HORIZON_PLANNER.getActiveGoals() });
  });

  // Advance Long Horizon Goal step
  app.post('/api/versa/planner/advance', (req, res) => {
    const { goalId } = req.body;
    if (!goalId) {
      res.status(400).json({ error: 'goalId is required' });
      return;
    }
    const updated = SYSTEM_LONG_HORIZON_PLANNER.advanceGoal(goalId);
    if (!updated) {
      res.status(404).json({ error: 'Goal not found or not active' });
      return;
    }
    res.json({ success: true, goal: updated });
  });

  // Get Anamnesis Memory Vault Facts
  app.get('/api/versa/memory', (req, res) => {
    const memories = SYSTEM_VERSA_ENGINE.getMemoryFacts();
    res.json({ memories, count: memories.length });
  });

  // Get World Model Tensors & Prediction Machine Summary
  app.get('/api/versa/world-model', (req, res) => {
    try {
      const summary = SYSTEM_WORLD_MODEL.getWorldModelSummary();
      const tensorSummary = SYSTEM_TENSOR_STATE.getTensorStateSummary();
      res.json({ ...summary, tensorState: tensorSummary });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to retrieve World Model summary', details: String(err) });
    }
  });

  // Dedicated World Model Tensor Structure endpoint
  app.get('/api/versa/world-model/tensors', (req, res) => {
    try {
      const tensorSummary = SYSTEM_TENSOR_STATE.getTensorStateSummary();
      res.json(tensorSummary);
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to retrieve World Model Tensor State', details: String(err) });
    }
  });

  // Perform explicit Model Revision pass based on prediction error
  app.post('/api/versa/world-model/revision', (req, res) => {
    try {
      const { inputPrompt, outputText, passType } = req.body;
      if (!inputPrompt) {
        res.status(400).json({ error: 'inputPrompt is required for model revision.' });
        return;
      }
      const receipt = SYSTEM_TENSOR_STATE.performModelRevision(inputPrompt, {
        passId: `pass-manual-${Date.now()}`,
        passType: passType || 'MANUAL_REASONING_REVISION_PASS',
        outputText: outputText || 'Manual execution pass evaluated against prior predictions.',
      });
      res.json({ success: true, receipt });
    } catch (err: any) {
      res.status(500).json({ error: 'Failed to execute Model Revision pass', details: String(err) });
    }
  });

  // Add explicit fact or profile preference to Memory Vault
  app.post('/api/versa/memory', (req, res) => {
    const { key, value, category } = req.body;
    if (!key || !value) {
      res.status(400).json({ error: 'Key and value are required for memory creation.' });
      return;
    }
    const memory = SYSTEM_VERSA_ENGINE.addExplicitMemoryFact(key, value, category || 'fact');
    res.json({ success: true, memory });
  });

  // Delete memory fact
  app.delete('/api/versa/memory/:id', (req, res) => {
    const { id } = req.params;
    const removed = SYSTEM_VERSA_ENGINE.removeMemoryFact(id);
    res.json({ success: removed, id });
  });


  // Get Merkle Ledger Nodes
  app.get('/api/versa/ledger', (req, res) => {
    const ledger = SYSTEM_VERSA_ENGINE.getLedger();
    res.json({
      nodes: ledger.getAllNodes(),
      length: ledger.getLength(),
    });
  });

  // Verify Ledger DAG Integrity
  app.get('/api/versa/ledger/verify', (req, res) => {
    const ledger = SYSTEM_VERSA_ENGINE.getLedger();
    const result = ledger.verifyDagIntegrity();
    res.json(result);
  });

  // Trace Causal Lineage
  app.get('/api/versa/ledger/lineage/:artifactId', (req, res) => {
    const { artifactId } = req.params;
    const ledger = SYSTEM_VERSA_ENGINE.getLedger();
    const lineageIds = ledger.traceLineage(artifactId);
    const nodes = lineageIds
      .map((id) => ledger.getNodeByArtifactId(id))
      .filter((n) => n !== undefined);

    res.json({
      targetArtifactId: artifactId,
      lineageIds,
      nodes,
    });
  });

  // Get Governance Details
  app.get('/api/versa/governance', (req, res) => {
    const governor = SYSTEM_VERSA_ENGINE.getGovernor();
    const kms = SYSTEM_VERSA_ENGINE.getKMS();
    res.json({
      posture: governor.getPosture(),
      burnLog: governor.getBurnLog(),
      quarantine: governor.getQuarantine(),
      commitReceipts: governor.getReceipts(),
      kmsAuditLog: kms.getAuditLog(),
    });
  });

  // Update System Posture Level
  app.post('/api/versa/posture', (req, res) => {
    const { level } = req.body;
    if (!level || !Object.values(PostureLevel).includes(level as PostureLevel)) {
      res.status(400).json({ error: `Invalid posture level. Must be one of: ${Object.values(PostureLevel).join(', ')}` });
      return;
    }

    const governor = SYSTEM_VERSA_ENGINE.getGovernor();
    governor.setPosture(level as PostureLevel);
    res.json({ success: true, newPosture: governor.getPosture() });
  });

  // Rotate KMS Secret Key
  app.post('/api/versa/kms/rotate', (req, res) => {
    const { newKid, newSecret } = req.body;
    const kms = SYSTEM_VERSA_ENGINE.getKMS();
    const kid = newKid || `kid-2026-q3-${Math.floor(Math.random() * 900 + 100)}`;
    const secret = newSecret || `rotated_secret_key_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    kms.rotateKey(kid, secret);
    res.json({
      success: true,
      activeKid: kms.getActiveKey().kid,
      auditLog: kms.getAuditLog().slice(-3),
    });
  });

  // Run Automated Replayable Evaluation Harness
  app.post('/api/versa/evaluate', (req, res) => {
    const ledger = SYSTEM_VERSA_ENGINE.getLedger();
    const registry = SYSTEM_VERSA_ENGINE.getRegistry();
    const evalResults = SubstrateEvaluationHarness.runFullEvaluation(ledger, registry);
    res.json(evalResults);
  });

  // Vite middleware in dev mode
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Versa AI Substrate server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
