import { 
  CheckCircle2, 
  QrCode, 
  Copy,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';
import type { UserProfile, MfaSetupData } from '../types';
import GlassCard from './GlassCard';

interface MfaSettingsProps {
  userProfile: UserProfile | null;
  isSettingUpMfa: boolean;
  setIsSettingUpMfa: (setup: boolean) => void;
  mfaSetupData: MfaSetupData | null;
  mfaCode: string;
  setMfaCode: (code: string) => void;
  handleSetupMfa: () => void;
  handleVerifyMfaSetup: () => void;
  triggerSuccess: (msg: string) => void;
}

export default function MfaSettings({
  userProfile,
  isSettingUpMfa,
  setIsSettingUpMfa,
  mfaSetupData,
  mfaCode,
  setMfaCode,
  handleSetupMfa,
  handleVerifyMfaSetup,
  triggerSuccess,
}: MfaSettingsProps) {
  
  const handleCopySecret = () => {
    if (mfaSetupData?.secret) {
      navigator.clipboard.writeText(mfaSetupData.secret);
      triggerSuccess("Authenticator secret key copied to clipboard.");
    }
  };

  return (
    <GlassCard 
      title="Multi-Factor Authentication Control"
      className="glow-indigo relative overflow-hidden"
      headerActions={
        <div className={`flex items-center gap-1.5 text-[9px] px-2.5 py-1 rounded-md font-bold uppercase tracking-wider border ${
          userProfile?.is_mfa_enabled 
            ? 'bg-emerald-950/20 text-emerald-400 border-emerald-500/20' 
            : 'bg-rose-950/20 text-rose-400 border-rose-500/20'
        }`}>
          {userProfile?.is_mfa_enabled ? (
            <>
              <ShieldCheck className="w-3.5 h-3.5" />
              Active Protection
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5" />
              Identity Vulnerable
            </>
          )}
        </div>
      }
    >
      <div className="space-y-5 select-none">
        
        {userProfile?.is_mfa_enabled ? (
          <div className="bg-emerald-950/10 border border-emerald-500/20 rounded-2xl p-5 flex items-start gap-4">
            <div className="w-10 h-10 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(16,185,129,0.15)]">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">TOTP Security Enforced</h4>
              <p className="text-[11px] text-gray-400 leading-relaxed mt-1">
                Your console account is fully protected under regulatory compliance policies (PCI-DSS v4.0).
              </p>
            </div>
          </div>
        ) : (
          <div>
            <p className="text-xs text-gray-400 leading-relaxed">
              MFA authentication is strongly recommended to protect financial ledgers and restrict SecOps action permissions.
            </p>
            
            {!isSettingUpMfa ? (
              <button 
                onClick={handleSetupMfa}
                className="mt-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl px-5 py-3 text-xs transition-all cursor-pointer border-0 shadow-lg shadow-indigo-600/10 active:scale-[0.98] hover:-translate-y-0.5"
              >
                Enroll MFA Token
              </button>
            ) : (
              <div className="mt-4 bg-black/40 border border-white/5 p-5 rounded-2xl space-y-5 animate-slideDown">
                
                {/* Steps banner */}
                <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                  <QrCode className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Configure Authenticator App</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                  
                  {/* Simulated QR Code Card */}
                  <div className="bg-white p-3 rounded-2xl flex flex-col items-center justify-center border border-gray-200 shadow-inner">
                    <span className="text-[8px] text-gray-900 font-extrabold uppercase tracking-widest font-mono mb-2">
                      TOTP Config Scan
                    </span>
                    <div className="w-28 h-28 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center text-gray-400 font-mono text-[10px] select-none p-2 bg-gray-50/50">
                      <QrCode className="w-8 h-8 text-gray-300 mb-1" />
                      <span className="text-[8px] font-bold text-center truncate w-24">FortifyPay Key</span>
                    </div>
                  </div>

                  {/* Manual Key info */}
                  <div className="space-y-4">
                    <div>
                      <span className="block text-[9px] text-gray-500 uppercase tracking-widest font-bold">
                        Manual Enrollment Secret
                      </span>
                      <div className="flex items-center justify-between bg-black/60 border border-white/5 rounded-xl px-3 py-2.5 mt-1.5">
                        <span className="text-xs text-indigo-400 font-mono font-bold select-all truncate max-w-[120px] sm:max-w-none">
                          {mfaSetupData?.secret || 'JBSWY3DPEHPK3PXP'}
                        </span>
                        <button 
                          onClick={handleCopySecret}
                          className="p-1 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg border-0 bg-transparent cursor-pointer shrink-0"
                          title="Copy to clipboard"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[9px] text-gray-500 uppercase tracking-widest font-bold mb-2">
                        Enter 6-Digit Code
                      </label>
                      <input 
                        type="text" 
                        placeholder="000 000"
                        maxLength={6}
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className="w-full bg-black/50 border border-white/5 focus:border-indigo-500/50 rounded-xl px-3 py-2 text-center text-sm tracking-widest text-white outline-none font-mono focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                </div>

                {/* Submitting buttons */}
                <div className="flex justify-end gap-3 border-t border-white/5 pt-4">
                  <button 
                    onClick={() => setIsSettingUpMfa(false)}
                    className="bg-transparent hover:bg-white/5 text-gray-400 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border border-white/5 hover:border-white/10 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleVerifyMfaSetup}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-all cursor-pointer border-0 shadow-lg shadow-indigo-600/10 active:scale-[0.98]"
                  >
                    Verify Code
                  </button>
                </div>

              </div>
            )}
          </div>
        )}

      </div>
    </GlassCard>
  );
}
