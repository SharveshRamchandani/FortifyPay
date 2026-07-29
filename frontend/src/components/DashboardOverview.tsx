import { 
  Wallet as WalletIcon, 
  ShieldCheck, 
  ShieldAlert, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Send, 
  Fingerprint, 
  ServerCrash
} from 'lucide-react';
import type { Wallet, Transaction } from '../types';
import GlassCard from './GlassCard';

interface DashboardOverviewProps {
  wallets: Wallet[];
  transactions: Transaction[];
  tabularScore: number;
  sequenceScore: number;
  ipAddress: string;
  runMode: 'real' | 'simulation';
  setActiveTab: (tab: 'overview' | 'wallet' | 'secops') => void;
}

export default function DashboardOverview({
  wallets,
  transactions,
  tabularScore,
  sequenceScore,
  ipAddress,
  runMode,
  setActiveTab,
}: DashboardOverviewProps) {
  // Aggregate currency balances (USD equivalent values for illustration, using simple static conversions)
  const calculateTotalUSD = () => {
    let total = 0;
    wallets.forEach(w => {
      if (w.currency === 'USD') total += w.balance;
      else if (w.currency === 'EUR') total += w.balance * 1.09;
      else if (w.currency === 'GBP') total += w.balance * 1.28;
      else total += w.balance;
    });
    return total;
  };

  const totalUSD = calculateTotalUSD();
  
  // Combine scores for overall security status
  const maxScore = Math.max(tabularScore, sequenceScore);
  const getSecurityState = () => {
    if (maxScore > 0.8) return { label: 'CRITICAL ANOMALY', color: 'text-rose-400 bg-rose-950/20 border-rose-500/30 shadow-rose-900/10', icon: <ShieldAlert className="w-5 h-5 text-rose-400" /> };
    if (maxScore > 0.4) return { label: 'WARNING DETECTED', color: 'text-amber-400 bg-amber-950/20 border-amber-500/30 shadow-amber-900/10', icon: <ShieldAlert className="w-5 h-5 text-amber-400" /> };
    return { label: 'SECURE', color: 'text-emerald-400 bg-emerald-950/20 border-emerald-500/30 shadow-emerald-900/10', icon: <ShieldCheck className="w-5 h-5 text-emerald-400" /> };
  };

  const securityState = getSecurityState();

  return (
    <div className="space-y-6 select-none animate-fadeIn">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white m-0">Dashboard Overview</h2>
          <p className="text-xs text-gray-400 mt-1">Real-time status summaries and analytical aggregates</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('wallet')}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-all cursor-pointer border-0 shadow-lg shadow-indigo-600/10 hover:-translate-y-0.5"
          >
            <Send className="w-3.5 h-3.5" /> Outbound Transfer
          </button>
          <button
            onClick={() => setActiveTab('secops')}
            className="flex items-center gap-1.5 bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 text-gray-300 font-bold px-4 py-2.5 rounded-xl text-xs transition-all cursor-pointer hover:-translate-y-0.5"
          >
            <Fingerprint className="w-3.5 h-3.5 text-indigo-400" /> Security Suite
          </button>
        </div>
      </div>

      {/* Grid: High-level Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <GlassCard hoverEffect={true} className="glow-indigo">
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Ledger Value</span>
            <div className="p-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
              <WalletIcon className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white tracking-tight">
              ${totalUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h3>
            <span className="text-[10px] text-gray-500 font-medium mt-1 block">
              Aggregated across {wallets.length} active asset wallets
            </span>
          </div>
        </GlassCard>

        <GlassCard hoverEffect={true} className={maxScore > 0.8 ? 'glow-rose border-rose-500/10' : 'glow-indigo'}>
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Security Shield Posture</span>
            <div className="p-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
              {securityState.icon}
            </div>
          </div>
          <div className="mt-4">
            <div className={`text-sm font-black px-2.5 py-1 rounded-md inline-block border ${securityState.color}`}>
              {securityState.label}
            </div>
            <span className="text-[10px] text-gray-500 font-medium mt-1 block">
              Max anomaly score: {(maxScore * 100).toFixed(0)}%
            </span>
          </div>
        </GlassCard>

        <GlassCard hoverEffect={true}>
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Active Wallet Ledgers</span>
            <div className="p-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
              <WalletIcon className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white tracking-tight">
              {wallets.length} <span className="text-xs text-gray-400 font-medium">deployed</span>
            </h3>
            <span className="text-[10px] text-gray-500 font-medium mt-1 block">
              Supporting USD, EUR, and GBP fiat pools
            </span>
          </div>
        </GlassCard>

        <GlassCard hoverEffect={true}>
          <div className="flex justify-between items-start">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Operational Target IP</span>
            <div className="p-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
              <ServerCrash className="w-4 h-4 text-indigo-400" />
            </div>
          </div>
          <div className="mt-4">
            <h3 className="text-base font-bold text-white font-mono tracking-wider">
              {ipAddress}
            </h3>
            <span className="text-[10px] text-gray-500 font-medium mt-1 block uppercase tracking-wider font-semibold">
              Mode: {runMode === 'simulation' ? 'SIMULATOR Sandbox' : 'K8s Cluster'}
            </span>
          </div>
        </GlassCard>
      </div>

      {/* Detail Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Anomaly Gauge Wheel */}
        <GlassCard title="Security Threat Scores" className="lg:col-span-1">
          <div className="flex flex-col items-center py-4 space-y-6">
            
            {/* Unsupervised Tabular Anomaly gauge */}
            <div className="flex items-center w-full gap-4 bg-black/20 border border-white/5 p-4 rounded-2xl">
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="28" cy="28" r="24" className="stroke-white/5 fill-transparent" strokeWidth="4" />
                  <circle cx="28" cy="28" r="24" 
                    className={`fill-transparent transition-all duration-1000 ${tabularScore > 0.8 ? 'stroke-rose-500' : 'stroke-indigo-500'}`} 
                    strokeWidth="4" 
                    strokeDasharray={2 * Math.PI * 24}
                    strokeDashoffset={2 * Math.PI * 24 * (1 - tabularScore)}
                  />
                </svg>
                <span className="absolute text-xs font-bold text-white font-mono">
                  {(tabularScore * 100).toFixed(0)}%
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">Isolation Forest Anomaly</p>
                <p className="text-[10px] text-gray-500 leading-normal mt-0.5">Measures metadata traits (amount, latency, error bounds).</p>
              </div>
            </div>

            {/* Sequence Anomaly gauge */}
            <div className="flex items-center w-full gap-4 bg-black/20 border border-white/5 p-4 rounded-2xl">
              <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="28" cy="28" r="24" className="stroke-white/5 fill-transparent" strokeWidth="4" />
                  <circle cx="28" cy="28" r="24" 
                    className={`fill-transparent transition-all duration-1000 ${sequenceScore > 0.8 ? 'stroke-rose-500' : 'stroke-indigo-500'}`} 
                    strokeWidth="4" 
                    strokeDasharray={2 * Math.PI * 24}
                    strokeDashoffset={2 * Math.PI * 24 * (1 - sequenceScore)}
                  />
                </svg>
                <span className="absolute text-xs font-bold text-white font-mono">
                  {(sequenceScore * 100).toFixed(0)}%
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white">LSTM Sequence Autoencoder</p>
                <p className="text-[10px] text-gray-500 leading-normal mt-0.5">Evaluates endpoint request paths to flag brute-force loops.</p>
              </div>
            </div>

          </div>
        </GlassCard>

        {/* Recent Ledger History */}
        <GlassCard title="Recent Activity Stream" className="lg:col-span-2">
          {transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-gray-600 bg-black/10 rounded-2xl border border-white/5">
              <WalletIcon className="w-7 h-7 mb-2 text-gray-700" />
              <p className="text-xs">No transactions recorded in this active session.</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
              {transactions.slice(0, 5).map(tx => (
                <div key={tx.id} className="bg-black/20 border border-white/5 rounded-2xl p-4 flex justify-between items-center transition-all duration-300 hover:border-white/10">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl shrink-0 ${
                      tx.type === 'deposit' 
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                        : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    }`}>
                      {tx.type === 'deposit' ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white capitalize">{tx.type}</span>
                        <code className="text-[8px] bg-black/35 border border-white/5 text-gray-500 px-1.5 py-0.5 rounded font-mono">
                          {tx.id.substring(0, 8)}
                        </code>
                      </div>
                      <p className="text-[9px] text-gray-500 mt-1 truncate max-w-[200px] sm:max-w-md">
                        {tx.source_wallet_id ? `Source: ${tx.source_wallet_id.substring(0,8)}...` : 'External'} &rarr; Dest: {tx.destination_wallet_id?.substring(0,8)}...
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-xs font-bold font-mono ${tx.type === 'deposit' ? 'text-emerald-400' : 'text-indigo-400'}`}>
                      {tx.type === 'deposit' ? '+' : '-'}{tx.amount.toFixed(2)} {tx.currency}
                    </span>
                    <span className="block text-[8px] text-gray-500 mt-0.5 uppercase tracking-wide font-bold">{tx.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
