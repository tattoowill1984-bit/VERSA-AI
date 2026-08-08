import React, { useState, useRef, useEffect } from 'react';
import { Send, Cpu, ShieldCheck, CheckCircle2, ChevronDown, ChevronUp, AlertCircle, FileCode, ArrowRight, Zap, Sparkles, Image as ImageIcon, Mic, MicOff, Volume2, X, Eye, Bell, RefreshCw, Radio } from 'lucide-react';
import { VersaExecutionResult } from '../types.js';

interface ProactiveInsight {
  id: string;
  timestamp: number;
  triggerType: string;
  title: string;
  insightText: string;
  recommendedAction?: string;
  urgency: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  read: boolean;
}

interface FrontDoorChatProps {
  onExecutePrompt: (
    prompt: string,
    options?: { imageData?: { mimeType: string; data: string }; modality?: 'text' | 'vision' | 'audio' }
  ) => Promise<VersaExecutionResult | null>;
  isExecuting: boolean;
  history: VersaExecutionResult[];
  cameraStream?: {
    cameraActive: boolean;
    captureFrame: () => { mimeType: string; data: string } | null;
  };
}

export const FrontDoorChat: React.FC<FrontDoorChatProps> = ({
  onExecutePrompt,
  isExecuting,
  history,
  cameraStream,
}) => {
  const [inputPrompt, setInputPrompt] = useState('');
  const [expandedDetails, setExpandedDetails] = useState<Record<string, boolean>>({});
  const [attachedImage, setAttachedImage] = useState<{ mimeType: string; data: string; previewUrl: string } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Background Proactive Insights State
  const [proactiveInsights, setProactiveInsights] = useState<ProactiveInsight[]>([]);
  const [isProactivePolling, setIsProactivePolling] = useState(true);
  const [isManualPolling, setIsManualPolling] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const fetchProactiveInsights = async () => {
    try {
      const res = await fetch('/api/versa/proactive-insights');
      if (res.ok) {
        const data = await res.json();
        setProactiveInsights(data.insights || []);
        setIsProactivePolling(Boolean(data.isPolling));
      }
    } catch (e) {
      console.error('Proactive insights poll error:', e);
    }
  };

  useEffect(() => {
    fetchProactiveInsights();
    const interval = setInterval(() => {
      if (isProactivePolling) {
        fetchProactiveInsights();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [isProactivePolling]);

  const handleTriggerManualPoll = async () => {
    setIsManualPolling(true);
    try {
      await fetch('/api/versa/proactive-insights/poll', { method: 'POST' });
      await fetchProactiveInsights();
    } catch (e) {
      console.error('Manual poll error:', e);
    } finally {
      setIsManualPolling(false);
    }
  };

  const handleTogglePolling = async () => {
    try {
      const nextState = !isProactivePolling;
      await fetch('/api/versa/proactive-insights/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enable: nextState }),
      });
      setIsProactivePolling(nextState);
    } catch (e) {
      console.error('Toggle polling error:', e);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (history.length > 0 || isExecuting) {
      scrollToBottom();
    }
  }, [history.length, isExecuting]);

  const toggleDetails = (id: string) => {
    setExpandedDetails((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const match = result.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (match) {
        setAttachedImage({
          mimeType: match[1],
          data: match[2],
          previewUrl: result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceRecording = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech Recognition is not supported natively by this browser.');
      return;
    }

    if (isRecording) {
      setIsRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsRecording(true);
      recognition.onend = () => setIsRecording(false);
      recognition.onerror = () => setIsRecording(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputPrompt((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognition.start();
    } catch (e) {
      console.error('Speech recognition error:', e);
      setIsRecording(false);
    }
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputPrompt.trim() && !attachedImage && !cameraStream?.cameraActive) || isExecuting) return;

    let imageDataToSend = attachedImage
      ? { mimeType: attachedImage.mimeType, data: attachedImage.data }
      : undefined;

    // Automatically capture live optical frame if camera is active and user didn't attach custom file
    if (!imageDataToSend && cameraStream?.cameraActive) {
      const liveFrame = cameraStream.captureFrame();
      if (liveFrame) {
        imageDataToSend = liveFrame;
      }
    }

    const promptText = inputPrompt.trim() || 'Analyze live continuous optical stream frame observation.';
    const options = imageDataToSend
      ? { imageData: imageDataToSend, modality: 'vision' as const }
      : isRecording
      ? { modality: 'audio' as const }
      : undefined;

    setInputPrompt('');
    setAttachedImage(null);

    const result = await onExecutePrompt(promptText, options);

    if (result && ttsEnabled) {
      speakText(result.response);
    }
  };

  const handleChipClick = (promptText: string) => {
    setInputPrompt(promptText);
  };

  const quickPrompts = [
    "Decompose quantum physics fundamentals for a professor vs a 10-year-old child.",
    "Draft a resilient software architecture for an autonomous agent with Merkle DAG lineage.",
    "Analyze cognitive invariants, detect contradictions, and run full evaluation harness.",
    "Formulate a strategy to optimize multi-agent task execution without authority escalation.",
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col min-h-[calc(100vh-5rem)]">
      {/* Front Door Welcome Header with Emblem */}
      <div className="text-center mb-8 flex flex-col items-center">
        <div className="relative group mb-4">
          <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-indigo-500 via-cyan-500 to-purple-500 opacity-30 blur-md group-hover:opacity-60 transition duration-500" />
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-2xl overflow-hidden border-2 border-indigo-500/50 shadow-2xl bg-slate-950 flex items-center justify-center">
            <img
              src="/src/assets/images/versa_sentinel_logo_1786119279531.jpg"
              alt="VERSA AI Sentinel Emblem"
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono text-cyan-400 mb-3 shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span>VERSA AI SENTINEL</span>
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-slate-100 sm:text-4xl">
          REMEMBER WITHOUT OBEYING
        </h2>
        <p className="mt-2 text-xs font-mono text-indigo-400 uppercase tracking-widest">
          Observe • Evaluate • Protect • Guide
        </p>
        <p className="mt-2 text-sm text-slate-400 max-w-xl mx-auto">
          Versa AI is an autonomous, governed cognitive substrate. Truth before confidence. Admits when uncertain. Grounded in multi-timescale reality.
        </p>
      </div>

      {/* Suggested Prompt Chips */}
      {history.length === 0 && (
        <div className="mb-8">
          <p className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-3 text-center">
            Suggested Exploration Directives
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {quickPrompts.map((qp, idx) => (
              <button
                key={idx}
                onClick={() => handleChipClick(qp)}
                className="text-left p-3 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-cyan-500/40 hover:bg-slate-800/50 text-xs text-slate-300 transition-all flex items-start justify-between group"
              >
                <span className="line-clamp-2 pr-2">{qp}</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0 mt-0.5" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* AUTOMATED BACKGROUND PROACTIVE INSIGHTS ENGINE PANEL */}
      <div className="mb-8 bg-slate-950/90 border border-slate-800 rounded-2xl p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-cyan-400">
            <Radio className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span>AUTOMATED PROACTIVE INSIGHTS ENGINE</span>
            <span className="text-[10px] text-slate-500 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
              {isProactivePolling ? 'POLLING ACTIVE (2026)' : 'POLLING PAUSED'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTriggerManualPoll}
              disabled={isManualPolling}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 font-mono transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isManualPolling ? 'animate-spin' : ''}`} />
              <span>Poll Context</span>
            </button>

            <button
              onClick={handleTogglePolling}
              className={`px-2.5 py-1 rounded-lg border text-xs font-mono transition-colors ${
                isProactivePolling
                  ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300 hover:bg-emerald-900/50'
                  : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
              }`}
            >
              {isProactivePolling ? 'Loop: ON' : 'Loop: OFF'}
            </button>
          </div>
        </div>

        {/* Recent Insights List */}
        <div className="mt-3 space-y-2.5 max-h-56 overflow-y-auto pr-1">
          {proactiveInsights.length === 0 ? (
            <p className="text-xs font-mono text-slate-500 italic py-2">
              Polling background triggers... No urgent context alerts generated yet.
            </p>
          ) : (
            proactiveInsights.slice(0, 4).map((insight) => {
              const urgencyColor =
                insight.urgency === 'CRITICAL'
                  ? 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                  : insight.urgency === 'HIGH'
                  ? 'bg-amber-950/80 border-amber-500/50 text-amber-300'
                  : insight.urgency === 'MEDIUM'
                  ? 'bg-cyan-950/80 border-cyan-500/50 text-cyan-300'
                  : 'bg-indigo-950/80 border-indigo-500/50 text-indigo-300';

              const timeStr = new Date(insight.timestamp).toLocaleTimeString('en-US', { hour12: false });

              return (
                <div
                  key={insight.id}
                  className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs space-y-1.5 transition-all hover:border-slate-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${urgencyColor}`}>
                        {insight.urgency}
                      </span>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wide bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                        {insight.triggerType}
                      </span>
                      <span className="font-semibold text-slate-200">{insight.title}</span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">{timeStr}</span>
                  </div>

                  <p className="text-slate-300 leading-relaxed font-sans">{insight.insightText}</p>

                  {insight.recommendedAction && (
                    <div className="text-[11px] font-mono text-cyan-400 flex items-center gap-1.5">
                      <Zap className="w-3 h-3 text-cyan-400" />
                      <span>Action: {insight.recommendedAction}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Message & Execution History (Chronological: Oldest at top, Newest at bottom) */}
      <div className="flex-1 space-y-6 mb-8">
        {[...history].reverse().map((item) => {
          const isExpanded = expandedDetails[item.executionId];
          return (
            <div
              key={item.executionId}
              className="bg-slate-900/80 rounded-2xl border border-slate-800 overflow-hidden shadow-xl"
            >
              {/* User Prompt Bar */}
              <div className="bg-slate-950/80 px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 font-bold text-xs">
                    YOU
                  </div>
                  <span className="text-sm font-medium text-slate-200">{item.userPrompt}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-500 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                  {item.executionId}
                </span>
              </div>

              {/* Versa AI Response */}
              <div className="p-5 text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">
                <div className="flex items-center gap-2 mb-3 text-xs font-mono text-cyan-400">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  <span>VERSA AI COGNITIVE SYNTHESIS</span>
                </div>
                {item.response}
              </div>

              {/* Commit Receipt & Substrate Bar */}
              <div className="bg-slate-950/90 px-5 py-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
                <div className="flex items-center gap-4 text-slate-400">
                  {item.governancePassed ? (
                    <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                      <ShieldCheck className="w-4 h-4" /> Sentinel Governance Passed
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-rose-400 font-semibold">
                      <AlertCircle className="w-4 h-4" /> Governance Halted
                    </span>
                  )}

                  {item.commitReceipt && (
                    <span className="text-slate-400 hidden sm:inline">
                      Receipt: <span className="text-slate-200">{item.commitReceipt.receipt_id}</span>
                    </span>
                  )}
                </div>

                <button
                  onClick={() => toggleDetails(item.executionId)}
                  className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-medium transition-colors"
                >
                  <span>{isExpanded ? 'Hide Substrate Lineage' : 'Inspect Substrate Lineage & Vectors'}</span>
                  {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>

              {/* Expandable Substrate Glass-Box Inspector */}
              {isExpanded && (
                <div className="p-5 bg-slate-950 border-t border-slate-800 space-y-5 text-xs font-mono">
                  {/* Cognitive Vectors (Will, Einstein, Sabrina) */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      1. Multi-Vector Dialectical Reasoning
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {item.cognitiveVectors.map((v, idx) => (
                        <div key={idx} className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-cyan-400">{v.vector}</span>
                            <span className="text-[10px] text-slate-500">{v.perspective}</span>
                          </div>
                          <p className="text-slate-300 text-[11px] leading-snug">{v.claimText}</p>
                          <div className="pt-1 border-t border-slate-800/80 grid grid-cols-2 gap-1 text-[10px] text-slate-400">
                            <div>Conf: <span className="text-emerald-400">{(v.epistemic.confidence * 100).toFixed(0)}%</span></div>
                            <div>Evid: <span className="text-cyan-400">{(v.epistemic.evidence_strength * 100).toFixed(0)}%</span></div>
                            <div>Auth: <span className="text-indigo-400">{(v.epistemic.authority * 100).toFixed(0)}%</span></div>
                            <div>Uncert: <span className="text-amber-400">{(v.epistemic.uncertainty * 100).toFixed(0)}%</span></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Execution Spine Summary */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      2. Execution Spine Trace ({item.spineTrace.length} Steps)
                    </h4>
                    <div className="space-y-1 bg-slate-900 p-3 rounded-lg border border-slate-800 max-h-48 overflow-y-auto">
                      {item.spineTrace.map((step, idx) => (
                        <div key={idx} className="flex items-center justify-between text-[11px] py-1 border-b border-slate-800/50 last:border-0">
                          <div className="flex items-center gap-2">
                            <span className="text-slate-500 w-12">{step.stepId}</span>
                            <span className="text-slate-200 font-semibold">{step.name}</span>
                            <span className="text-slate-500">({step.layer})</span>
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              step.status === 'PASSED'
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : step.status === 'FLAGGED'
                                ? 'bg-amber-500/10 text-amber-400'
                                : step.status === 'HALTED'
                                ? 'bg-rose-500/10 text-rose-400'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {step.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Cryptographic Commit Receipt */}
                  {item.commitReceipt && (
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                        3. Cryptographic Commit Receipt
                      </h4>
                      <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-[11px] space-y-1 text-slate-300">
                        <div>Receipt ID: <span className="text-cyan-300">{item.commitReceipt.receipt_id}</span></div>
                        <div>Actor: <span className="text-slate-400">{item.commitReceipt.actor}</span></div>
                        <div>Capability Token: <span className="text-slate-400">{item.commitReceipt.capability_token_id}</span></div>
                        <div>Prior State Merkle: <span className="text-slate-400">{item.commitReceipt.prior_state_hash.slice(0, 24)}...</span></div>
                        <div>New State Merkle: <span className="text-slate-400">{item.commitReceipt.new_state_hash.slice(0, 24)}...</span></div>
                        <div>HMAC Signature: <span className="text-emerald-400">{item.commitReceipt.signature}</span></div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Pending Synthesis Card */}
        {isExecuting && (
          <div className="bg-slate-900/60 rounded-2xl border border-cyan-500/30 p-5 shadow-xl animate-pulse flex items-center gap-3 text-cyan-400 font-mono text-xs">
            <Cpu className="w-5 h-5 animate-spin text-cyan-400 shrink-0" />
            <div className="space-y-0.5">
              <span className="font-bold">VERSA COGNITIVE ENGINE PROCESSING</span>
              <p className="text-[11px] text-slate-400">Synthesizing vectors, checking invariants & executing governance spine...</p>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Fixed Bottom Input Bar - Multimodal Observation Entry */}
      <form onSubmit={handleSend} className="sticky bottom-4 z-40">
        <input
          type="file"
          accept="image/*"
          ref={fileInputRef}
          onChange={handleImageUpload}
          className="hidden"
        />

        {/* Attached Image Preview Pill */}
        {attachedImage ? (
          <div className="mb-2 inline-flex items-center gap-2 p-1.5 pr-3 rounded-xl bg-slate-900 border border-cyan-500/50 text-xs font-mono text-cyan-300 shadow-lg">
            <img src={attachedImage.previewUrl} alt="Upload preview" className="w-8 h-8 rounded object-cover" />
            <span>Image Observation Envelope Attached</span>
            <button
              type="button"
              onClick={() => setAttachedImage(null)}
              className="p-1 text-slate-400 hover:text-rose-400"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : cameraStream?.cameraActive ? (
          <div className="mb-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-cyan-500/50 text-xs font-mono text-cyan-300 shadow-lg">
            <Eye className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span>Live Camera Feed Attached Automatically (Situational Awareness Active)</span>
          </div>
        ) : null}

        <div className="relative flex items-center rounded-2xl bg-slate-900 border border-slate-800 p-2 shadow-2xl focus-within:border-cyan-500/50 transition-all gap-2">
          {/* Image Upload Button */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 transition-colors"
            title="Attach Visual Observation (Vision)"
          >
            <ImageIcon className="w-4 h-4" />
          </button>

          {/* Voice Input Button */}
          <button
            type="button"
            onClick={toggleVoiceRecording}
            className={`p-2.5 rounded-xl transition-colors ${
              isRecording
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-cyan-400'
            }`}
            title={isRecording ? 'Listening...' : 'Voice Input (Hearing)'}
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder={
              isRecording
                ? 'Listening to speech...'
                : 'Message the Machine... (Text, Voice, or Attached Visual Observation)'
            }
            disabled={isExecuting}
            className="flex-1 bg-transparent px-2 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={(!inputPrompt.trim() && !attachedImage) || isExecuting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-white font-medium text-xs transition-all shadow-md shadow-cyan-500/20"
          >
            {isExecuting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Synthesizing...</span>
              </>
            ) : (
              <>
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
