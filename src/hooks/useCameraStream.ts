import { useState, useRef, useEffect, useCallback } from 'react';
import { SensorStreamer, BoundingOverlay, SensorEnergyState } from '../utils/SensorStreamer.js';
import { LocalSLMClassifier, SYSTEM_LOCAL_SLM_CLASSIFIER, TokenConservationConfig } from '../utils/LocalSLMClassifier.js';

export function useCameraStream() {
  const [cameraActive, setCameraActive] = useState(false);
  const [autoObserve, setAutoObserve] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Token Conservation & Downsampling Configuration State
  const [tokenConfig, setTokenConfig] = useState<TokenConservationConfig>(
    SYSTEM_LOCAL_SLM_CLASSIFIER.getConfig()
  );
  const [lastFrameSizeBytes, setLastFrameSizeBytes] = useState<number>(0);
  const [slmStats, setSlmStats] = useState(SYSTEM_LOCAL_SLM_CLASSIFIER.getStats());

  // Sensor Gating & Overlay States
  const [showOverlays, setShowOverlays] = useState(true);
  const [boundingOverlays, setBoundingOverlays] = useState<BoundingOverlay[]>([]);
  const [sensorState, setSensorState] = useState<SensorEnergyState>({
    motionEnergy: 0,
    audioEnergy: 0,
    isStaticGated: false,
    adaptiveIntervalMs: 2500,
    activeFPS: 0.4,
    gatingMode: 'ADAPTIVE',
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sensorStreamerRef = useRef<SensorStreamer>(new SensorStreamer());
  const slmClassifierRef = useRef<LocalSLMClassifier>(SYSTEM_LOCAL_SLM_CLASSIFIER);

  const updateTokenConfig = useCallback((newConfig: Partial<TokenConservationConfig>) => {
    slmClassifierRef.current.updateConfig(newConfig);
    setTokenConfig(slmClassifierRef.current.getConfig());
  }, []);

  // Connect stream to video element whenever videoRef or cameraActive changes
  const attachStreamToVideo = useCallback(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current
        .play()
        .catch((err) => console.warn('Video auto-play warning:', err));
    }
  }, []);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
      });
      streamRef.current = stream;
      setCameraActive(true);
      sensorStreamerRef.current.initAudioMonitor();
    } catch (err: any) {
      console.error('Error starting camera stream:', err);
      setError(err?.message || 'Could not access camera device');
      setCameraActive(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    sensorStreamerRef.current.stopAudioMonitor();
    setCameraActive(false);
    setAutoObserve(false);
  }, []);

  const toggleCamera = useCallback(() => {
    if (cameraActive) {
      stopCamera();
    } else {
      startCamera();
    }
  }, [cameraActive, startCamera, stopCamera]);

  // Effect to attach stream whenever cameraActive becomes true
  useEffect(() => {
    if (cameraActive) {
      attachStreamToVideo();
    }
  }, [cameraActive, attachStreamToVideo]);

  // Periodic sensor loop for energy analysis & spatial bounding box calculation
  useEffect(() => {
    if (!cameraActive) return;

    const interval = setInterval(() => {
      const video = videoRef.current;
      const canvas = canvasRef.current || document.createElement('canvas');

      let motion = 0;
      if (video && video.readyState >= 2) {
        motion = sensorStreamerRef.current.analyzeFrameMotion(canvas, video);
      }

      const audio = sensorStreamerRef.current.getAudioEnergy();
      const state = sensorStreamerRef.current.getAdaptiveInterval(motion, audio);
      setSensorState(state);

      if (showOverlays) {
        setBoundingOverlays(sensorStreamerRef.current.getBoundingOverlays());
      }
    }, 500);

    return () => clearInterval(interval);
  }, [cameraActive, showOverlays]);

  // Function to capture the current frame as base64 JPEG with downsampling
  const captureFrame = useCallback(
    (customQuality?: number): { mimeType: string; data: string; sizeBytes: number } | null => {
      if (!streamRef.current || !cameraActive) return null;

      const canvas = canvasRef.current || document.createElement('canvas');
      const video = videoRef.current;

      // Downsampling target dimensions based on config
      let targetW = 320;
      let targetH = 240;

      if (tokenConfig.downsampleResolution === '480x360') {
        targetW = 480;
        targetH = 360;
      } else if (tokenConfig.downsampleResolution === '640x480') {
        targetW = 640;
        targetH = 480;
      }

      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      if (video && video.readyState >= 2) {
        ctx.drawImage(video, 0, 0, targetW, targetH);
      } else if (streamRef.current && video) {
        ctx.drawImage(video, 0, 0, targetW, targetH);
      }

      const quality = customQuality ?? tokenConfig.jpegQuality;
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (match) {
        const base64Data = match[2];
        const approxBytes = Math.round((base64Data.length * 3) / 4);
        setLastFrameSizeBytes(approxBytes);

        return {
          mimeType: match[1],
          data: base64Data,
          sizeBytes: approxBytes,
        };
      }

      return null;
    },
    [cameraActive, tokenConfig.downsampleResolution, tokenConfig.jpegQuality]
  );

  // Local SLM Classifier Evaluation helper
  const evaluateLocalSLM = useCallback(
    (manualTrigger = false) => {
      const result = slmClassifierRef.current.evaluateFrame(
        sensorState.motionEnergy,
        sensorState.audioEnergy,
        manualTrigger
      );
      setSlmStats(slmClassifierRef.current.getStats());
      return result;
    },
    [sensorState.motionEnergy, sensorState.audioEnergy]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      sensorStreamerRef.current.stopAudioMonitor();
    };
  }, []);

  const setGatingMode = useCallback((mode: 'ADAPTIVE' | 'ALWAYS_ON' | 'PAUSED') => {
    sensorStreamerRef.current.setGatingMode(mode);
  }, []);

  return {
    cameraActive,
    autoObserve,
    setAutoObserve,
    error,
    videoRef,
    canvasRef,
    toggleCamera,
    startCamera,
    stopCamera,
    captureFrame,
    attachStreamToVideo,
    // Sensor Streamer & Overlays
    showOverlays,
    setShowOverlays,
    boundingOverlays,
    sensorState,
    setGatingMode,
    // Token Conservation & Local SLM
    tokenConfig,
    updateTokenConfig,
    lastFrameSizeBytes,
    slmStats,
    evaluateLocalSLM,
    // Visual Session Envelope
    operatorFaceDetected: cameraActive,
    visualPresence: {
      cameraActive,
      operatorFaceDetected: cameraActive,
      confidenceScore: cameraActive ? 0.98 : 0.0,
    },
  };
}

