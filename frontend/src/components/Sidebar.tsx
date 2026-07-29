import { 
  ShieldAlert, 
  LayoutDashboard, 
  Wallet as WalletIcon, 
  Activity, 
  LogOut,
  UserCheck
} from 'lucide-react';
import type { UserProfile } from '../types';

interface SidebarProps {
  activeTab: 'overview' | 'wallet' | 'secops';
  setActiveTab: (tab: 'overview' | 'wallet' | 'secops') => void;
  runMode: 'real' | 'simulation';
  userProfile: UserProfile | null;
  handleLogout: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  runMode,
  userProfile,
  handleLogout
}: SidebarProps) {
  return (
    <aside className="w-80 bg-black/40 border-r border-white/5 flex flex-col p-6 backdrop-blur-xl relative z-20 shrink-0 select-none">
      {/* Brand Header */}
      <div className="flex items-center gap-3.5 mb-9">
        <div className="w-10 h-10 bg-indigo-500/10 border border-indigo-500/30 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(99,102,241,0.15)]">
          <ShieldAlert className="w-5 h-5 text-indigo-400" />
        </div>
        <div>
          <span className="text-sm font-bold text-white tracking-wider uppercase block">FortifyPay</span>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider">
              {runMode === 'simulation' ? 'Simulation Sandbox' : 'Live Microservices'}
            </span>
          </div>
        </div>
      </div>

      {/* Nav Menu */}
      <nav className="space-y-2 flex-1">
        <span className="block text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-3 px-3">
          Console Navigation
        </span>

        <button
          onClick={() => setActiveTab('overview')}
          className={`w-full flex items-center gap-3 px-4 py-3 text-xs rounded-xl font-bold transition-all duration-200 cursor-pointer border-0 ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10 font-bold'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          Dashboard Overview
        </button>

        <button
          onClick={() => setActiveTab('wallet')}
          className={`w-full flex items-center gap-3 px-4 py-3 text-xs rounded-xl font-bold transition-all duration-200 cursor-pointer border-0 ${
            activeTab === 'wallet'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10 font-bold'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <WalletIcon className="w-4 h-4" />
          Ledger Wallets
        </button>

        <button
          onClick={() => setActiveTab('secops')}
          className={`w-full flex items-center gap-3 px-4 py-3 text-xs rounded-xl font-bold transition-all duration-200 cursor-pointer border-0 ${
            activeTab === 'secops'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10 font-bold'
              : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
          }`}
        >
          <Activity className="w-4 h-4" />
          AI Threat Shield
        </button>
      </nav>

      {/* Profile & Footer */}
      <div className="border-t border-white/5 pt-6 space-y-4">
        {userProfile && (
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500/10 border border-indigo-500/20 rounded-lg flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4 text-indigo-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate m-0">{userProfile.email}</p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-[9px] bg-indigo-500/15 border border-indigo-500/25 text-indigo-300 px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold">
                  {userProfile.role}
                </span>
                {userProfile.is_mfa_enabled && (
                  <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider">
                    MFA Active
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 bg-rose-500/10 hover:bg-rose-500/15 border border-rose-500/20 hover:border-rose-500/30 text-rose-400 hover:text-rose-300 py-3 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Terminate Session
        </button>
      </div>
    </aside>
  );
}
