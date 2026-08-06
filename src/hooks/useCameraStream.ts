import { useState, useRef, useEffect, useCallback } from 'react';
import { SensorStreamer, BoundingOverlay, SensorEnergyState } from '../utils/SensorStreamer.js';

export function useCameraStream() {
  const [cameraActive, setCameraActive] = useState(false);
  const [autoObserve, setAutoObserve] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  // Function to capture the current frame as base64 JPEG
  const captureFrame = useCallback((): { mimeType: string; data: string } | null => {
    if (!streamRef.current || !cameraActive) return null;

    // Create offscreen canvas if videoRef canvas isn't attached
    const canvas = canvasRef.current || document.createElement('canvas');
    const video = videoRef.current;

    let width = 640;
    let height = 480;

    if (video && video.videoWidth && video.videoHeight) {
      width = video.videoWidth;
      height = video.videoHeight;
    }

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (video && video.readyState >= 2) {
      ctx.drawImage(video, 0, 0, width, height);
    } else if (streamRef.current) {
      try {
        const track = streamRef.current.getVideoTracks()[0];
        if (track && 'ImageCapture' in window) {
          // Handled asynchronously if needed
        }
      } catch (e) {
        console.warn('ImageCapture fallback error:', e);
      }
      if (video) ctx.drawImage(video, 0, 0, width, height);
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const match = dataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (match) {
      return {
        mimeType: match[1],
        data: match[2],
      };
    }

    return null;
  }, [cameraActive]);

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
  };
}

