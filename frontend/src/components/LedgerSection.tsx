import { 
  Plus, 
  Database, 
  Send, 
  RefreshCw, 
  ArrowDownLeft, 
  ArrowUpRight,
  TrendingUp
} from 'lucide-react';
import type { Wallet, Transaction } from '../types';
import GlassCard from './GlassCard';

interface LedgerSectionProps {
  wallets: Wallet[];
  transactions: Transaction[];
  selectedSourceWallet: string;
  setSelectedSourceWallet: (id: string) => void;
  destinationWalletId: string;
  setDestinationWalletId: (id: string) => void;
  transferAmount: string;
  setTransferAmount: (amt: string) => void;
  transferCurrency: string;
  setTransferCurrency: (curr: string) => void;
  transferDesc: string;
  setTransferDesc: (desc: string) => void;
  clientIdempotencyKey: string;
  regenerateIdempotencyKey: () => void;
  depositAmount: string;
  setDepositAmount: (amt: string) => void;
  depositCurrency: string;
  setDepositCurrency: (curr: string) => void;
  handleCreateWallet: (currency: string) => void;
  handleDeposit: () => void;
  handleTransfer: (e: React.FormEvent) => void;
  loading: boolean;
}

export default function LedgerSection({
  wallets,
  transactions,
  selectedSourceWallet,
  setSelectedSourceWallet,
  destinationWalletId,
  setDestinationWalletId,
  transferAmount,
  setTransferAmount,
  transferCurrency,
  setTransferCurrency,
  transferDesc,
  setTransferDesc,
  clientIdempotencyKey,
  regenerateIdempotencyKey,
  depositAmount,
  setDepositAmount,
  depositCurrency,
  setDepositCurrency,
  handleCreateWallet,
  handleDeposit,
  handleTransfer,
  loading,
}: LedgerSectionProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-fadeIn select-none">
      {/* Column 1 & 2: Wallets and Actions */}
      <div className="xl:col-span-2 space-y-6">
        
        {/* Wallets Card Grid */}
        <GlassCard 
          title="Asset Ledgers" 
          headerActions={
            <div className="flex gap-2">
              <button 
                onClick={() => handleCreateWallet('USD')}
                className="flex items-center gap-1 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> USD Ledger
              </button>
              <button 
                onClick={() => handleCreateWallet('EUR')}
                className="flex items-center gap-1 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> EUR Ledger
              </button>
              <button 
                onClick={() => handleCreateWallet('GBP')}
                className="flex items-center gap-1 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-400 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> GBP Ledger
              </button>
            </div>
          }
        >
          {wallets.length === 0 ? (
            <div className="text-center py-12 text-gray-500 bg-black/10 rounded-2xl border border-white/5">
              <Database className="w-8 h-8 mx-auto mb-3 text-gray-700" />
              <p className="text-sm">No ledger accounts registered yet. Use currency triggers above to deploy.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {wallets.map((wallet) => {
                const isSelected = selectedSourceWallet === wallet.id;
                const cardTheme = wallet.currency === 'USD' 
                  ? 'card-usd' 
                  : wallet.currency === 'EUR' 
                    ? 'card-eur' 
                    : 'card-gbp';

                return (
                  <div 
                    key={wallet.id} 
                    onClick={() => setSelectedSourceWallet(wallet.id)}
                    className={`rounded-2xl p-6 cursor-pointer transition-all duration-300 relative overflow-hidden flex flex-col justify-between h-44 ${cardTheme} border ${
                      isSelected 
                        ? 'border-indigo-500 ring-2 ring-indigo-500/50 scale-[1.01]' 
                        : 'border-white/5 hover:border-white/10 hover:scale-[1.005]'
                    }`}
                  >
                    {/* Background glows */}
                    <div className="absolute top-[-30%] right-[-10%] w-32 h-32 bg-white/5 rounded-full blur-2xl pointer-events-none" />

                    <div className="flex justify-between items-start z-10">
                      <div>
                        <span className="text-[9px] bg-black/45 border border-white/5 text-gray-400 px-2 py-0.5 rounded-md font-mono select-all">
                          ID: {wallet.id.substring(0, 8)}...{wallet.id.substring(wallet.id.length - 4)}
                        </span>
                        {wallet.is_frozen && (
                          <span className="ml-2 text-[9px] bg-rose-500/20 border border-rose-500/30 text-rose-400 px-2 py-0.5 rounded-md font-extrabold animate-pulse uppercase">
                            FROZEN
                          </span>
                        )}
                      </div>
                      
                      {/* Currency badge */}
                      <span className="text-xs text-indigo-300 font-extrabold tracking-wider bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-md">
                        {wallet.currency}
                      </span>
                    </div>

                    {/* Debit card chip visualization */}
                    <div className="w-8 h-6 bg-gradient-to-br from-amber-400/30 via-amber-300/40 to-transparent border border-amber-300/30 rounded-md my-1 z-10 relative overflow-hidden shadow-inner">
                      <div className="absolute inset-0 bg-grid-mesh opacity-30" />
                    </div>

                    <div className="mt-auto flex justify-between items-baseline z-10">
                      <div className="text-2xl font-bold font-mono tracking-tight text-white">
                        {wallet.currency === 'USD' ? '$' : wallet.currency === 'EUR' ? '€' : '£'}
                        {wallet.balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </div>
                      <span className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold font-mono">
                        Ledger Balance
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Sandbox Funding Connector */}
        <GlassCard title="Sandbox Funding Connector">
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Select Mint Amount
              </label>
              <div className="relative">
                <input 
                  type="number" 
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl px-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all shadow-inner"
                />
              </div>
            </div>
            <div className="w-full sm:w-36">
              <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Asset Currency
              </label>
              <select 
                value={depositCurrency} 
                onChange={(e) => setDepositCurrency(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl px-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
            <button 
              onClick={handleDeposit}
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-6 py-3 rounded-xl transition-all text-sm flex items-center justify-center gap-2 cursor-pointer border-0 shadow-lg shadow-indigo-600/10 active:scale-[0.98]"
            >
              <TrendingUp className="w-4 h-4" /> Mint Assets
            </button>
          </div>
        </GlassCard>

        {/* Send Funds Ledger Processor */}
        <GlassCard 
          title="Outbound Ledger Dispatch"
          headerActions={
            <div className="flex items-center gap-2">
              <span className="text-[9px] text-gray-500 uppercase tracking-widest font-bold font-mono">
                Key: {clientIdempotencyKey.substring(0, 10)}...
              </span>
              <button 
                onClick={regenerateIdempotencyKey}
                className="p-1 hover:bg-white/5 text-gray-400 hover:text-white rounded-lg border-0 bg-transparent cursor-pointer"
                title="Regenerate Idempotency Key"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          }
        >
          <form onSubmit={handleTransfer} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-wider">
                  Source Account Ledger
                </label>
                <select 
                  value={selectedSourceWallet} 
                  onChange={(e) => setSelectedSourceWallet(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl px-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                  required
                >
                  <option value="">Select source wallet...</option>
                  {wallets.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.currency} - Balance: {w.balance.toFixed(2)} ({w.id.substring(0, 8)}...)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-wider">
                  Destination Wallet UUID
                </label>
                <input 
                  type="text" 
                  placeholder="e037c86a-72ef-4171-87ee-c48f864e2621"
                  value={destinationWalletId}
                  onChange={(e) => setDestinationWalletId(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl px-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-wider">
                  Transfer Amount
                </label>
                <input 
                  type="number" 
                  placeholder="0.00"
                  step="0.0001"
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl px-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                  required
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-wider">
                  Currency
                </label>
                <select 
                  value={transferCurrency}
                  onChange={(e) => setTransferCurrency(e.target.value)}
                  className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl px-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-400 mb-2 uppercase tracking-wider">
                Transaction Reference Description
              </label>
              <input 
                type="text" 
                placeholder="Compliance reference / transfer reason details"
                value={transferDesc}
                onChange={(e) => setTransferDesc(e.target.value)}
                className="w-full bg-black/40 border border-white/5 focus:border-indigo-500/60 rounded-xl px-4 py-3 text-sm text-white outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl py-3.5 shadow-lg shadow-indigo-600/15 transition-all flex items-center justify-center gap-2 cursor-pointer mt-2 border-0 active:scale-[0.99]"
            >
              {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : (
                <>
                  <Send className="w-4 h-4" /> Dispatch Outbound Transfer
                </>
              )}
            </button>
          </form>
        </GlassCard>

      </div>

      {/* Column 3: Recent Transaction History List */}
      <GlassCard title="Recent Transactions" className="xl:col-span-1 flex flex-col">
        {transactions.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-center text-gray-500 bg-black/10 rounded-2xl border border-white/5">
            <Send className="w-8 h-8 mb-3 text-gray-700" />
            <p className="text-sm">No transaction events recorded in this active session.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
            {transactions.map(tx => (
              <div key={tx.id} className="bg-black/20 border border-white/5 rounded-2xl p-4 flex flex-col space-y-2 hover:border-white/10 transition-all">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className={`p-1.5 rounded-lg border text-xs ${
                      tx.type === 'deposit' 
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' 
                        : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25'
                    }`}>
                      {tx.type === 'deposit' ? <ArrowDownLeft className="w-3.5 h-3.5" /> : <ArrowUpRight className="w-3.5 h-3.5" />}
                    </span>
                    <span className="text-xs font-bold text-white capitalize">{tx.type}</span>
                  </div>
                  <span className="text-[9px] text-emerald-400 font-bold tracking-wider bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-md">
                    {tx.status}
                  </span>
                </div>
                
                <div className="text-[10px] text-gray-500 font-mono leading-relaxed space-y-0.5">
                  <p className="truncate"><span className="text-gray-400 font-semibold">TXID:</span> {tx.id}</p>
                  <p className="truncate"><span className="text-gray-400 font-semibold">From:</span> {tx.source_wallet_id ? `${tx.source_wallet_id.substring(0,8)}...` : 'External'}</p>
                  <p className="truncate"><span className="text-gray-400 font-semibold">To:</span> {tx.destination_wallet_id ? `${tx.destination_wallet_id.substring(0,8)}...` : 'External'}</p>
                </div>

                {tx.description && (
                  <p className="text-[10px] text-gray-400 bg-white/[0.02] border border-white/5 px-2.5 py-1.5 rounded-lg italic">
                    "{tx.description}"
                  </p>
                )}

                <div className="flex justify-between items-center border-t border-white/5 pt-2 mt-1">
                  <span className="text-[9px] text-gray-500 font-mono">
                    {new Date(tx.created_at).toLocaleTimeString()}
                  </span>
                  <span className={`text-xs font-bold font-mono ${tx.type === 'deposit' ? 'text-emerald-400' : 'text-indigo-400'}`}>
                    {tx.type === 'deposit' ? '+' : '-'}{tx.amount.toFixed(2)} {tx.currency}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
