import React, { useState } from 'react';
import { 
  CheckCircle, 
  AlertTriangle 
} from 'lucide-react';
import Sidebar from './components/Sidebar';
import AuthPanel from './components/AuthPanel';
import DashboardOverview from './components/DashboardOverview';
import LedgerSection from './components/LedgerSection';
import SecOpsSection from './components/SecOpsSection';
import TelemetryConsole from './components/TelemetryConsole';
import MfaSettings from './components/MfaSettings';
import type { Wallet, Transaction, SecurityLog, UserProfile, MfaSetupData, SoarAction } from './types';

// --- API Configurations ---
const API_AUTH = 'http://localhost:8001/auth';
const API_WALLET = 'http://localhost:8002/wallets';
const API_TRANSACTION = 'http://localhost:8003/transactions';

export default function App() {
  // --- Auth States ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isMfaRequired, setIsMfaRequired] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  // --- MFA Setup States ---
  const [mfaSetupData, setMfaSetupData] = useState<MfaSetupData | null>(null);
  const [isSettingUpMfa, setIsSettingUpMfa] = useState(false);

  // --- App States ---
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [systemLogs, setSystemLogs] = useState<SecurityLog[]>(() => {
    const now = new Date().toLocaleTimeString();
    return [
      { timestamp: now, message: "AI intrusion models calibrated and running.", type: 'success' },
      { timestamp: now, message: "SOAR orchestration policies validated.", type: 'info' }
    ];
  });
  const [activeTab, setActiveTab] = useState<'overview' | 'wallet' | 'secops'>('overview');
  
  // --- Transfer States ---
  const [selectedSourceWallet, setSelectedSourceWallet] = useState('');
  const [destinationWalletId, setDestinationWalletId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferCurrency, setTransferCurrency] = useState('USD');
  const [transferDesc, setTransferDesc] = useState('');
  const generateIdempotencyKeyRaw = () => {
    return Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  };
  const [clientIdempotencyKey, setClientIdempotencyKey] = useState(generateIdempotencyKeyRaw);

  // --- Deposit States ---
  const [depositAmount, setDepositAmount] = useState('1000');
  const [depositCurrency, setDepositCurrency] = useState('USD');

  // --- Mode State (Real API vs Simulated Mode) ---
  const [runMode, setRunMode] = useState<'real' | 'simulation'>('simulation');

  // --- IDS Stats (for Simulator Console) ---
  const [tabularScore, setTabularScore] = useState(0.05);
  const [sequenceScore, setSequenceScore] = useState(0.08);
  const [blockedIps, setBlockedIps] = useState<string[]>(['198.51.100.42']);
  const [ipAddress, setIpAddress] = useState('192.168.1.84');
  const [actionHistory, setActionHistory] = useState<SoarAction[]>([]);

  // --- UI Notification States ---
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Generate a random Idempotency key on load & reset
  const regenerateIdempotencyKey = () => {
    setClientIdempotencyKey(generateIdempotencyKeyRaw());
  };


  // --- Show Temporary Message Alert ---
  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 5000);
  };

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(null), 5000);
  };

  // --- Simulated Logic Event dispatch for Sandbox Mode ---
  const addSecurityLog = (message: string, type: SecurityLog['type']) => {
    const time = new Date().toLocaleTimeString();
    setSystemLogs(prev => [{ timestamp: time, message, type }, ...prev]);
  };

  const addSOARAction = (type: string, details: string) => {
    const time = new Date().toLocaleTimeString();
    setActionHistory(prev => [{ time, type, details }, ...prev]);
  };

  // Clear system telemetry stream
  const clearLogs = () => {
    setSystemLogs([]);
    triggerSuccess("Telemetry log buffer cleared.");
  };

  // ==========================================================================
  // API Logic Handlers (Runs Real mode or simulates elegantly)
  // ==========================================================================

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    addSecurityLog(`Onboarding attempt for ${email}`, 'info');

    if (runMode === 'simulation') {
      setTimeout(() => {
        setLoading(false);
        setIsRegistering(false);
        triggerSuccess("Account successfully registered! Please log in.");
        addSecurityLog(`User profile created for ${email}`, 'success');
      }, 800);
      return;
    }

    try {
      const response = await fetch(`${API_AUTH}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, full_name: email.split('@')[0] || 'Console User' })
      });
      const data = await response.json();
      setLoading(false);

      if (!response.ok) {
        throw new Error(data.detail || "Registration failed");
      }

      setIsRegistering(false);
      triggerSuccess("Registration complete. Log in below.");
    } catch (err: unknown) {
      setLoading(false);
      triggerError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    addSecurityLog(`Login request from ${email}`, 'info');

    if (runMode === 'simulation') {
      setTimeout(() => {
        setLoading(false);
        if (email === "admin@fortifypay.com" && mfaCode !== "123456" && !isMfaRequired) {
          setIsMfaRequired(true);
          triggerSuccess("MFA code required for admin account.");
          return;
        }
        
        setIsAuthenticated(true);
        setToken("simulated_jwt_token_payload");
        setUserProfile({
          email: email,
          role: email.includes("admin") ? "admin" : "user",
          is_mfa_enabled: isMfaRequired || email.includes("admin")
        });
        
        // Mock initial wallets
        setWallets([
          { id: "e037c86a-72ef-4171-87ee-c48f864e2621", user_id: "u123", balance: 5000.00, currency: "USD", is_frozen: false, created_at: new Date().toISOString() },
          { id: "cb56db1e-7b71-42e1-888e-17ee27618db0", user_id: "u123", balance: 450.00, currency: "GBP", is_frozen: false, created_at: new Date().toISOString() }
        ]);
        triggerSuccess(`Logged in as ${email}`);
        addSecurityLog(`MFA Verification success. Issued JWT for ${email}`, 'success');
      }, 800);
      return;
    }

    try {
      const response = await fetch(`${API_AUTH}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, mfa_code: mfaCode || null })
      });
      const data = await response.json();
      setLoading(false);

      if (!response.ok) {
        if (data.detail === "MFA_REQUIRED") {
          setIsMfaRequired(true);
          return;
        }
        throw new Error(data.detail || "Authentication failed");
      }

      setToken(data.access_token);
      setIsAuthenticated(true);
      
      // Fetch profile details
      const profRes = await fetch(`${API_AUTH}/me`, {
        headers: { 'Authorization': `Bearer ${data.access_token}` }
      });
      const prof = await profRes.json();
      setUserProfile(prof);

      // Load Wallets
      loadWallets(data.access_token);
      triggerSuccess("Login Successful.");
    } catch (err: unknown) {
      setLoading(false);
      triggerError(err instanceof Error ? err.message : String(err));
    }
  };

  const loadWallets = async (accessToken: string) => {
    try {
      const response = await fetch(`${API_WALLET}/me`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      const data = await response.json();
      if (response.ok) {
        setWallets(data);
        if (data.length > 0) {
          setSelectedSourceWallet(data[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateWallet = async (currencyCode: string) => {
    if (runMode === 'simulation') {
      const newW: Wallet = {
        id: crypto.randomUUID(),
        user_id: "user_simulated",
        balance: 0.00,
        currency: currencyCode.toUpperCase(),
        is_frozen: false,
        created_at: new Date().toISOString()
      };
      setWallets(prev => [...prev, newW]);
      triggerSuccess(`Created new wallet: ${currencyCode.toUpperCase()}`);
      addSecurityLog(`Wallet instance spawned in ledger: ${currencyCode}`, 'success');
      return;
    }

    try {
      const response = await fetch(API_WALLET, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currency: currencyCode })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail);
      
      loadWallets(token!);
      triggerSuccess("Created Wallet successfully.");
    } catch (err: unknown) {
      triggerError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeposit = async () => {
    if (!selectedSourceWallet) {
      triggerError("Please select a wallet to deposit to.");
      return;
    }
    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) {
      triggerError("Enter a valid deposit amount.");
      return;
    }

    if (runMode === 'simulation') {
      setWallets(prev => prev.map(w => {
        if (w.id === selectedSourceWallet) {
          return { ...w, balance: w.balance + amt };
        }
        return w;
      }));
      
      const newTx: Transaction = {
        id: crypto.randomUUID(),
        source_wallet_id: null,
        destination_wallet_id: selectedSourceWallet,
        amount: amt,
        currency: depositCurrency,
        type: 'deposit',
        status: 'success',
        description: 'Sandbox Test Deposit',
        created_at: new Date().toISOString()
      };
      setTransactions(prev => [newTx, ...prev]);
      triggerSuccess(`Sandbox funds added: +${amt} ${depositCurrency}`);
      addSecurityLog(`Simulated deposit completed on wallet ${selectedSourceWallet.substring(0,8)}`, 'info');
      return;
    }

    try {
      const response = await fetch(`${API_WALLET}/deposit`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Idempotency-Key': clientIdempotencyKey
        },
        body: JSON.stringify({
          wallet_id: selectedSourceWallet,
          amount: amt,
          currency: depositCurrency,
          description: "Sandbox Deposit"
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail);
      
      loadWallets(token!);
      regenerateIdempotencyKey();
      triggerSuccess("Deposit successful!");
    } catch (err: unknown) {
      triggerError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSourceWallet || !destinationWalletId || !transferAmount) {
      triggerError("Please fill out all fields.");
      return;
    }
    const amt = parseFloat(transferAmount);
    if (isNaN(amt) || amt <= 0) {
      triggerError("Invalid transfer amount.");
      return;
    }

    setLoading(true);

    if (runMode === 'simulation') {
      setTimeout(() => {
        setLoading(false);
        const source = wallets.find(w => w.id === selectedSourceWallet);
        if (!source) {
          triggerError("Source wallet not found.");
          return;
        }

        if (source.balance < amt) {
          triggerError("Insufficient funds.");
          addSecurityLog(`Declined transfer: Insufficient funds (${source.balance} < ${amt})`, 'warning');
          return;
        }

        // Apply Tabular check simulator parameters
        if (amt >= 500000) {
          setTabularScore(0.96);
          setBlockedIps(prev => [...prev, ipAddress]);
          addSecurityLog(`AI SECURITY INCIDENT: Isolation Forest flag. Threat level 0.96`, 'danger');
          addSOARAction("K8s Block IP", `Client IP ${ipAddress} isolated via NetworkPolicy: deny-ip-${ipAddress.replace(/\./g, '-')}`);
          addSOARAction("Slack Alert", `Incident alert broadcasted to channel #secops-alerts.`);
          addSOARAction("GitHub Issue", `Ticket raised in repo: Security Incident: Anomaly detected from ${ipAddress}`);
          triggerError("TRANSACTION BLOCKED BY AI IDS. IP ISOLATION TRIGGERED.");
          return;
        }

        // Regular Transfer execution
        setWallets(prev => prev.map(w => {
          if (w.id === selectedSourceWallet) {
            return { ...w, balance: w.balance - amt };
          }
          // If destination wallet is in our local list, credit it too
          if (w.id === destinationWalletId) {
            return { ...w, balance: w.balance + amt };
          }
          return w;
        }));

        const newTx: Transaction = {
          id: crypto.randomUUID(),
          source_wallet_id: selectedSourceWallet,
          destination_wallet_id: destinationWalletId,
          amount: amt,
          currency: transferCurrency,
          type: 'transfer',
          status: 'success',
          description: transferDesc,
          created_at: new Date().toISOString()
        };

        setTransactions(prev => [newTx, ...prev]);
        triggerSuccess(`Transfer successful! Transaction ID: ${newTx.id.substring(0, 8)}`);
        addSecurityLog(`Ledger balance adjusted: -${amt} ${transferCurrency} to destination`, 'success');
        regenerateIdempotencyKey();
      }, 1000);
      return;
    }

    try {
      const response = await fetch(`${API_TRANSACTION}/transfer`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Idempotency-Key': clientIdempotencyKey
        },
        body: JSON.stringify({
          source_wallet_id: selectedSourceWallet,
          destination_wallet_id: destinationWalletId,
          amount: amt,
          currency: transferCurrency,
          description: transferDesc
        })
      });
      const data = await response.json();
      setLoading(false);

      if (!response.ok) {
        throw new Error(data.detail || "Transaction failed");
      }

      loadWallets(token!);
      regenerateIdempotencyKey();
      triggerSuccess("Transfer completed successfully.");
    } catch (err: unknown) {
      setLoading(false);
      const msg = err instanceof Error ? err.message : String(err);
      triggerError(msg);
      addSecurityLog(`Transfer failed: ${msg}`, 'warning');
    }
  };

  // --- MFA Setup Logic ---
  const handleSetupMfa = async () => {
    setIsSettingUpMfa(true);
    if (runMode === 'simulation') {
      setMfaSetupData({
        secret: "JBSWY3DPEHPK3PXP",
        provisioning_uri: "otpauth://totp/FortifyPay:test@example.com?secret=JBSWY3DPEHPK3PXP&issuer=FortifyPay"
      });
      return;
    }

    try {
      const response = await fetch(`${API_AUTH}/mfa/enable`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setMfaSetupData(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleVerifyMfaSetup = async () => {
    if (runMode === 'simulation') {
      setUserProfile(prev => prev ? { ...prev, is_mfa_enabled: true } : null);
      setIsSettingUpMfa(false);
      setMfaSetupData(null);
      triggerSuccess("MFA successfully configured!");
      addSecurityLog("MFA enrollment complete. Token status ACTIVE.", "success");
      return;
    }

    try {
      const response = await fetch(`${API_AUTH}/mfa/verify`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ code: mfaCode })
      });
      if (response.ok) {
        setUserProfile(prev => prev ? { ...prev, is_mfa_enabled: true } : null);
        setIsSettingUpMfa(false);
        setMfaSetupData(null);
        triggerSuccess("MFA Verified and active.");
      } else {
        triggerError("Invalid MFA configuration code.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ==========================================================================
  // Threat Simulators (SecOps View Actions)
  // ==========================================================================

  const runNormalSimulation = () => {
    addSecurityLog("Initiating standard flow simulation: transaction validation check.", "info");
    setTabularScore(0.04 + Math.random() * 0.05);
    setSequenceScore(0.02 + Math.random() * 0.04);
    triggerSuccess("Standard requests dispatched successfully.");
  };

  const runHighValueAnomalySimulation = () => {
    addSecurityLog("ATTACK SIMULATION: Dispatching transfer request value $8,500,000.", "warning");
    setTabularScore(0.97);
    
    setTimeout(() => {
      setBlockedIps(prev => [...prev, ipAddress]);
      addSecurityLog(`AI IDS CRITICAL ALARM: Isolation Forest trigger [Tabular Anomaly]`, 'danger');
      addSOARAction("K8s Block IP", `Policy deny-ip-${ipAddress.replace(/\./g, '-')} updated to drop packets from ${ipAddress}`);
      addSOARAction("Slack Alert", `Webhook posted to SecOps channel: Anomaly detected on trace.`);
      addSOARAction("GitHub Issue", `Created incident issue #102: Threat anomaly detected from IP ${ipAddress}`);
      triggerError("Automated intrusion response triggered. Network blocked.");
    }, 1200);
  };

  const runSequenceAnomalySimulation = () => {
    addSecurityLog("ATTACK SIMULATION: Triggering high-frequency authentication loops.", "warning");
    setSequenceScore(0.99);

    setTimeout(() => {
      setBlockedIps(prev => [...prev, ipAddress]);
      addSecurityLog(`AI IDS CRITICAL ALARM: LSTM Seq Autoencoder anomaly detected. Pathway: [1, 1, 1, 1, 1]`, 'danger');
      addSOARAction("K8s Block IP", `Dynamic rule deny-ip-${ipAddress.replace(/\./g, '-')} deployed.`);
      addSOARAction("Slack Alert", `Slack channel notified of brute force threat.`);
      addSOARAction("GitHub Issue", `Opened GitHub Incident #103: Sequence attack mitigation executed.`);
      triggerError("Automated Seq Anomaly lockdown applied. Client access denied.");
    }, 1200);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setToken(null);
    setUserProfile(null);
    setIsMfaRequired(false);
    setMfaCode('');
    setWallets([]);
    setTransactions([]);
    addSecurityLog("User logged out. Session terminated.", 'info');
  };

  // ==========================================================================
  // Layout Rendering
  // ==========================================================================

  return (
    <div className="min-h-screen bg-[#030408] bg-grid-mesh flex flex-col font-sans relative text-[#f3f4f6]">
      
      {/* Absolute Ambient Background Lights */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[150px] pointer-events-none z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-violet-900/10 rounded-full blur-[150px] pointer-events-none z-0" />

      {/* Global Toast Notifications */}
      {successMsg && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-emerald-950/90 border border-emerald-500/40 text-emerald-300 px-5 py-3.5 rounded-2xl shadow-xl backdrop-blur-md animate-slideIn">
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-bold">{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 bg-rose-950/90 border border-rose-500/40 text-rose-300 px-5 py-3.5 rounded-2xl shadow-xl backdrop-blur-md animate-slideIn">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <span className="text-xs font-bold">{errorMsg}</span>
        </div>
      )}

      {!isAuthenticated ? (
        <AuthPanel
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          mfaCode={mfaCode}
          setMfaCode={setMfaCode}
          isRegistering={isRegistering}
          setIsRegistering={setIsRegistering}
          isMfaRequired={isMfaRequired}
          setIsMfaRequired={setIsMfaRequired}
          loading={loading}
          runMode={runMode}
          setRunMode={setRunMode}
          handleRegister={handleRegister}
          handleLogin={handleLogin}
        />
      ) : (
        <div className="flex-1 flex min-h-screen relative z-10">
          
          <Sidebar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            runMode={runMode}
            userProfile={userProfile}
            handleLogout={handleLogout}
          />

          <div className="flex-1 flex flex-col min-w-0">
            {/* Top Workspace Header */}
            <header className="h-20 bg-black/20 border-b border-white/5 px-8 flex items-center justify-between shrink-0 select-none">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 uppercase tracking-widest font-extrabold font-mono">Workspace /</span>
                <span className="text-xs text-white font-extrabold tracking-wider uppercase font-mono">
                  {activeTab === 'overview' ? 'Dashboard Overview' : activeTab === 'wallet' ? 'Ledger Wallets' : 'AI Threat Shield'}
                </span>
              </div>

              {/* Top Banner stats */}
              <div className="flex items-center gap-6">
                <div className="hidden md:flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 neon-pulse-emerald" />
                  <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                    {runMode === 'simulation' ? 'Simulation Sandbox ACTIVE' : 'Local Core APIs CONNECTED'}
                  </span>
                </div>
              </div>
            </header>

            {/* Main scrollable body */}
            <main className="flex-1 overflow-y-auto p-8 max-w-7xl mx-auto w-full">
              {activeTab === 'overview' && (
                <DashboardOverview
                  wallets={wallets}
                  transactions={transactions}
                  tabularScore={tabularScore}
                  sequenceScore={sequenceScore}
                  ipAddress={ipAddress}
                  runMode={runMode}
                  setActiveTab={setActiveTab}
                />
              )}

              {activeTab === 'wallet' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2 space-y-6">
                      <LedgerSection
                        wallets={wallets}
                        transactions={transactions}
                        selectedSourceWallet={selectedSourceWallet}
                        setSelectedSourceWallet={setSelectedSourceWallet}
                        destinationWalletId={destinationWalletId}
                        setDestinationWalletId={setDestinationWalletId}
                        transferAmount={transferAmount}
                        setTransferAmount={setTransferAmount}
                        transferCurrency={transferCurrency}
                        setTransferCurrency={setTransferCurrency}
                        transferDesc={transferDesc}
                        setTransferDesc={setTransferDesc}
                        clientIdempotencyKey={clientIdempotencyKey}
                        regenerateIdempotencyKey={regenerateIdempotencyKey}
                        depositAmount={depositAmount}
                        setDepositAmount={setDepositAmount}
                        depositCurrency={depositCurrency}
                        setDepositCurrency={setDepositCurrency}
                        handleCreateWallet={handleCreateWallet}
                        handleDeposit={handleDeposit}
                        handleTransfer={handleTransfer}
                        loading={loading}
                      />
                      
                      <MfaSettings
                        userProfile={userProfile}
                        isSettingUpMfa={isSettingUpMfa}
                        setIsSettingUpMfa={setIsSettingUpMfa}
                        mfaSetupData={mfaSetupData}
                        mfaCode={mfaCode}
                        setMfaCode={setMfaCode}
                        handleSetupMfa={handleSetupMfa}
                        handleVerifyMfaSetup={handleVerifyMfaSetup}
                        triggerSuccess={triggerSuccess}
                      />
                    </div>
                    
                    <div className="xl:col-span-1">
                      <TelemetryConsole
                        systemLogs={systemLogs}
                        clearLogs={clearLogs}
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'secops' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2">
                      <SecOpsSection
                        tabularScore={tabularScore}
                        sequenceScore={sequenceScore}
                        ipAddress={ipAddress}
                        setIpAddress={setIpAddress}
                        runNormalSimulation={runNormalSimulation}
                        runHighValueAnomalySimulation={runHighValueAnomalySimulation}
                        runSequenceAnomalySimulation={runSequenceAnomalySimulation}
                        actionHistory={actionHistory}
                        blockedIps={blockedIps}
                      />
                    </div>
                    
                    <div className="xl:col-span-1">
                      <TelemetryConsole
                        systemLogs={systemLogs}
                        clearLogs={clearLogs}
                      />
                    </div>
                  </div>
                </div>
              )}
            </main>

            {/* Footer Branding */}
            <footer className="h-14 bg-black/20 border-t border-white/5 px-8 flex items-center justify-between text-[10px] text-gray-500 shrink-0 select-none">
              <span>&copy; 2026 FortifyPay Technology Group. PCI-DSS v4.0 Compliant.</span>
              <span className="hidden sm:inline font-mono">Shield Engine: IsolationForest-v2 & LSTMAuto-v1</span>
            </footer>

          </div>
        </div>
      )}
    </div>
  );
}
