import React, { useState, useEffect } from 'react';
import {
  Database,
  Plus,
  Trash2,
  Shield,
  RefreshCw,
  Sparkles,
  FileText,
  UserCheck,
  Search,
  HardDrive,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
} from 'lucide-react';
import { FormalArtifact, VersaExecutionResult } from '../types.js';
import { useIndexedDBCache } from '../hooks/useIndexedDBCache.js';

interface MemoryVaultInspectorProps {
  executionHistory?: VersaExecutionResult[];
}

export const MemoryVaultInspector: React.FC<MemoryVaultInspectorProps> = ({ executionHistory }) => {
  const [memories, setMemories] = useState<FormalArtifact[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [keyInput, setKeyInput] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<'profile' | 'fact' | 'context' | 'preference'>('profile');
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);

  // IndexedDB Hook Integration
  const {
    cachedResults,
    isLoading: dbLoading,
    isDBReady,
    error: dbError,
    removeResult,
    purgeCache,
    refreshCache,
  } = useIndexedDBCache(executionHistory);

  const fetchMemories = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/versa/memory');
      const data = await res.json();
      if (data?.memories) {
        setMemories(data.memories);
      }
    } catch (e) {
      console.error('Failed to fetch memory vault:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMemories();
  }, []);

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim() || !valueInput.trim()) return;

    try {
      const res = await fetch('/api/versa/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: keyInput, value: valueInput, category: categoryInput }),
      });
      if (res.ok) {
        setKeyInput('');
        setValueInput('');
        fetchMemories();
      }
    } catch (e) {
      console.error('Failed to save memory:', e);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    try {
      const res = await fetch(`/api/versa/memory/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchMemories();
      }
    } catch (e) {
      console.error('Failed to delete memory:', e);
    }
  };

  const filteredMemories = memories.filter((m) => {
    const text = `${m.artifact_id} ${JSON.stringify(m.payload)}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  const filteredCachedResults = cachedResults.filter((record) => {
    const text = `${record.executionId} ${record.userPrompt} ${record.response}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-800 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              Anamnesis Memory Vault
              <span className="text-xs font-mono font-normal px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-slate-700">
                Persistent Substrate
              </span>
            </h2>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              Long-term user profile tracking, contextual facts, & IndexedDB session execution caching.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              fetchMemories();
              refreshCache();
            }}
            disabled={loading || dbLoading}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors border border-slate-700"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading || dbLoading ? 'animate-spin' : ''}`} />
            Sync All Storage
          </button>
        </div>
      </div>

      {/* IndexedDB Cache Status Banner */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <HardDrive className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-200">Browser IndexedDB Cache Service</span>
              {isDBReady ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="w-3 h-3" /> Connected
                </span>
              ) : dbError ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  <AlertTriangle className="w-3 h-3" /> {dbError}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Initializing...
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
              Store: <span className="text-slate-300">VersaMemoryVaultDB / execution_results</span> • Cached Executions:{' '}
              <span className="text-cyan-400 font-bold">{cachedResults.length}</span>
            </p>
          </div>
        </div>

        {cachedResults.length > 0 && (
          <button
            onClick={() => {
              if (window.confirm('Are you sure you want to clear all execution results cached in IndexedDB?')) {
                purgeCache();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border border-slate-700 text-xs font-medium transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" /> Purge IndexedDB Cache
          </button>
        )}
      </div>

      {/* IndexedDB Cached Execution Results Drawer */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-emerald-400" /> Cached Versa Execution Results (IndexedDB)
          </h3>
          <span className="text-xs font-mono text-slate-500">
            {filteredCachedResults.length} Session{filteredCachedResults.length === 1 ? '' : 's'} Persisted
          </span>
        </div>

        {filteredCachedResults.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-900/40 border border-dashed border-slate-800 text-center space-y-2">
            <HardDrive className="w-7 h-7 text-slate-600 mx-auto" />
            <p className="text-xs text-slate-400 font-mono">No VersaExecutionResult items in IndexedDB cache.</p>
            <p className="text-[11px] text-slate-500">
              When prompts execute through the FrontDoor chat, execution results automatically save to IndexedDB.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredCachedResults.map((record) => {
              const isExpanded = expandedRecordId === record.executionId;
              const dateStr = record.savedAt ? new Date(record.savedAt).toLocaleString() : 'Recent';

              return (
                <div
                  key={record.executionId}
                  className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all overflow-hidden"
                >
                  <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex-1 space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          {record.executionId}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {record.postureLevel || 'NORMAL'}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {dateStr}
                        </span>
                      </div>
                      <p className="text-xs font-mono font-semibold text-slate-200 truncate">
                        Prompt: &quot;{record.userPrompt}&quot;
                      </p>
                      <p className="text-xs text-slate-400 line-clamp-2">
                        {record.response}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setExpandedRecordId(isExpanded ? null : record.executionId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-mono transition-colors"
                      >
                        {isExpanded ? (
                          <>
                            Less <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            Inspect <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => removeResult(record.executionId)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
                        title="Delete from IndexedDB"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expanded Detail Drawer */}
                  {isExpanded && (
                    <div className="p-4 bg-slate-950 border-t border-slate-800 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Cognitive Vectors */}
                        <div className="space-y-2">
                          <h4 className="text-[11px] font-mono font-bold text-cyan-400 uppercase flex items-center gap-1">
                            <Cpu className="w-3.5 h-3.5" /> Reasoning Vectors ({record.cognitiveVectors?.length || 0})
                          </h4>
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {record.cognitiveVectors?.map((v, i) => (
                              <div key={i} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                                <div className="flex items-center justify-between text-[10px] font-mono">
                                  <span className="text-cyan-300 font-bold">{v.vector}</span>
                                  <span className="text-slate-500">{v.perspective}</span>
                                </div>
                                <p className="text-xs text-slate-300 font-mono">{v.claimText}</p>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Spine Trace Steps */}
                        <div className="space-y-2">
                          <h4 className="text-[11px] font-mono font-bold text-emerald-400 uppercase flex items-center gap-1">
                            <Layers className="w-3.5 h-3.5" /> Execution Spine ({record.spineTrace?.length || 0} Steps)
                          </h4>
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {record.spineTrace?.map((step) => (
                              <div
                                key={step.stepId}
                                className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between text-[11px] font-mono"
                              >
                                <span className="text-slate-300">{step.name}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] ${
                                    step.status === 'PASSED'
                                      ? 'bg-emerald-500/10 text-emerald-400'
                                      : 'bg-amber-500/10 text-amber-400'
                                  }`}
                                >
                                  {step.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Governance Reason & Commit Receipt Ref */}
                      <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs font-mono">
                        <div>
                          <span className="text-slate-400">Governance Reason: </span>
                          <span className="text-slate-200">{record.governanceReason || 'Passed explicit policy checks.'}</span>
                        </div>
                        {record.commitReceipt && (
                          <div className="text-cyan-400 text-[10px] bg-slate-950 px-2 py-1 rounded border border-slate-800">
                            Receipt: {record.commitReceipt.receipt_id}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Memory Form */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <Plus className="w-4 h-4 text-cyan-400" /> Commit Memory Fact / Profile Preference
        </h3>

        <form onSubmit={handleAddMemory} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={categoryInput}
            onChange={(e) => setCategoryInput(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
          >
            <option value="profile">Profile Preference</option>
            <option value="fact">Contextual Fact</option>
            <option value="preference">System Directive</option>
            <option value="context">Session Memory</option>
          </select>

          <input
            type="text"
            placeholder="Key (e.g. User Name, Preferred Language)"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
          />

          <input
            type="text"
            placeholder="Value / Detail"
            value={valueInput}
            onChange={(e) => setValueInput(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 font-mono"
          />

          <button
            type="submit"
            disabled={!keyInput.trim() || !valueInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors shadow-md shadow-cyan-500/20"
          >
            <Sparkles className="w-4 h-4" /> Save Memory Fact
          </button>
        </form>
      </div>

      {/* Memory Vault Search & Items List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              placeholder="Filter memory vault or cached results..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50"
            />
          </div>
          <span className="text-xs font-mono text-slate-400">
            Total Items: <span className="text-cyan-400 font-bold">{memories.length}</span>
          </span>
        </div>

        {filteredMemories.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-900/50 border border-dashed border-slate-800 text-center space-y-2">
            <Database className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400 font-mono">No memory items found in vault.</p>
            <p className="text-xs text-slate-500">
              User interactions automatically synthesize memory facts into the Merkle DAG during task execution.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMemories.map((mem) => {
              const payload = mem.payload || {};
              const category = payload.category || 'fact';
              const key = payload.key || 'Fact';
              const value = payload.value || payload.summary || '';

              return (
                <div
                  key={mem.artifact_id}
                  className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all space-y-3 relative group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                        {category === 'profile' ? <UserCheck className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                      </span>
                      <div>
                        <span className="text-xs font-mono font-bold text-slate-200 block">{key}</span>
                        <span className="text-[10px] font-mono text-cyan-400/80 uppercase">{category}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteMemory(mem.artifact_id)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-all"
                      title="Purge Memory"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono break-words">
                    {value}
                  </p>

                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800/60">
                    <span>ID: {mem.artifact_id}</span>
                    <span>Confidence: {((mem.metrics?.confidence || 0.99) * 100).toFixed(0)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
