import { 
  Play, 
  Skull, 
  Server, 
  MessageSquare, 
  GitPullRequest, 
  AlertTriangle,
  Flame,
  Radio
} from 'lucide-react';
import type { SoarAction } from '../types';
import GlassCard from './GlassCard';

interface SecOpsSectionProps {
  tabularScore: number;
  sequenceScore: number;
  ipAddress: string;
  setIpAddress: (ip: string) => void;
  runNormalSimulation: () => void;
  runHighValueAnomalySimulation: () => void;
  runSequenceAnomalySimulation: () => void;
  actionHistory: SoarAction[];
  blockedIps: string[];
}

export default function SecOpsSection({
  tabularScore,
  sequenceScore,
  ipAddress,
  setIpAddress,
  runNormalSimulation,
  runHighValueAnomalySimulation,
  runSequenceAnomalySimulation,
  actionHistory,
  blockedIps,
}: SecOpsSectionProps) {
  
  const getTabularScoreColor = () => {
    if (tabularScore > 0.8) return 'text-rose-500 stroke-rose-500';
    if (tabularScore > 0.4) return 'text-amber-500 stroke-amber-500';
    return 'text-indigo-400 stroke-indigo-400';
  };

  const getSequenceScoreColor = () => {
    if (sequenceScore > 0.8) return 'text-rose-500 stroke-rose-500';
    if (sequenceScore > 0.4) return 'text-amber-500 stroke-amber-500';
    return 'text-indigo-400 stroke-indigo-400';
  };

  return (
    <div className="space-y-6 animate-fadeIn select-none">
      
      {/* Real-time metrics dashboard */}
      <GlassCard title="AI Intrusion Security Shield (Threat Real-Time Metrics)">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Isolation Forest */}
          <div className="bg-black/30 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all duration-300 relative overflow-hidden">
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                Tabular Anomaly Score (Isolation Forest)
              </span>
              <span className={`text-base font-black font-mono ${getTabularScoreColor().split(' ')[0]}`}>
                {(tabularScore * 100).toFixed(1)}%
              </span>
            </div>
            
            <div className="w-full h-3 bg-black/50 rounded-full overflow-hidden border border-white/5 p-[2px] shadow-inner">
              <div 
                className={`h-full rounded-full transition-all duration-1000 ${
                  tabularScore > 0.8 
                    ? 'bg-gradient-to-r from-orange-500 to-rose-600 shadow-[0_0_10px_rgba(244,63,94,0.4)]' 
                    : tabularScore > 0.4 
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                      : 'bg-gradient-to-r from-indigo-500 to-violet-600 shadow-[0_0_10px_rgba(99,102,241,0.4)]'
                }`}
                style={{ width: `${tabularScore * 100}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-500 leading-relaxed mt-3.5">
              Profiles transaction signals (ledger amount, processing response latency, operational server errors, and request velocity).
            </p>
          </div>

          {/* LSTM Sequence Autoencoder */}
          <div className="bg-black/30 border border-white/5 rounded-2xl p-5 hover:border-white/10 transition-all duration-300 relative overflow-hidden">
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">
                Pathway Sequence Anomaly (LSTM Autoencoder)
              </span>
              <span className={`text-base font-black font-mono ${getSequenceScoreColor().split(' ')[0]}`}>
                {(sequenceScore * 100).toFixed(1)}%
              </span>
            </div>
            
            <div className="w-full h-3 bg-black/50 rounded-full overflow-hidden border border-white/5 p-[2px] shadow-inner">
              <div 
                className={`h-full rounded-full transition-all duration-1000 ${
                  sequenceScore > 0.8 
                    ? 'bg-gradient-to-r from-orange-500 to-rose-600 shadow-[0_0_10px_rgba(244,63,94,0.4)]' 
                    : sequenceScore > 0.4 
                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                      : 'bg-gradient-to-r from-indigo-500 to-violet-600 shadow-[0_0_10px_rgba(99,102,241,0.4)]'
                }`}
                style={{ width: `${sequenceScore * 100}%` }}
              />
            </div>
            <p className="text-[10px] text-gray-500 leading-relaxed mt-3.5">
              Measures behavioral transitions. Triggers automatic SOAR mitigations when authentication sequences are brute-forced.
            </p>
          </div>

        </div>
      </GlassCard>

      {/* Simulator Controls & Isolated IP Registry */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Simulator controls */}
        <div className="xl:col-span-2 space-y-6">
          <GlassCard 
            title="Threat Simulation Console"
            headerActions={
              <div className="flex items-center gap-2">
                <span className="text-[9px] text-gray-500 uppercase tracking-widest font-bold">Simulator IP Target:</span>
                <input 
                  type="text" 
                  value={ipAddress}
                  onChange={(e) => setIpAddress(e.target.value)}
                  className="bg-black/50 border border-white/5 focus:border-indigo-500/50 rounded-lg px-2.5 py-1 text-white font-mono text-[10px] w-36 outline-none focus:ring-1 focus:ring-indigo-500 shadow-inner"
                />
              </div>
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* Normal Flow */}
              <button 
                onClick={runNormalSimulation}
                className="bg-black/35 hover:bg-black/55 border border-white/5 hover:border-emerald-500/20 text-gray-300 p-5 rounded-2xl transition-all duration-300 text-left flex flex-col justify-between h-44 group cursor-pointer shadow-md hover:shadow-emerald-950/5 active:scale-[0.99]"
              >
                <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center group-hover:scale-105 group-hover:border-emerald-500/50 transition-all shadow-[0_0_10px_rgba(16,185,129,0.1)]">
                  <Play className="w-4 h-4 text-emerald-400" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white mb-1.5 uppercase tracking-wider">Normal Activity</h4>
                  <p className="text-[10px] text-gray-500 leading-normal">
                    Dispatches safe ledger requests to ensure audit streams are connected.
                  </p>
                </div>
              </button>

              {/* Tabular Anomaly */}
              <button 
                onClick={runHighValueAnomalySimulation}
                className="bg-black/35 hover:bg-black/55 border border-white/5 hover:border-rose-500/25 text-gray-300 p-5 rounded-2xl transition-all duration-300 text-left flex flex-col justify-between h-44 group cursor-pointer shadow-md hover:shadow-rose-950/5 active:scale-[0.99]"
              >
                <div className="w-10 h-10 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center justify-center group-hover:scale-105 group-hover:border-rose-500/50 transition-all shadow-[0_0_10px_rgba(244,63,94,0.1)]">
                  <Flame className="w-4 h-4 text-rose-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white mb-1.5 uppercase tracking-wider text-rose-400">High-Value Attack</h4>
                  <p className="text-[10px] text-gray-500 leading-normal">
                    Forces large-value currency transfers to simulate Isolation Forest detections.
                  </p>
                </div>
              </button>

              {/* Sequence Anomaly */}
              <button 
                onClick={runSequenceAnomalySimulation}
                className="bg-black/35 hover:bg-black/55 border border-white/5 hover:border-rose-500/25 text-gray-300 p-5 rounded-2xl transition-all duration-300 text-left flex flex-col justify-between h-44 group cursor-pointer shadow-md hover:shadow-rose-950/5 active:scale-[0.99]"
              >
                <div className="w-10 h-10 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center justify-center group-hover:scale-105 group-hover:border-rose-500/50 transition-all shadow-[0_0_10px_rgba(244,63,94,0.1)]">
                  <Skull className="w-4 h-4 text-rose-500" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white mb-1.5 uppercase tracking-wider text-rose-400">Sequence Attack</h4>
                  <p className="text-[10px] text-gray-500 leading-normal">
                    Triggers duplicate high-frequency authentication loops to evaluate LSTM models.
                  </p>
                </div>
              </button>

            </div>
          </GlassCard>
        </div>

        {/* Isolated IP address registry */}
        <div className="xl:col-span-1">
          <GlassCard title="Isolated IPs Registry" className="h-full flex flex-col">
            <div className="flex-1 flex flex-col justify-between">
              {blockedIps.length === 0 ? (
                <div className="py-8 text-center text-gray-600 bg-black/10 rounded-2xl border border-white/5 flex-1 flex flex-col items-center justify-center">
                  <Server className="w-6 h-6 mb-2 text-gray-700" />
                  <p className="text-[10px]">No active network isolation rules applied.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                  {blockedIps.map((ip, i) => (
                    <div key={i} className="flex justify-between items-center bg-rose-950/15 border border-rose-500/20 px-3 py-2 rounded-xl">
                      <span className="text-xs text-rose-300 font-mono">{ip}</span>
                      <span className="text-[8px] bg-rose-600 text-white font-extrabold px-2 py-0.5 rounded uppercase tracking-wider shadow-inner">
                        DROP
                      </span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 border-t border-white/5 pt-3.5">
                <p className="text-[9px] text-gray-500 leading-relaxed uppercase tracking-wider flex items-center gap-1.5 font-semibold">
                  <Radio className="w-3 h-3 text-rose-500 animate-pulse" /> Network isolation active on EKS
                </p>
              </div>
            </div>
          </GlassCard>
        </div>

      </div>

      {/* SOAR Actions Log */}
      <GlassCard title="SOAR Orchestration Actions Log">
        <div className="bg-black/35 border border-white/5 rounded-2xl overflow-hidden divide-y divide-white/5 max-h-56 overflow-y-auto pr-1">
          {actionHistory.length === 0 ? (
            <div className="text-center py-10 text-gray-600 text-xs">
              No SOAR execution logs. Run attack simulations above to test triggers.
            </div>
          ) : (
            actionHistory.map((act, i) => (
              <div key={i} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs hover:bg-white/[0.01] transition-all">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-xl border shrink-0 ${
                    act.type.includes("K8s") 
                      ? 'bg-orange-500/10 text-orange-400 border-orange-500/25 shadow-[0_0_8px_rgba(249,115,22,0.1)]' 
                      : act.type.includes("Slack") 
                        ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25 shadow-[0_0_8px_rgba(99,102,241,0.1)]' 
                        : 'bg-white/5 text-gray-300 border-white/10 shadow-[0_0_8px_rgba(255,255,255,0.05)]'
                  }`}>
                    {act.type.includes("K8s") ? (
                      <Server className="w-4 h-4" />
                    ) : act.type.includes("Slack") ? (
                      <MessageSquare className="w-4 h-4" />
                    ) : (
                      <GitPullRequest className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <span className="font-bold text-white uppercase tracking-wider">{act.type}</span>
                    <p className="text-gray-400 mt-1 leading-relaxed text-[11px]">{act.details}</p>
                  </div>
                </div>
                
                {/* Timeline time stamp */}
                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start bg-black/40 border border-white/5 px-2 py-0.5 rounded-lg text-[9px] font-mono text-gray-500">
                  <AlertTriangle className="w-3 h-3 text-rose-500 animate-pulse" />
                  {act.time}
                </div>
              </div>
            ))
          )}
        </div>
      </GlassCard>

    </div>
  );
}
