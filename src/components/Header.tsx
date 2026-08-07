import React from 'react';
import { Cpu, Shield, GitBranch, AlertTriangle, PlayCircle, Lock, RefreshCw, Layers, Database, Workflow, HardDrive, Globe } from 'lucide-react';
import { PostureLevel } from '../types.js';

interface HeaderProps {
  activeTab: 'chat' | 'spine' | 'dag' | 'epistemic' | 'governance' | 'memory' | 'autonomous' | 'drive' | 'worldmodel';
  setActiveTab: (tab: 'chat' | 'spine' | 'dag' | 'epistemic' | 'governance' | 'memory' | 'autonomous' | 'drive' | 'worldmodel') => void;
  posture: PostureLevel;
  activeKid: string;
  ledgerLength: number;
  onRefreshStatus: () => void;
}


export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  posture,
  activeKid,
  ledgerLength,
  onRefreshStatus,
}) => {
  const getPostureBadge = () => {
    switch (posture) {
      case PostureLevel.NORMAL:
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><Shield className="w-3.5 h-3.5" /> NORMAL</span>;
      case PostureLevel.DUCK:
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">🦆 DUCK (Lil Duck)</span>;
      case PostureLevel.RAPTOR:
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"><Shield className="w-3.5 h-3.5 text-indigo-400" /> RAPTOR</span>;
      case PostureLevel.STONEWALL:
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20"><Lock className="w-3.5 h-3.5" /> STONEWALL</span>;
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-indigo-500/40 shadow-lg shadow-indigo-500/20 bg-slate-900 shrink-0">
              <img
                src="/src/assets/images/versa_sentinel_logo_1786119279531.jpg"
                alt="VERSA AI Sentinel emblem"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                  VERSA AI <span className="text-indigo-400 font-extrabold">SENTINEL</span>
                </h1>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                  Substrate v2.0
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono hidden sm:block">
                Remember Without Obeying • Observe • Evaluate • Protect • Guide
              </p>
            </div>
          </div>

          {/* Status Indicators */}
          <div className="hidden lg:flex items-center gap-4 text-xs font-mono">
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="text-slate-500">POSTURE:</span>
              {getPostureBadge()}
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="text-slate-500">KID:</span>
              <span className="text-slate-200 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">{activeKid}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400">
              <span className="text-slate-500">DAG NODES:</span>
              <span className="text-cyan-400 font-bold bg-slate-900 px-2 py-0.5 rounded border border-slate-800">{ledgerLength}</span>
            </div>
            <button
              onClick={onRefreshStatus}
              title="Refresh Substrate Status"
              className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-800 text-xs font-medium">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'chat'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Front Door</span>
            </button>
            <button
              onClick={() => setActiveTab('spine')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'spine'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Execution</span> Spine
            </button>
            <button
              onClick={() => setActiveTab('dag')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'dag'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Merkle</span> DAG
            </button>
            <button
              onClick={() => setActiveTab('epistemic')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'epistemic'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Epistemic</span>
            </button>
            <button
              onClick={() => setActiveTab('governance')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'governance'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Governor</span>
            </button>
            <button
              onClick={() => setActiveTab('memory')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'memory'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Database className="w-3.5 h-3.5" />
              <span>Memory Vault</span>
            </button>
            <button
              onClick={() => setActiveTab('autonomous')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'autonomous'
                  ? 'bg-cyan-500/20 text-cyan-300 font-semibold border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Workflow className="w-3.5 h-3.5" />
              <span>Autonomous Fabric</span>
            </button>
            <button
              onClick={() => setActiveTab('drive')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'drive'
                  ? 'bg-blue-500/20 text-blue-300 font-semibold border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5 text-blue-400" />
              <span>Google Drive</span>
            </button>

            <button
              onClick={() => setActiveTab('worldmodel')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all ${
                activeTab === 'worldmodel'
                  ? 'bg-indigo-500/20 text-indigo-300 font-semibold border border-indigo-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              <span>World Model</span>
            </button>

          </div>
        </div>
      </div>
    </header>
  );
};
