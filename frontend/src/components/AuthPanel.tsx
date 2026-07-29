import React from 'react';
import { ShieldAlert, User, Lock, RefreshCw, KeyRound, PlayCircle, Radio } from 'lucide-react';
import GlassCard from './GlassCard';

interface AuthPanelProps {
  email: string;
  setEmail: (email: string) => void;
  password: string;
  setPassword: (password: string) => void;
  mfaCode: string;
  setMfaCode: (code: string) => void;
  isRegistering: boolean;
  setIsRegistering: (isReg: boolean) => void;
  isMfaRequired: boolean;
  setIsMfaRequired: (isMfa: boolean) => void;
  loading: boolean;
  runMode: 'real' | 'simulation';
  setRunMode: (mode: 'real' | 'simulation') => void;
  handleRegister: (e: React.FormEvent) => void;
  handleLogin: (e: React.FormEvent) => void;
}

export default function AuthPanel({
  email,
  setEmail,
  password,
  setPassword,
  mfaCode,
  setMfaCode,
  isRegistering,
  setIsRegistering,
  isMfaRequired,
  setIsMfaRequired,
  loading,
  runMode,
  setRunMode,
  handleRegister,
  handleLogin,
}: AuthPanelProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 relative z-10 select-none">
      {/* Decorative Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />

      <GlassCard className="w-full max-w-[440px] border-white/10 glow-indigo relative overflow-hidden">
        {/* Neon Gradient Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
        
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-14 h-14 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl flex items-center justify-center mb-4 transition-all duration-500 hover:scale-105 hover:border-indigo-500/60 shadow-[0_0_20px_rgba(99,102,241,0.15)]">
            <ShieldAlert className="w-7 h-7 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white m-0">FortifyPay Console</h1>
          <p className="text-gray-400 text-xs mt-1 max-w-[280px]">
            AI-Enhanced Microservices Ledger & Security Threat Shield
          </p>
          
          {/* Mode Switcher */}
          <div className="mt-5 p-1 bg-black/45 rounded-xl flex border border-white/5 shadow-inner">
            <button 
              type="button"
              onClick={() => setRunMode('simulation')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all font-semibold cursor-pointer ${
                runMode === 'simulation' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5" />
              Simulation (Offline)
            </button>
            <button 
              type="button"
              onClick={() => setRunMode('real')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg transition-all font-semibold cursor-pointer ${
                runMode === 'real' 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              Live API (Localhost)
            </button>
          </div>
          <span className="text-[10px] text-gray-500 mt-2">
            {runMode === 'simulation' 
              ? '⚡ Runs ledger processes and threat simulations locally in sandbox.' 
              : '🔌 Interacts directly with local microservices (Ports 8001-8003).'}
          </span>
        </div>

        {isMfaRequired ? (
          /* MFA Authentication Challenge */
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="text-center bg-indigo-950/20 border border-indigo-500/20 rounded-xl p-4 mb-4">
              <KeyRound className="w-8 h-8 text-indigo-400 mx-auto mb-2 animate-bounce" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">MFA Challenge Requested</h3>
              <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                Security policy requires authenticating this identity. Enter the 6-digit code from your device.
              </p>
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                Authenticator Token
              </label>
              <input 
                type="text" 
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="000 000"
                maxLength={6}
                className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl px-4 py-3.5 text-center text-2xl tracking-[0.4em] text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono shadow-inner"
                required
                autoFocus
              />
            </div>
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold rounded-xl py-3.5 shadow-lg shadow-indigo-600/15 hover:shadow-indigo-600/25 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border-0"
            >
              {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : "Verify Identity"}
            </button>
            <button 
              type="button" 
              onClick={() => setIsMfaRequired(false)}
              className="w-full text-center text-xs text-gray-500 hover:text-white transition-all bg-transparent border-0 cursor-pointer"
            >
              Cancel & Go Back
            </button>
          </form>
        ) : (
          /* Register & Login Fields */
          <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-5">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                Identity Email Address
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@fortifypay.com"
                  className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl pl-11 pr-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                Secure Account Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl pl-11 pr-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
                  required
                />
              </div>
              {isRegistering && (
                <p className="text-[10px] text-gray-500 mt-1.5 leading-relaxed">
                  Password must contain at least 12 characters to pass compliance policies.
                </p>
              )}
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold rounded-xl py-3.5 shadow-lg shadow-indigo-600/15 hover:shadow-indigo-600/25 transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer border-0"
            >
              {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : (
                isRegistering ? "Register Core Credentials" : "Authorize Console Session"
              )}
            </button>

            <div className="text-center mt-6 border-t border-white/5 pt-4">
              <button 
                type="button"
                onClick={() => {
                  setIsRegistering(!isRegistering);
                }}
                className="text-xs text-indigo-400 hover:text-indigo-300 transition-all font-semibold bg-transparent border-0 cursor-pointer"
              >
                {isRegistering ? "Existing Security Identity? Sign In" : "Register New Security Profile"}
              </button>
            </div>
          </form>
        )}
      </GlassCard>
    </div>
  );
}
