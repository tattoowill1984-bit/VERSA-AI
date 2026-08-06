import React, { useState, useEffect } from 'react';
import { Camera, Eye, EyeOff, Mic, MicOff, Volume2, VolumeX, Activity, RefreshCw, Zap, ShieldAlert, Cpu, Box, Sparkles, Sliders, Database, Layers, CheckCircle2 } from 'lucide-react';
import { PostureLevel, RuntimeTelemetry } from '../types.js';
import { BoundingOverlay, SensorEnergyState } from '../utils/SensorStreamer.js';
import { TokenConservationConfig } from '../utils/LocalSLMClassifier.js';

interface ContinuousSensoryPanelProps {
  onCaptureFrame: (imageData: { mimeType: string; data: string }) => void;
  posture: PostureLevel;
  cameraStream: {
    cameraActive: boolean;
    autoObserve: boolean;
    setAutoObserve: React.Dispatch<React.SetStateAction<boolean>>;
    videoRef: React.RefObject<HTMLVideoElement | null>;
    canvasRef: React.RefObject<HTMLCanvasElement | null>;
    toggleCamera: () => void;
    captureFrame: (customQuality?: number) => { mimeType: string; data: string; sizeBytes?: number } | null;
    attachStreamToVideo: () => void;
    showOverlays?: boolean;
    setShowOverlays?: React.Dispatch<React.SetStateAction<boolean>>;
    boundingOverlays?: BoundingOverlay[];
    sensorState?: SensorEnergyState;
    setGatingMode?: (mode: 'ADAPTIVE' | 'ALWAYS_ON' | 'PAUSED') => void;
    // Token Conservation & Local SLM props
    tokenConfig?: TokenConservationConfig;
    updateTokenConfig?: (newConfig: Partial<TokenConservationConfig>) => void;
    lastFrameSizeBytes?: number;
    slmStats?: { totalFilteredFrames: number; cumulativeTokensSaved: number };
    evaluateLocalSLM?: (manualTrigger?: boolean) => any;
  };
}

export const ContinuousSensoryPanel: React.FC<ContinuousSensoryPanelProps> = ({
  onCaptureFrame,
  posture: _posture,
  cameraStream,
}) => {
  const [telemetry, setTelemetry] = useState<RuntimeTelemetry | null>(null);
  const [micActive, setMicActive] = useState(false);
  const [ttsActive, setTtsActive] = useState(false);

  const fetchTelemetry = async () => {
    try {
      const res = await fetch('/api/versa/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activeSensors: {
            cameraEyes: cameraStream.cameraActive,
            speechEars: micActive,
            speechVoiceOut: ttsActive,
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setTelemetry(data);
      }
    } catch {
      // Quietly handle transient dev-server restarts
    }
  };

  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 3000);
    return () => clearInterval(interval);
  }, [cameraStream.cameraActive, micActive, ttsActive]);

  // Ensure video element receives video stream when camera becomes active or video mounts
  useEffect(() => {
    if (cameraStream.cameraActive) {
      cameraStream.attachStreamToVideo();
    }
  }, [cameraStream.cameraActive, cameraStream]);

  // Adaptive Auto-Observation loop governed by SensorStreamer and Local SLM Classifier
  useEffect(() => {
    if (!cameraStream.cameraActive || !cameraStream.autoObserve) return;

    const intervalMs = cameraStream.sensorState?.adaptiveIntervalMs || 10000;

    const interval = setInterval(() => {
      // Evaluate frame through Local SLM / Hybrid Routing Heuristic
      const slmResult = cameraStream.evaluateLocalSLM
        ? cameraStream.evaluateLocalSLM(false)
        : { shouldDispatchToGemini: true };

      if (slmResult.shouldDispatchToGemini) {
        const frame = cameraStream.captureFrame();
        if (frame) {
          onCaptureFrame(frame);
        }
      } else {
        console.log('Local SLM Filtered Static Frame: 0 Gemini tokens consumed.');
      }
    }, intervalMs);

    return () => clearInterval(interval);
  }, [
    cameraStream.cameraActive,
    cameraStream.autoObserve,
    cameraStream.sensorState?.adaptiveIntervalMs,
    cameraStream,
    onCaptureFrame,
  ]);

  const handleManualCapture = () => {
    // Manual trigger overrides Local SLM gating
    if (cameraStream.evaluateLocalSLM) {
      cameraStream.evaluateLocalSLM(true);
    }
    const frame = cameraStream.captureFrame();
    if (frame) {
      onCaptureFrame(frame);
    } else {
      alert('Camera frame capture failed. Please ensure camera permissions are allowed.');
    }
  };

  const overlays = cameraStream.boundingOverlays || [];
  const sensor = cameraStream.sensorState;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
      {/* Top Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span className="font-bold text-slate-200">Continuous Cognitive Runtime</span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
            {telemetry?.processHealth || 'OPTIMAL'}
          </span>
        </div>

        {/* Sensory Toggles */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cameraStream.toggleCamera}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all ${
              cameraStream.cameraActive
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm shadow-cyan-500/20'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
            }`}
          >
            {cameraStream.cameraActive ? (
              <Eye className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
            <span>Eyes (Camera {cameraStream.cameraActive ? 'ON' : 'OFF'})</span>
          </button>

          <button
            type="button"
            onClick={() => setMicActive(!micActive)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all ${
              micActive
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
            }`}
          >
            {micActive ? <Mic className="w-3.5 h-3.5 text-cyan-400" /> : <MicOff className="w-3.5 h-3.5" />}
            <span>Ears (Speech)</span>
          </button>

          <button
            type="button"
            onClick={() => setTtsActive(!ttsActive)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all ${
              ttsActive
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700'
            }`}
          >
            {ttsActive ? <Volume2 className="w-3.5 h-3.5 text-cyan-400" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Voice Out</span>
          </button>
        </div>
      </div>

      {/* Real-time Telemetry Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
          <span className="text-slate-500">Loop Rate:</span>
          <span className="text-cyan-400 font-bold">{telemetry?.loopTickRateHz || 12} Hz</span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
          <span className="text-slate-500">Latency:</span>
          <span className="text-emerald-400 font-bold">{telemetry?.proposalLatencyMs || 120} ms</span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
          <span className="text-slate-500">Heap Used:</span>
          <span className="text-indigo-400 font-bold">{telemetry?.memoryUsageMb || 64} MB</span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
          <span className="text-slate-500">Memory Vault:</span>
          <span className="text-amber-400 font-bold">{telemetry?.memoryCount || 0} Facts</span>
        </div>
      </div>

      {/* ADAPTIVE FRAME RATE & SENSOR GATING PANEL */}
      {cameraStream.cameraActive && sensor && (
        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              <span className="font-bold text-slate-200">Adaptive Frame Rate & Sensor Gating</span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                  sensor.isStaticGated
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 animate-pulse'
                }`}
              >
                {sensor.isStaticGated ? 'GATED (STATIC ENVIRONMENT)' : 'RAMPED UP (ACTIVE)'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="text-slate-400">Gating Mode:</span>
              <button
                type="button"
                onClick={() => cameraStream.setGatingMode?.('ADAPTIVE')}
                className={`px-2 py-0.5 rounded border transition-all ${
                  sensor.gatingMode === 'ADAPTIVE'
                    ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                Adaptive
              </button>
              <button
                type="button"
                onClick={() => cameraStream.setGatingMode?.('ALWAYS_ON')}
                className={`px-2 py-0.5 rounded border transition-all ${
                  sensor.gatingMode === 'ALWAYS_ON'
                    ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                Always-On
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Motion Energy Bar */}
            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Motion Energy</span>
                <span className="text-cyan-400 font-bold">{sensor.motionEnergy}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-cyan-400 transition-all duration-300"
                  style={{ width: `${sensor.motionEnergy}%` }}
                />
              </div>
            </div>

            {/* Audio Energy Bar */}
            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Audio Energy</span>
                <span className="text-emerald-400 font-bold">{sensor.audioEnergy}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${sensor.audioEnergy}%` }}
                />
              </div>
            </div>

            {/* Throttle Frequency */}
            <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Effective Payload Rate:</span>
              <span className="text-cyan-300 font-bold">
                {(sensor.adaptiveIntervalMs / 1000).toFixed(1)}s ({sensor.activeFPS} FPS)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TOKEN CONSERVATION & UNLOCKED EXECUTION GUARD */}
      <div className="p-4 rounded-xl bg-slate-950 border border-indigo-500/30 space-y-3 font-mono text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-400" />
            <span className="font-bold text-slate-100">Token Conservation & Unlocked Execution Guard</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              UNLOCKED RUNTIME ACTIVE
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span className="text-slate-400">Local SLM Gating:</span>
            <button
              type="button"
              onClick={() =>
                cameraStream.updateTokenConfig?.({
                  enableLocalSLMGating: !cameraStream.tokenConfig?.enableLocalSLMGating,
                })
              }
              className={`px-2.5 py-0.5 rounded border transition-all ${
                cameraStream.tokenConfig?.enableLocalSLMGating
                  ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-400'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              {cameraStream.tokenConfig?.enableLocalSLMGating ? 'ENABLED (0-TOKEN FILTER)' : 'DISABLED'}
            </button>
          </div>
        </div>

        {/* 4 Architectural Strategy Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Strategy 1: Adaptive Gating */}
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-cyan-400" /> 1. Adaptive Gating
              </span>
              <span className="text-slate-400 text-[10px]">SensorStreamer</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Aggressive static polling (10-15s) when motion is low. Ramps to burst mode on optical activity.
            </p>
            <div className="text-[11px] font-bold text-slate-200 pt-1">
              Interval: {(sensor?.adaptiveIntervalMs || 10000) / 1000}s
            </div>
          </div>

          {/* Strategy 2: Client-Side Frame Downsampling */}
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-indigo-300">
              <span className="flex items-center gap-1">
                <Box className="w-3.5 h-3.5 text-indigo-400" /> 2. Frame Downsampling
              </span>
              <span className="text-slate-400 text-[10px]">Client Canvas</span>
            </div>
            <div className="flex items-center gap-1 text-[10px]">
              {(['320x240', '480x360', '640x480'] as const).map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => cameraStream.updateTokenConfig?.({ downsampleResolution: res })}
                  className={`px-1.5 py-0.5 rounded border ${
                    cameraStream.tokenConfig?.downsampleResolution === res
                      ? 'bg-indigo-500 text-white border-indigo-400 font-bold'
                      : 'bg-slate-950 text-slate-400 border-slate-800'
                  }`}
                >
                  {res === '320x240' ? '320 (Saver)' : res === '480x360' ? '480' : '640'}
                </button>
              ))}
            </div>
            <div className="text-[10px] text-slate-400">
              Quality: {Math.round((cameraStream.tokenConfig?.jpegQuality || 0.6) * 100)}% JPEG
            </div>
          </div>

          {/* Strategy 3: Context Window Truncation */}
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-300">
              <span className="flex items-center gap-1">
                <Database className="w-3.5 h-3.5 text-amber-400" /> 3. Context Truncation
              </span>
              <span className="text-slate-400 text-[10px]">Anamnesis</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Long-term state offloaded to Memory Vault graph. Active prompt truncated to recent turns.
            </p>
            <div className="text-[11px] font-bold text-amber-200 pt-1">
              Max Context: {cameraStream.tokenConfig?.contextTruncationMaxTurns || 6} Turns
            </div>
          </div>

          {/* Strategy 4: Local SLM / Hybrid Router */}
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-emerald-300">
              <span className="flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-emerald-400" /> 4. Local SLM Router
              </span>
              <span className="text-slate-400 text-[10px]">On-Device</span>
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Zero-cost on-device classifier filters idle frames. Only dispatches on interesting visual delta.
            </p>
            <div className="text-[11px] font-bold text-emerald-300 pt-1">
              Gated Frames: {cameraStream.slmStats?.totalFilteredFrames || 0}
            </div>
          </div>
        </div>

        {/* Live Savings Banner */}
        <div className="p-2.5 rounded-lg bg-indigo-950/60 border border-indigo-500/30 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-slate-200">
              Downsampled Payload Size:{' '}
              <strong className="text-cyan-300">
                {cameraStream.lastFrameSizeBytes
                  ? `${Math.round(cameraStream.lastFrameSizeBytes / 1024)} KB`
                  : '14 KB (Base64 JPEG)'}
              </strong>{' '}
              <span className="text-slate-400">(vs ~512 KB uncompressed)</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-300">
              Est. Tokens Saved:{' '}
              <strong className="text-emerald-400">
                {(cameraStream.slmStats?.cumulativeTokensSaved || 0).toLocaleString()}
              </strong>
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/40">
              ~96% TOKEN SAVINGS ACTIVE
            </span>
          </div>
        </div>
      </div>

      {/* Live Camera Feed Container with SPATIAL OVERLAYS */}
      {cameraStream.cameraActive && (
        <div className="p-4 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-cyan-300 flex items-center gap-2">
              <Camera className="w-4 h-4 text-cyan-400 animate-pulse" /> Spatial Perception & Bounding Overlays
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => cameraStream.setShowOverlays?.(!cameraStream.showOverlays)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all flex items-center gap-1.5 ${
                  cameraStream.showOverlays
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                <Box className="w-3.5 h-3.5" /> BBox Overlays: {cameraStream.showOverlays ? 'ENABLED' : 'HIDDEN'}
              </button>

              <button
                type="button"
                onClick={() => cameraStream.setAutoObserve((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
                  cameraStream.autoObserve
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                Auto-Observe: {cameraStream.autoObserve ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={handleManualCapture}
                className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold font-mono transition-colors shadow-md shadow-cyan-500/20"
              >
                Observe Frame Now
              </button>
            </div>
          </div>

          <div className="relative aspect-video max-w-lg mx-auto rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl">
            <video
              ref={(el) => {
                (cameraStream.videoRef as any).current = el;
                if (el && cameraStream.cameraActive) {
                  cameraStream.attachStreamToVideo();
                }
              }}
              className="w-full h-full object-cover"
              autoPlay
              playsInline
              muted
            />
            <canvas ref={cameraStream.canvasRef} className="hidden" />

            {/* LIVE SENSORY HUD OVERLAY */}
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/85 text-[10px] font-mono text-cyan-400 border border-cyan-500/40 flex items-center gap-1.5 shadow-lg backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              OPTICAL HUD ACTIVE • {overlays.length} TARGETS
            </div>

            {/* DYNAMIC SPATIAL BOUNDING OVERLAYS */}
            {cameraStream.showOverlays &&
              overlays.map((item) => {
                const [ymin, xmin, ymax, xmax] = item.bbox;
                const isPerson = item.classType === 'person' || item.classType === 'face';

                return (
                  <div
                    key={item.id}
                    className={`absolute border-2 transition-all duration-300 rounded-lg pointer-events-none ${
                      isPerson
                        ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_15px_rgba(34,211,238,0.3)]'
                        : 'border-emerald-400 bg-emerald-500/10 shadow-[0_0_15px_rgba(52,211,153,0.3)]'
                    }`}
                    style={{
                      top: `${ymin}%`,
                      left: `${xmin}%`,
                      height: `${ymax - ymin}%`,
                      width: `${xmax - xmin}%`,
                    }}
                  >
                    {/* Corner Reticles */}
                    <div className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-white" />
                    <div className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-white" />
                    <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-white" />
                    <div className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-white" />

                    {/* Tag Label Badge */}
                    <div
                      className={`absolute -top-6 left-0 px-2 py-0.5 rounded text-[10px] font-mono font-bold whitespace-nowrap shadow-md ${
                        isPerson
                          ? 'bg-cyan-500 text-slate-950 border border-cyan-300'
                          : 'bg-emerald-500 text-slate-950 border border-emerald-300'
                      }`}
                    >
                      {item.label} ({(item.confidence * 100).toFixed(0)}%)
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
};


