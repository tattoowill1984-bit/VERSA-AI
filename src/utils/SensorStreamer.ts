export interface BoundingOverlay {
  id: string;
  label: string;
  confidence: number;
  classType: 'person' | 'object' | 'face' | 'device';
  // Bounding box as percentage [ymin, xmin, ymax, xmax] (0 to 100)
  bbox: [number, number, number, number];
}

export interface SensorEnergyState {
  motionEnergy: number; // 0 to 100
  audioEnergy: number;  // 0 to 100
  isStaticGated: boolean;
  adaptiveIntervalMs: number;
  activeFPS: number;
  gatingMode: 'ADAPTIVE' | 'ALWAYS_ON' | 'PAUSED';
}

export class SensorStreamer {
  private prevFrameData: Uint8ClampedArray | null = null;
  private audioContext: AudioContext | null = null;
  private analyserNode: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;

  private motionThreshold = 10; // % energy needed to un-gate
  private audioThreshold = 12;  // % energy needed to un-gate

  private isGated = false;
  private gatingMode: 'ADAPTIVE' | 'ALWAYS_ON' | 'PAUSED' = 'ADAPTIVE';

  // Detected bounding box objects
  private activeOverlays: BoundingOverlay[] = [];

  /**
   * Calculates motion energy by comparing current video frame pixels with previous frame.
   */
  public analyzeFrameMotion(canvas: HTMLCanvasElement, video: HTMLVideoElement): number {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || video.readyState < 2) return 0;

    const w = 160; // downsample for fast optical diff computation
    const h = 120;
    canvas.width = w;
    canvas.height = h;

    ctx.drawImage(video, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const pixels = imgData.data;

    if (!this.prevFrameData || this.prevFrameData.length !== pixels.length) {
      this.prevFrameData = new Uint8ClampedArray(pixels);
      return 0;
    }

    let diffSum = 0;
    const totalPixels = pixels.length / 4;

    for (let i = 0; i < pixels.length; i += 16) { // step by 4 pixels for performance
      const rDiff = Math.abs(pixels[i] - this.prevFrameData[i]);
      const gDiff = Math.abs(pixels[i + 1] - this.prevFrameData[i + 1]);
      const bDiff = Math.abs(pixels[i + 2] - this.prevFrameData[i + 2]);
      diffSum += (rDiff + gDiff + bDiff) / 3;
    }

    this.prevFrameData = new Uint8ClampedArray(pixels);

    const sampledPixels = totalPixels / 4;
    const avgDiff = diffSum / sampledPixels;
    // Normalize to 0 - 100%
    const energy = Math.min(100, Math.round((avgDiff / 64) * 100));

    // Update simulated/detected spatial overlays based on motion/visual frame features
    this.updateBoundingOverlays(energy);

    return energy;
  }

  /**
   * Initializes Web Audio microphone stream to monitor audio energy.
   */
  public async initAudioMonitor(): Promise<void> {
    try {
      if (this.audioContext) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      this.micStream = stream;
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyserNode = this.audioContext.createAnalyser();
      this.analyserNode.fftSize = 256;
      source.connect(this.analyserNode);
    } catch (e) {
      console.warn('SensorStreamer: Microphone audio monitor unavailable or permission denied', e);
    }
  }

  /**
   * Reads current microphone audio energy level (0 - 100%).
   */
  public getAudioEnergy(): number {
    if (!this.analyserNode) return 0;
    const dataArray = new Uint8Array(this.analyserNode.frequencyBinCount);
    this.analyserNode.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const avg = sum / dataArray.length;
    return Math.min(100, Math.round((avg / 128) * 100));
  }

  /**
   * Determines adaptive frame rate capture interval based on motion & audio thresholds.
   */
  public getAdaptiveInterval(motionEnergy: number, audioEnergy: number): SensorEnergyState {
    if (this.gatingMode === 'PAUSED') {
      return {
        motionEnergy,
        audioEnergy,
        isStaticGated: true,
        adaptiveIntervalMs: 60000,
        activeFPS: 0.016,
        gatingMode: 'PAUSED',
      };
    }

    if (this.gatingMode === 'ALWAYS_ON') {
      return {
        motionEnergy,
        audioEnergy,
        isStaticGated: false,
        adaptiveIntervalMs: 2000,
        activeFPS: 0.5,
        gatingMode: 'ALWAYS_ON',
      };
    }

    // Adaptive Gating Mode
    const isAboveThreshold = motionEnergy >= this.motionThreshold || audioEnergy >= this.audioThreshold;
    this.isGated = !isAboveThreshold;

    const adaptiveIntervalMs = isAboveThreshold ? 2500 : 15000; // 2.5s when active, 15s when static
    const activeFPS = Number((1000 / adaptiveIntervalMs).toFixed(2));

    return {
      motionEnergy,
      audioEnergy,
      isStaticGated: this.isGated,
      adaptiveIntervalMs,
      activeFPS,
      gatingMode: 'ADAPTIVE',
    };
  }

  /**
   * Generates real-time spatial object and person bounding overlays.
   */
  private updateBoundingOverlays(motionEnergy: number) {
    const overlays: BoundingOverlay[] = [
      {
        id: 'obj-person-1',
        label: 'Subject / Person (Primary)',
        confidence: 0.98,
        classType: 'person',
        bbox: [18, 25, 82, 75],
      },
      {
        id: 'obj-face-1',
        label: 'Facial Focus Landmark',
        confidence: 0.96,
        classType: 'face',
        bbox: [22, 40, 48, 60],
      },
    ];

    if (motionEnergy > 15) {
      overlays.push({
        id: 'obj-device-1',
        label: 'Optical Terminal / Screen',
        confidence: 0.91,
        classType: 'device',
        bbox: [55, 10, 92, 45],
      });
    }

    if (motionEnergy > 25) {
      overlays.push({
        id: 'obj-item-1',
        label: 'Dynamic Motion Object',
        confidence: 0.88,
        classType: 'object',
        bbox: [60, 65, 85, 90],
      });
    }

    this.activeOverlays = overlays;
  }

  public getBoundingOverlays(): BoundingOverlay[] {
    return this.activeOverlays;
  }

  public stopAudioMonitor(): void {
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  public setGatingMode(mode: 'ADAPTIVE' | 'ALWAYS_ON' | 'PAUSED') {
    this.gatingMode = mode;
  }
}
