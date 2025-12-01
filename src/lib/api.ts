import { FUNCTIONS_URL, getAuthToken, supabase } from '../lib/supabase';
import type { MachineType, UserData } from '../types';

// Helper pour les requêtes authentifiées
const authFetch = async (endpoint: string, options: RequestInit = {}) => {
  const token = await getAuthToken();
  
  const response = await fetch(`${FUNCTIONS_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'Une erreur est survenue');
  }
  
  return data;
};

// === AUTH ===

export const register = async (email: string, password: string, referralCode?: string) => {
  const response = await fetch(`${FUNCTIONS_URL}/auth-register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, referralCode }),
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'Erreur lors de l\'inscription');
  }
  
  return data;
};

export const login = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) {
    throw new Error(error.message);
  }
  
  return data;
};

export const logout = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
};

// === USER DATA ===

export const getUserData = async (): Promise<UserData> => {
  return authFetch('/get-user-data');
};

// === MACHINES ===

export const getMachineTypes = async (): Promise<{ machineTypes: MachineType[] }> => {
  return authFetch('/get-machine-types');
};

export const purchaseMachine = async (machineTypeId: string) => {
  return authFetch('/purchase-machine', {
    method: 'POST',
    body: JSON.stringify({ machineTypeId }),
  });
};

// === BONUS ===

export const collectDailyBonus = async () => {
  return authFetch('/collect-daily-bonus', {
    method: 'POST',
  });
};

// === WALLET ===

export const rechargePoints = async (amount: number) => {
  return authFetch('/recharge-points', {
    method: 'POST',
    body: JSON.stringify({ amount }),
  });
};

export const withdrawPoints = async (amount: number) => {
  return authFetch('/withdraw-points', {
    method: 'POST',
    body: JSON.stringify({ amount }),
  });
};