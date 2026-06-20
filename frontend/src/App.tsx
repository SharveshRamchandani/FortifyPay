import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Wallet as WalletIcon, 
  Send, 
  Lock, 
  User, 
  Plus, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle, 
  Server, 
  LogOut,
  Sliders,
  Play,
  Skull,
  Eye,
  Database,
  MessageSquare,
  GitPullRequest
} from 'lucide-react';

// --- Type Definitions (TypeScript Strict Mode) ---

interface Wallet {
  id: string;
  user_id: string;
  balance: number;
  currency: string;
  is_frozen: boolean;
  created_at: string;
}

interface Transaction {
  id: string;
  source_wallet_id: string | null;
  destination_wallet_id: string | null;
  amount: number;
  currency: string;
  type: string;
  status: string;
  description: string | null;
  created_at: string;
}

interface SecurityLog {
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'danger' | 'success';
}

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
  const [userProfile, setUserProfile] = useState<{ email: string; role: string; is_mfa_enabled: boolean } | null>(null);
  
  // --- MFA Setup States ---
  const [mfaSetupData, setMfaSetupData] = useState<{ secret: string; provisioning_uri: string } | null>(null);
  const [isSettingUpMfa, setIsSettingUpMfa] = useState(false);

  // --- App States ---
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [systemLogs, setSystemLogs] = useState<SecurityLog[]>([]);
  const [activeTab, setActiveTab] = useState<'wallet' | 'secops'>('wallet');
  
  // --- Transfer States ---
  const [selectedSourceWallet, setSelectedSourceWallet] = useState('');
  const [destinationWalletId, setDestinationWalletId] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferCurrency, setTransferCurrency] = useState('USD');
  const [transferDesc, setTransferDesc] = useState('');
  const [clientIdempotencyKey, setClientIdempotencyKey] = useState('');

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
  const [actionHistory, setActionHistory] = useState<{ time: string; type: string; details: string }[]>([]);

  // --- UI Notification States ---
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Generate a random Idempotency key on load & reset
  const regenerateIdempotencyKey = () => {
    const key = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    setClientIdempotencyKey(key);
  };

  useEffect(() => {
    regenerateIdempotencyKey();
    const now = new Date().toLocaleTimeString();
    setSystemLogs([
      { timestamp: now, message: "AI intrusion models calibrated and running.", type: 'success' },
      { timestamp: now, message: "SOAR orchestration policies validated.", type: 'info' }
    ]);
  }, []);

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
  const addSecurityLog = (message: string, type: 'info' | 'warning' | 'danger' | 'success') => {
    const time = new Date().toLocaleTimeString();
    setSystemLogs(prev => [{ timestamp: time, message, type }, ...prev]);
  };

  const addSOARAction = (type: string, details: string) => {
    const time = new Date().toLocaleTimeString();
    setActionHistory(prev => [{ time, type, details }, ...prev]);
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
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      setLoading(false);

      if (!response.ok) {
        throw new Error(data.detail || "Registration failed");
      }

      setIsRegistering(false);
      triggerSuccess("Registration complete. Log in below.");
    } catch (err: any) {
      setLoading(false);
      triggerError(err.message);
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
    } catch (err: any) {
      setLoading(false);
      triggerError(err.message);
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
    } catch (err: any) {
      triggerError(err.message);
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
      const response = await fetch(`${API_TRANSACTION}/deposit`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'X-Idempotency-Key': clientIdempotencyKey
        },
        body: JSON.stringify({
          destination_wallet_id: selectedSourceWallet,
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
    } catch (err: any) {
      triggerError(err.message);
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
    } catch (err: any) {
      setLoading(false);
      triggerError(err.message);
      addSecurityLog(`Transfer failed: ${err.message}`, 'warning');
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
    addSecurityLog("User logged out. Session destroyed.", 'info');
  };

  // ==========================================================================
  // Layout Rendering
  // ==========================================================================

  return (
    <div className="min-h-screen bg-[#07080c] flex flex-col font-sans relative">
      
      {/* Visual background lights */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-900/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-violet-900/10 rounded-full blur-[150px] pointer-events-none" />

      {/* Global Toast Notifications */}
      {successMsg && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 px-4 py-3 rounded-lg shadow-xl backdrop-blur-md animate-bounce">
          <CheckCircle className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-medium">{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-3 bg-rose-950/80 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-lg shadow-xl backdrop-blur-md">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
          <span className="text-sm font-medium">{errorMsg}</span>
        </div>
      )}

      {/* ----------------------------------------------------------------------
          1. AUTHENTICATION PAGES (Not Logged In)
          ---------------------------------------------------------------------- */}
      {!isAuthenticated ? (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md glass rounded-2xl shadow-2xl p-8 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            
            <div className="flex flex-col items-center mb-8">
              <div className="w-12 h-12 bg-indigo-600/20 border border-indigo-500/30 rounded-xl flex items-center justify-center mb-3">
                <ShieldAlert className="w-6 h-6 text-indigo-400" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white m-0">FortifyPay Sandbox</h1>
              <p className="text-gray-400 text-sm mt-1 text-center">Secure Core Ledger & AI Security Shield</p>
              
              {/* Mode Selector */}
              <div className="mt-4 p-0.5 bg-gray-950 rounded-lg flex border border-gray-800">
                <button 
                  onClick={() => setRunMode('simulation')}
                  className={`px-3 py-1 text-xs rounded-md transition-all ${runMode === 'simulation' ? 'bg-indigo-600 text-white font-medium shadow' : 'text-gray-400 hover:text-white'}`}
                >
                  Simulation Mode (Offline)
                </button>
                <button 
                  onClick={() => setRunMode('real')}
                  className={`px-3 py-1 text-xs rounded-md transition-all ${runMode === 'real' ? 'bg-indigo-600 text-white font-medium shadow' : 'text-gray-400 hover:text-white'}`}
                >
                  Live APIs (Localhost)
                </button>
              </div>
            </div>

            {isMfaRequired ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div className="text-center bg-indigo-950/30 border border-indigo-500/20 rounded-xl p-4 mb-4">
                  <Lock className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
                  <h3 className="text-sm font-semibold text-white">MFA Authentication Challenge</h3>
                  <p className="text-xs text-gray-400 mt-1">Please enter the 6-digit verification code generated by your Authenticator app.</p>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Authenticator Code</label>
                  <input 
                    type="text" 
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="000000"
                    maxLength={6}
                    className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl px-4 py-3 text-center text-xl tracking-widest text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                    required
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl py-3 shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : "Verify Identity"}
                </button>
                <button 
                  type="button" 
                  onClick={() => setIsMfaRequired(false)}
                  className="w-full text-center text-xs text-gray-400 hover:text-white transition-all bg-transparent border-0"
                >
                  Go Back
                </button>
              </form>
            ) : (
              <form onSubmit={isRegistering ? handleRegister : handleLogin} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Email Address</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl pl-11 pr-4 py-3 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input 
                      type="password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl pl-11 pr-4 py-3 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                      required
                    />
                  </div>
                  {isRegistering && (
                    <p className="text-[10px] text-gray-500 mt-1">Must be at least 12 characters to satisfy compliance audits.</p>
                  )}
                </div>

                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl py-3 shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : (isRegistering ? "Create Secure Account" : "Access Console")}
                </button>

                <div className="text-center mt-6">
                  <button 
                    type="button"
                    onClick={() => {
                      setIsRegistering(!isRegistering);
                      setErrorMsg(null);
                    }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 transition-all font-medium bg-transparent border-0 cursor-pointer"
                  >
                    {isRegistering ? "Already have an account? Log In" : "Need a security profile? Register"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : (
        // --------------------------------------------------------------------
        // 2. MAIN APPLICATION CONSOLE (Logged In)
        // --------------------------------------------------------------------
        <div className="flex-1 flex flex-col">
          
          {/* Header Dashboard Banner */}
          <header className="glass border-b border-gray-800 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-indigo-600/20 border border-indigo-500/40 rounded-lg flex items-center justify-center">
                <ShieldAlert className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <span className="text-sm font-bold text-white tracking-wider uppercase">FortifyPay SecOps</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-[10px] text-gray-400 font-medium">IDS Shield ACTIVE ({runMode === 'simulation' ? 'SimMode' : 'APIMode'})</span>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex bg-gray-950 p-1 rounded-lg border border-gray-800">
              <button 
                onClick={() => setActiveTab('wallet')}
                className={`flex items-center gap-2 px-4 py-1.5 text-xs rounded-md font-medium transition-all ${activeTab === 'wallet' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
              >
                <WalletIcon className="w-3.5 h-3.5" />
                Ledger Wallets
              </button>
              <button 
                onClick={() => setActiveTab('secops')}
                className={`flex items-center gap-2 px-4 py-1.5 text-xs rounded-md font-medium transition-all ${activeTab === 'secops' ? 'bg-indigo-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
              >
                <Sliders className="w-3.5 h-3.5" />
                AI Threat Simulator
              </button>
            </div>

            {/* Profile actions */}
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-xs text-white font-medium">{userProfile?.email}</p>
                <span className="text-[10px] bg-indigo-950 border border-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold">
                  {userProfile?.role}
                </span>
              </div>
              
              <button 
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-white bg-gray-950 hover:bg-gray-900 border border-gray-800 rounded-lg transition-all"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Core Content Area */}
          <main className="flex-1 p-6 grid grid-cols-1 xl:grid-cols-3 gap-6 max-w-7xl mx-auto w-full">
            
            {/* Left and Middle column */}
            <div className="xl:col-span-2 space-y-6">
              
              {activeTab === 'wallet' ? (
                <>
                  {/* Wallets Display Section */}
                  <div className="glass rounded-xl p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <WalletIcon className="w-5 h-5 text-indigo-400" />
                        <h2 className="text-lg font-bold text-white m-0">Asset Ledgers</h2>
                      </div>
                      
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleCreateWallet('USD')}
                          className="flex items-center gap-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> USD Wallet
                        </button>
                        <button 
                          onClick={() => handleCreateWallet('EUR')}
                          className="flex items-center gap-1.5 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> EUR Wallet
                        </button>
                      </div>
                    </div>

                    {wallets.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <Database className="w-8 h-8 mx-auto mb-2 text-gray-700" />
                        <p className="text-sm">No ledger accounts registered yet. Click buttons above to deploy.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {wallets.map((wallet) => (
                          <div 
                            key={wallet.id} 
                            onClick={() => setSelectedSourceWallet(wallet.id)}
                            className={`glass rounded-xl p-5 border cursor-pointer transition-all ${
                              selectedSourceWallet === wallet.id 
                                ? 'border-indigo-500 ring-1 ring-indigo-500 shadow-indigo-600/10 bg-indigo-950/20' 
                                : 'border-gray-800 hover:border-gray-700'
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <span className="text-[10px] bg-gray-950 border border-gray-800 text-gray-400 px-2 py-0.5 rounded-md font-mono">
                                Wallet ID: {wallet.id.substring(0, 8)}...
                              </span>
                              {wallet.is_frozen && (
                                <span className="text-[10px] bg-rose-950 border border-rose-500/30 text-rose-400 px-2 py-0.5 rounded-md font-bold animate-pulse">
                                  FROZEN LOCK
                                </span>
                              )}
                            </div>
                            <div className="mt-4 flex items-baseline justify-between">
                              <div className="text-2xl font-bold text-white">
                                {wallet.currency === 'USD' ? '$' : wallet.currency === 'EUR' ? '€' : '£'}
                                {wallet.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </div>
                              <span className="text-xs text-indigo-400 font-bold uppercase tracking-wider">{wallet.currency}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Fund Sandbox Account */}
                  <div className="glass rounded-xl p-6 shadow-lg">
                    <div className="flex items-center gap-2 mb-4">
                      <Database className="w-5 h-5 text-indigo-400" />
                      <h2 className="text-lg font-bold text-white m-0">Sandbox Funding Connector</h2>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-4 items-end">
                      <div className="flex-1">
                        <label className="block text-xs text-gray-400 mb-1.5 uppercase font-medium">Select Amount to Mint</label>
                        <input 
                          type="number" 
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                        />
                      </div>
                      <div className="w-full sm:w-32">
                        <label className="block text-xs text-gray-400 mb-1.5 uppercase font-medium">Currency</label>
                        <select 
                          value={depositCurrency} 
                          onChange={(e) => setDepositCurrency(e.target.value)}
                          className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                        >
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                        </select>
                      </div>
                      <button 
                        onClick={handleDeposit}
                        className="w-full sm:w-auto bg-gray-950 hover:bg-gray-900 border border-gray-800 text-indigo-400 hover:text-indigo-300 font-semibold px-6 py-2.5 rounded-xl transition-all text-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        Mint Assets
                      </button>
                    </div>
                  </div>

                  {/* Send Funds Ledger Processor */}
                  <div className="glass rounded-xl p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <Send className="w-5 h-5 text-indigo-400" />
                        <h2 className="text-lg font-bold text-white m-0">Outbound Ledger Dispatch</h2>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-gray-500 uppercase font-mono">Idempotency-Key:</span>
                        <code className="text-[10px] bg-gray-950 border border-gray-800 text-indigo-300 px-2 py-0.5 rounded font-mono select-all">
                          {clientIdempotencyKey.substring(0, 12)}...
                        </code>
                        <button 
                          onClick={regenerateIdempotencyKey}
                          className="p-1 hover:bg-gray-800 text-gray-400 hover:text-white rounded border-0 bg-transparent"
                          title="Regenerate key to simulate fresh transaction retry"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <form onSubmit={handleTransfer} className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-gray-400 mb-1.5 uppercase font-medium">Source Wallet</label>
                          <select 
                            value={selectedSourceWallet} 
                            onChange={(e) => setSelectedSourceWallet(e.target.value)}
                            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                            required
                          >
                            <option value="">Select source wallet...</option>
                            {wallets.map(w => (
                              <option key={w.id} value={w.id}>{w.currency} - Bal: {w.balance.toFixed(2)} ({w.id.substring(0,8)})</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-gray-400 mb-1.5 uppercase font-medium">Destination Wallet (UUID)</label>
                          <input 
                            type="text" 
                            placeholder="e0000000-0000-0000-0000-000000000000"
                            value={destinationWalletId}
                            onChange={(e) => setDestinationWalletId(e.target.value)}
                            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm font-mono"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                          <label className="block text-xs text-gray-400 mb-1.5 uppercase font-medium">Transfer Amount</label>
                          <input 
                            type="number" 
                            placeholder="0.00"
                            step="0.0001"
                            value={transferAmount}
                            onChange={(e) => setTransferAmount(e.target.value)}
                            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-400 mb-1.5 uppercase font-medium">Currency</label>
                          <select 
                            value={transferCurrency}
                            onChange={(e) => setTransferCurrency(e.target.value)}
                            className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                          >
                            <option value="USD">USD</option>
                            <option value="EUR">EUR</option>
                            <option value="GBP">GBP</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-gray-400 mb-1.5 uppercase font-medium">Description</label>
                        <input 
                          type="text" 
                          placeholder="Reference details / reason for transfer"
                          value={transferDesc}
                          onChange={(e) => setTransferDesc(e.target.value)}
                          className="w-full bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-xl px-4 py-2.5 text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-sm"
                        />
                      </div>

                      <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl py-3 shadow-lg shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                      >
                        {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : (
                          <>
                            <Send className="w-4 h-4" /> Dispatch Transfer
                          </>
                        )}
                      </button>
                    </form>

                    {/* Recent Transactions List */}
                    <div className="mt-6 border-t border-gray-850 pt-6">
                      <h3 className="text-sm font-bold text-white mb-4">Recent Transaction History</h3>
                      {transactions.length === 0 ? (
                        <p className="text-xs text-gray-500">No transactions recorded in this session.</p>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                          {transactions.map(tx => (
                            <div key={tx.id} className="bg-gray-950 border border-gray-900 rounded-lg p-3 flex justify-between items-center text-xs">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className={`font-semibold capitalize ${tx.type === 'deposit' ? 'text-emerald-400' : 'text-indigo-400'}`}>
                                    {tx.type}
                                  </span>
                                  <span className="text-[10px] text-gray-500">({tx.id.substring(0,8)})</span>
                                </div>
                                <p className="text-[10px] text-gray-400 mt-1">
                                  {tx.source_wallet_id ? `From: ${tx.source_wallet_id.substring(0,8)}...` : 'External'} &rarr; To: {tx.destination_wallet_id?.substring(0,8)}...
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="font-bold text-white">
                                  {tx.type === 'deposit' ? '+' : '-'}{tx.amount.toFixed(2)} {tx.currency}
                                </span>
                                <span className="block text-[8px] text-emerald-400 mt-1 uppercase font-semibold">{tx.status}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                </>
              ) : (
                /* --------------------------------------------------------------------
                   SECOPS THREAT SIMULATOR DASHBOARD
                   -------------------------------------------------------------------- */
                <div className="space-y-6">
                  
                  {/* IDS AI Stats meters */}
                  <div className="glass rounded-xl p-6 shadow-lg">
                    <div className="flex items-center gap-2 mb-6">
                      <ShieldAlert className="w-5 h-5 text-indigo-400" />
                      <h2 className="text-lg font-bold text-white m-0">AI Intrusion Security Shield (Threat Real-Time Metrics)</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Metric 1 */}
                      <div className="bg-gray-950 border border-gray-850 rounded-xl p-5">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs text-gray-400 font-semibold uppercase">Tabular Anomaly Score (Isolation Forest)</span>
                          <span className={`text-sm font-bold font-mono ${tabularScore > 0.8 ? 'text-rose-500' : 'text-indigo-400'}`}>
                            {(tabularScore * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full h-3 bg-gray-900 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-1000 ${tabularScore > 0.8 ? 'bg-gradient-to-r from-orange-500 to-rose-600' : 'bg-gradient-to-r from-indigo-500 to-violet-600'}`}
                            style={{ width: `${tabularScore * 100}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-gray-500 mt-2">Analyzes request attributes: values, error frequency, durations, and request velocity.</p>
                      </div>

                      {/* Metric 2 */}
                      <div className="bg-gray-950 border border-gray-850 rounded-xl p-5">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs text-gray-400 font-semibold uppercase">Pathway Sequence Anomaly (LSTM Autoencoder)</span>
                          <span className={`text-sm font-bold font-mono ${sequenceScore > 0.8 ? 'text-rose-500' : 'text-indigo-400'}`}>
                            {(sequenceScore * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full h-3 bg-gray-900 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-1000 ${sequenceScore > 0.8 ? 'bg-gradient-to-r from-orange-500 to-rose-600' : 'bg-gradient-to-r from-indigo-500 to-violet-600'}`}
                            style={{ width: `${sequenceScore * 100}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-gray-500 mt-2">Analyzes behavior transitions. Flagged if users trigger anomalous endpoint request paths.</p>
                      </div>

                    </div>
                  </div>

                  {/* Simulator Controls Card */}
                  <div className="glass rounded-xl p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-2">
                        <Sliders className="w-5 h-5 text-indigo-400" />
                        <h2 className="text-lg font-bold text-white m-0">Threat Simulation Console</h2>
                      </div>
                      <div className="text-xs text-gray-500">
                        IP Source: <code className="text-indigo-300 font-mono">{ipAddress}</code>
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-[10px] text-gray-400 mb-1.5 uppercase font-medium">Simulator Target IP</label>
                      <input 
                        type="text" 
                        value={ipAddress}
                        onChange={(e) => setIpAddress(e.target.value)}
                        className="bg-gray-950 border border-gray-800 focus:border-indigo-500 rounded-lg px-3 py-1.5 text-white font-mono text-xs w-48 outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      
                      {/* Sim Button 1 */}
                      <button 
                        onClick={runNormalSimulation}
                        className="bg-gray-950 hover:bg-gray-900 border border-gray-800 hover:border-indigo-500/20 text-gray-300 p-5 rounded-xl transition-all text-left flex flex-col justify-between h-40 group cursor-pointer"
                      >
                        <Play className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-all" />
                        <div>
                          <h4 className="text-sm font-bold text-white mb-1">Normal Flow</h4>
                          <p className="text-[11px] text-gray-500 leading-normal">Dispatches micro-transfers to verify logging structures and API routing bounds.</p>
                        </div>
                      </button>

                      {/* Sim Button 2 */}
                      <button 
                        onClick={runHighValueAnomalySimulation}
                        className="bg-gray-950 hover:bg-gray-900 border border-gray-800 hover:border-rose-500/20 text-gray-300 p-5 rounded-xl transition-all text-left flex flex-col justify-between h-40 group cursor-pointer"
                      >
                        <Skull className="w-6 h-6 text-rose-500 group-hover:scale-110 transition-all" />
                        <div>
                          <h4 className="text-sm font-bold text-white mb-1">Tabular Anomaly</h4>
                          <p className="text-[11px] text-gray-500 leading-normal">Forces massive value transfers to test Isolation Forest models.</p>
                        </div>
                      </button>

                      {/* Sim Button 3 */}
                      <button 
                        onClick={runSequenceAnomalySimulation}
                        className="bg-gray-950 hover:bg-gray-900 border border-gray-800 hover:border-rose-500/20 text-gray-300 p-5 rounded-xl transition-all text-left flex flex-col justify-between h-40 group cursor-pointer"
                      >
                        <Eye className="w-6 h-6 text-rose-500 group-hover:scale-110 transition-all" />
                        <div>
                          <h4 className="text-sm font-bold text-white mb-1">Sequence Anomaly</h4>
                          <p className="text-[11px] text-gray-500 leading-normal">Flashes duplicate concurrent log-in pathways to evaluate LSTM Autoencoders.</p>
                        </div>
                      </button>

                    </div>
                  </div>

                  {/* SOAR Automated Response actions log */}
                  <div className="glass rounded-xl p-6 shadow-lg">
                    <div className="flex items-center gap-2 mb-4">
                      <Server className="w-5 h-5 text-indigo-400" />
                      <h2 className="text-lg font-bold text-white m-0">SOAR Orchestration Actions Log</h2>
                    </div>

                    <div className="bg-gray-950 border border-gray-900 rounded-xl overflow-hidden divide-y divide-gray-900 max-h-60 overflow-y-auto">
                      {actionHistory.length === 0 ? (
                        <div className="text-center py-8 text-gray-600 text-xs">
                          No SOAR execution logs. Run attack simulations above to test.
                        </div>
                      ) : (
                        actionHistory.map((act, i) => (
                          <div key={i} className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs">
                            <div className="flex items-start gap-3">
                              {act.type.includes("K8s") ? (
                                <Server className="w-4 h-4 text-orange-400 mt-0.5" />
                              ) : act.type.includes("Slack") ? (
                                <MessageSquare className="w-4 h-4 text-indigo-400 mt-0.5" />
                              ) : (
                                <GitPullRequest className="w-4 h-4 text-white mt-0.5" />
                              )}
                              <div>
                                <span className="font-semibold text-white uppercase">{act.type}</span>
                                <p className="text-gray-400 mt-1">{act.details}</p>
                              </div>
                            </div>
                            <span className="text-[10px] text-gray-500 font-mono self-end sm:self-start">{act.time}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                </div>
              )}

              {/* MFA Settings and Configuration Panel */}
              <div className="glass rounded-xl p-6 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Lock className="w-5 h-5 text-indigo-400" />
                    <h2 className="text-lg font-bold text-white m-0">Multifactor Authentication (MFA) Security Control</h2>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${userProfile?.is_mfa_enabled ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20' : 'bg-rose-950 text-rose-400 border border-rose-500/20'}`}>
                    {userProfile?.is_mfa_enabled ? 'Active Protection' : 'Vulnerable'}
                  </span>
                </div>

                {userProfile?.is_mfa_enabled ? (
                  <p className="text-xs text-emerald-400 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-400" /> Account protected with TOTP Multi-factor validation code verification.
                  </p>
                ) : (
                  <div>
                    <p className="text-xs text-gray-400 mb-4">MFA is highly recommended for fintech user profiles to mitigate credentials brute-forcing.</p>
                    
                    {!isSettingUpMfa ? (
                      <button 
                        onClick={handleSetupMfa}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl px-5 py-2 text-xs transition-all cursor-pointer"
                      >
                        Enroll MFA Token
                      </button>
                    ) : (
                      <div className="space-y-4 bg-gray-950 border border-gray-900 p-5 rounded-xl">
                        <h4 className="text-sm font-bold text-white m-0">Configuring Authenticator App</h4>
                        <p className="text-xs text-gray-400">Scan QR provision URL using Google Authenticator or enter secret key manually.</p>
                        
                        <div className="bg-white p-3 rounded-lg w-40 h-40 mx-auto flex items-center justify-center border border-gray-200">
                          {/* Simulated QR Code placeholder box */}
                          <div className="text-center">
                            <span className="text-[10px] text-gray-900 font-mono font-bold block mb-1">TOTP Setup QR</span>
                            <div className="w-24 h-24 bg-gray-150 mx-auto border-2 border-dashed border-gray-300 flex items-center justify-center text-gray-500 text-xs font-mono select-none">
                              [ QR CODE ]
                            </div>
                          </div>
                        </div>

                        <div className="text-center">
                          <span className="text-[10px] text-gray-500 uppercase tracking-wide">Manual Secret Key</span>
                          <p className="text-xs text-indigo-400 font-mono font-bold select-all mt-1">{mfaSetupData?.secret}</p>
                        </div>

                        <div>
                          <label className="block text-[10px] text-gray-400 mb-1.5 uppercase font-medium text-center">Enter verification Code</label>
                          <input 
                            type="text" 
                            placeholder="000000"
                            maxLength={6}
                            value={mfaCode}
                            onChange={(e) => setMfaCode(e.target.value)}
                            className="w-32 mx-auto block bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg px-3 py-1.5 text-center text-white tracking-widest outline-none text-sm"
                          />
                        </div>

                        <div className="flex justify-center gap-3">
                          <button 
                            onClick={handleVerifyMfaSetup}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-1.5 rounded-lg text-xs transition-all cursor-pointer border-0"
                          >
                            Verify Code
                          </button>
                          <button 
                            onClick={() => setIsSettingUpMfa(false)}
                            className="bg-transparent hover:bg-gray-800 text-gray-400 px-4 py-1.5 rounded-lg text-xs transition-all border border-gray-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

            </div>

            {/* Right column: IDS logs and details */}
            <div className="space-y-6">
              
              {/* Intrusion Detection Status Panel */}
              <div className="glass rounded-xl p-6 shadow-lg">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldAlert className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-lg font-bold text-white m-0">SecOps IDS Status</h2>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center bg-gray-950 border border-gray-900 p-3 rounded-lg">
                    <span className="text-xs text-gray-400 font-medium">Orchestration Isolation</span>
                    <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> ON-K8s
                    </span>
                  </div>

                  <div className="flex justify-between items-center bg-gray-950 border border-gray-900 p-3 rounded-lg">
                    <span className="text-xs text-gray-400 font-medium">Log Collector Ingestion</span>
                    <span className="text-xs text-emerald-400 font-bold flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Fluentd-active
                    </span>
                  </div>

                  {/* Blocked IP list */}
                  <div className="bg-gray-950 border border-gray-900 p-4 rounded-lg">
                    <span className="block text-xs text-gray-400 font-bold uppercase tracking-wider mb-2">Isolated IP Address Registry</span>
                    {blockedIps.length === 0 ? (
                      <p className="text-[10px] text-gray-500">No active network isolation rules applied.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {blockedIps.map((ip, i) => (
                          <div key={i} className="flex justify-between items-center bg-rose-950/20 border border-rose-500/20 px-3 py-1.5 rounded-md">
                            <span className="text-xs text-rose-300 font-mono">{ip}</span>
                            <span className="text-[8px] bg-rose-500 text-white font-bold px-1.5 py-0.5 rounded tracking-wide uppercase">DENY</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Live telemetry streams */}
              <div className="glass rounded-xl p-6 shadow-lg flex-1 flex flex-col">
                <div className="flex items-center gap-2 mb-4">
                  <Server className="w-5 h-5 text-indigo-400" />
                  <h2 className="text-lg font-bold text-white m-0">Live System Telemetry Stream</h2>
                </div>

                <div className="bg-gray-950 border border-gray-900 rounded-xl p-4 flex-1 font-mono text-[10px] overflow-y-auto max-h-96 divide-y divide-gray-900">
                  {systemLogs.map((log, i) => (
                    <div key={i} className="py-2.5 flex items-start gap-2.5">
                      <span className="text-gray-500 select-none">[{log.timestamp}]</span>
                      <span className={`flex-1 ${
                        log.type === 'danger' ? 'text-rose-400 font-bold' : 
                        log.type === 'warning' ? 'text-amber-400' : 
                        log.type === 'success' ? 'text-emerald-400' : 
                        'text-gray-300'
                      }`}>
                        {log.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </main>

          {/* Footer branding */}
          <footer className="mt-auto py-6 border-t border-gray-900 text-center text-xs text-gray-500 bg-[#07080c]">
            &copy; 2026 FortifyPay Technology Group. Compliance certification PCI-DSS v4.0. AI engine calibrated: IsolationForest-v2 & LSTMAuto-v1.
          </footer>

        </div>
      )}
    </div>
  );
}
