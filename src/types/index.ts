export interface User {
  id: string;
  email: string;
  referralCode: string;
  pointsBalance: number;
  lastDailyBonus: string | null;
  canCollectDailyBonus: boolean;
  referralsCount: number;
  createdAt: string;
}

export interface Machine {
  id: string;
  user_id: string;
  price: number;
  daily_earnings: number;
  total_earned: number;
  purchase_date: string;
  expiry_date: string;
  last_earnings_date: string;
  is_active: boolean;
  created_at: string;
}

export interface MachineType {
  id: string;
  price: number;
  dailyReturnRate: number;
  dailyEarnings: number;
  durationDays: number;
  totalReturn: number;
  roi: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  balance_after: number;
  related_user_id: string | null;
  related_machine_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type TransactionType = 
  | 'signup_bonus'
  | 'daily_bonus'
  | 'recharge'
  | 'withdrawal'
  | 'machine_purchase'
  | 'referral_bonus'
  | 'machine_earnings';

export interface UserData {
  user: User;
  machines: Machine[];
  recentTransactions: Transaction[];
}

export interface ApiResponse<T> {
  success?: boolean;
  error?: string;
  data?: T;
}