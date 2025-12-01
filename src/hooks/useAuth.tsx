import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { getUserData, logout as apiLogout } from '../lib/api';
import type { User, Machine, Transaction } from '../types';

interface AuthContextType {
  user: SupabaseUser | null;
  userData: User | null;
  machines: Machine[];
  transactions: Transaction[];
  session: Session | null;
  loading: boolean;
  refreshData: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshData = async () => {
    if (!session) return;
    
    try {
      const data = await getUserData();
      setUserData(data.user);
      setMachines(data.machines);
      setTransactions(data.recentTransactions);
    } catch (error) {
      console.error('Erreur lors du rafraîchissement des données:', error);
    }
  };

  const logout = async () => {
    await apiLogout();
    setUser(null);
    setUserData(null);
    setMachines([]);
    setTransactions([]);
    setSession(null);
  };

  useEffect(() => {
    // Récupérer la session initiale
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Écouter les changements d'authentification
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (event === 'SIGNED_OUT') {
          setUserData(null);
          setMachines([]);
          setTransactions([]);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Charger les données utilisateur quand la session change
  useEffect(() => {
    if (session) {
      refreshData();
    }
  }, [session]);

  return (
    <AuthContext.Provider
      value={{
        user,
        userData,
        machines,
        transactions,
        session,
        loading,
        refreshData,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};