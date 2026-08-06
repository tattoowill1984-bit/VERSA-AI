export interface LocalSLMAnalysisResult {
  shouldDispatchToGemini: boolean;
  reason: string;
  motionEnergy: number;
  audioEnergy: number;
  tokensSavedEstimate: number;
  filteredFrameCount: number;
  classifiedTags: string[];
}

export interface TokenConservationConfig {
  downsampleResolution: '320x240' | '480x360' | '640x480';
  jpegQuality: number; // 0.3 to 0.9
  staticGatingIntervalMs: number; // 5000ms to 30000ms
  enableLocalSLMGating: boolean;
  contextTruncationMaxTurns: number;
  motionThreshold: number; // 0 to 100%
  audioThreshold: number;  // 0 to 100%
}

export class LocalSLMClassifier {
  private totalFilteredFrames = 0;
  private cumulativeTokensSaved = 0;

  private config: TokenConservationConfig = {
    downsampleResolution: '320x240',
    jpegQuality: 0.60,
    staticGatingIntervalMs: 10000,
    enableLocalSLMGating: true,
    contextTruncationMaxTurns: 6,
    motionThreshold: 12,
    audioThreshold: 15,
  };

  constructor(initialConfig?: Partial<TokenConservationConfig>) {
    if (initialConfig) {
      this.config = { ...this.config, ...initialConfig };
    }
  }

  public getConfig(): TokenConservationConfig {
    return { ...this.config };
  }

  public updateConfig(newConfig: Partial<TokenConservationConfig>) {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Evaluates whether a continuous sensory frame requires full Gemini reasoning
   * or if it can be handled/filtered on-device by the Local SLM heuristic.
   */
  public evaluateFrame(
    motionEnergy: number,
    audioEnergy: number,
    manualTriggerOverride = false
  ): LocalSLMAnalysisResult {
    const tags: string[] = [];

    if (manualTriggerOverride) {
      tags.push('MANUAL_USER_TRIGGER');
      return {
        shouldDispatchToGemini: true,
        reason: 'User explicitly requested manual observation / prompt execution.',
        motionEnergy,
        audioEnergy,
        tokensSavedEstimate: 0,
        filteredFrameCount: this.totalFilteredFrames,
        classifiedTags: tags,
      };
    }

    if (!this.config.enableLocalSLMGating) {
      tags.push('SLM_GATING_DISABLED');
      return {
        shouldDispatchToGemini: true,
        reason: 'Local SLM gating disabled. Dispatching frame directly to Gemini.',
        motionEnergy,
        audioEnergy,
        tokensSavedEstimate: 0,
        filteredFrameCount: this.totalFilteredFrames,
        classifiedTags: tags,
      };
    }

    const hasSignificantMotion = motionEnergy >= this.config.motionThreshold;
    const hasSignificantAudio = audioEnergy >= this.config.audioThreshold;

    if (hasSignificantMotion) tags.push('HIGH_VISUAL_MOTION');
    if (hasSignificantAudio) tags.push('AUDIO_SPIKE_DETECTED');

    if (hasSignificantMotion || hasSignificantAudio) {
      return {
        shouldDispatchToGemini: true,
        reason: `Local SLM classifier detected active sensory trigger [Motion: ${motionEnergy}%, Audio: ${audioEnergy}%]. Routing to Gemini.`,
        motionEnergy,
        audioEnergy,
        tokensSavedEstimate: 0,
        filteredFrameCount: this.totalFilteredFrames,
        classifiedTags: tags,
      };
    }

    // Otherwise, gate frame client-side (0 tokens used!)
    this.totalFilteredFrames += 1;
    // Standard vision frame payload = ~258 to 1000 image tokens.
    const tokensSavedForThisFrame = 300;
    this.cumulativeTokensSaved += tokensSavedForThisFrame;
    tags.push('ON_DEVICE_GATED');

    return {
      shouldDispatchToGemini: false,
      reason: `Local SLM classified static environment [Motion: ${motionEnergy}%, Audio: ${audioEnergy}%]. Suppressed payload to prevent token exhaustion.`,
      motionEnergy,
      audioEnergy,
      tokensSavedEstimate: tokensSavedForThisFrame,
      filteredFrameCount: this.totalFilteredFrames,
      classifiedTags: tags,
    };
  }

  public getStats() {
    return {
      totalFilteredFrames: this.totalFilteredFrames,
      cumulativeTokensSaved: this.cumulativeTokensSaved,
    };
  }

  public resetStats() {
    this.totalFilteredFrames = 0;
    this.cumulativeTokensSaved = 0;
  }
}

export const SYSTEM_LOCAL_SLM_CLASSIFIER = new LocalSLMClassifier();
