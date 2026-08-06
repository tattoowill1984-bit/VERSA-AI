import React, { useState, useEffect } from 'react';
import { Camera, Eye, EyeOff, Mic, MicOff, Volume2, VolumeX, Activity, RefreshCw } from 'lucide-react';
import { PostureLevel, RuntimeTelemetry } from '../types.js';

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
    captureFrame: () => { mimeType: string; data: string } | null;
    attachStreamToVideo: () => void;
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

  // Continuous Auto-Observation loop (Tick every 10s if active)
  useEffect(() => {
    if (!cameraStream.cameraActive || !cameraStream.autoObserve) return;

    const interval = setInterval(() => {
      const frame = cameraStream.captureFrame();
      if (frame) {
        onCaptureFrame(frame);
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [cameraStream.cameraActive, cameraStream.autoObserve, cameraStream, onCaptureFrame]);

  const handleManualCapture = () => {
    const frame = cameraStream.captureFrame();
    if (frame) {
      onCaptureFrame(frame);
    } else {
      alert('Camera frame capture failed. Please ensure camera permissions are allowed.');
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-4">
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

      {/* Live Camera Feed Container */}
      {cameraStream.cameraActive && (
        <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-cyan-300 flex items-center gap-2">
              <Camera className="w-4 h-4 text-cyan-400 animate-pulse" /> Live Optical Feed (Situational Awareness)
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => cameraStream.setAutoObserve((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono border transition-all ${
                  cameraStream.autoObserve
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                Auto-Observe (10s): {cameraStream.autoObserve ? 'ON' : 'OFF'}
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

          <div className="relative aspect-video max-w-md mx-auto rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shadow-inner">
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
            <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-950/80 text-[10px] font-mono text-cyan-400 border border-slate-800 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              LIVE SENSORY STREAM
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

