import { useState, useEffect, useRef } from 'react';
import { Terminal, Shield, EyeOff, Eye, Trash2 } from 'lucide-react';
import type { SecurityLog } from '../types';
import GlassCard from './GlassCard';

interface TelemetryConsoleProps {
  systemLogs: SecurityLog[];
  clearLogs: () => void;
}

export default function TelemetryConsole({
  systemLogs,
  clearLogs,
}: TelemetryConsoleProps) {
  const [filter, setFilter] = useState<'all' | 'info' | 'warning' | 'danger' | 'success'>('all');
  const [autoScroll, setAutoScroll] = useState(true);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll effect
  useEffect(() => {
    if (autoScroll && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [systemLogs, autoScroll, filter]);

  const filteredLogs = systemLogs.filter(log => {
    if (filter === 'all') return true;
    return log.type === filter;
  });

  const getLogColor = (type: SecurityLog['type']) => {
    switch (type) {
      case 'danger': return 'text-rose-400 font-bold';
      case 'warning': return 'text-amber-400';
      case 'success': return 'text-emerald-400 font-medium';
      case 'info':
      default: return 'text-indigo-300';
    }
  };

  return (
    <GlassCard 
      title="Live System Telemetry Stream"
      className="flex flex-col h-full glow-indigo min-h-[480px]"
      headerActions={
        <div className="flex items-center gap-1.5 bg-black/45 p-1.5 rounded-xl border border-white/5">
          {/* Filter options */}
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="bg-transparent border-0 text-[10px] text-gray-400 focus:ring-0 outline-none font-bold uppercase cursor-pointer"
          >
            <option value="all">ALL SIGS</option>
            <option value="info">INFO</option>
            <option value="warning">WARN</option>
            <option value="danger">ALARM</option>
            <option value="success">OK</option>
          </select>

          <span className="w-[1px] h-3 bg-white/10" />

          {/* Autoscroll controls */}
          <button 
            onClick={() => setAutoScroll(!autoScroll)}
            className={`p-1 rounded hover:bg-white/5 border-0 bg-transparent cursor-pointer ${autoScroll ? 'text-indigo-400' : 'text-gray-500'}`}
            title={autoScroll ? "Disable Autoscroll" : "Enable Autoscroll"}
          >
            {autoScroll ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          {/* Clear console */}
          <button 
            onClick={clearLogs}
            className="p-1 rounded hover:bg-white/5 text-gray-500 hover:text-rose-400 border-0 bg-transparent cursor-pointer"
            title="Clear Console Screen"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      }
    >
      {/* Terminal Screen wrapper */}
      <div className="flex-1 bg-[#020204]/90 border border-white/5 rounded-2xl p-5 flex flex-col font-mono text-xs select-text shadow-inner">
        {/* Top title bar */}
        <div className="flex items-center gap-2 border-b border-white/5 pb-2.5 mb-3 text-[10px] text-gray-500">
          <Terminal className="w-3.5 h-3.5 text-indigo-500" />
          <span>telemetry_collector_agent@fortifypay_k8s_node_3</span>
          <span className="ml-auto w-2 h-2 rounded-full bg-emerald-500 neon-pulse-emerald shrink-0" />
        </div>

        {/* Logs flow */}
        <div className="flex-1 overflow-y-auto max-h-[350px] space-y-2 pr-1.5 terminal-font scrollbar-thin">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-20 text-gray-600 italic">
              -- Telemetry buffer empty --
            </div>
          ) : (
            filteredLogs.slice().reverse().map((log, i) => (
              <div key={i} className="flex items-start gap-2.5 leading-relaxed text-[11px]">
                <span className="text-gray-600 select-none text-[10px] shrink-0 font-light">
                  [{log.timestamp}]
                </span>
                <span className="text-gray-500 select-none text-[10px] shrink-0">&raquo;</span>
                <span className={`flex-1 break-words ${getLogColor(log.type)}`}>
                  {log.message}
                </span>
              </div>
            ))
          )}
          <div ref={terminalEndRef} />
        </div>

        {/* Bouncing cursor prompt */}
        <div className="border-t border-white/5 pt-3 mt-auto flex items-center gap-2 text-indigo-400 text-[11px] font-bold">
          <Shield className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>IDS_AGENT_SHIELD:~$</span>
          <span className="terminal-cursor text-white font-normal" />
        </div>
      </div>
    </GlassCard>
  );
}
