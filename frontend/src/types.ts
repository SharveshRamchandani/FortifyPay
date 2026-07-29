export interface Wallet {
  id: string;
  user_id: string;
  balance: number;
  currency: string;
  is_frozen: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  source_wallet_id: string | null;
  destination_wallet_id: string | null;
  amount: number;
  currency: string;
  type: string; // 'deposit' | 'transfer'
  status: string;
  description: string | null;
  created_at: string;
}

export interface SecurityLog {
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'danger' | 'success';
}

export interface MfaSetupData {
  secret: string;
  provisioning_uri: string;
}

export interface UserProfile {
  email: string;
  role: string;
  is_mfa_enabled: boolean;
}

export interface SoarAction {
  time: string;
  type: string;
  details: string;
}
