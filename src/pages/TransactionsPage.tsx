import {
  ArrowDownLeft, ArrowUpRight,
  Cpu,
  Filter,
  Gift,
  History,
  TrendingUp,
  Users,
  Wallet
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import type { TransactionType } from '../types';
import { Layout } from './Layout';

const TRANSACTION_LABELS: Record<TransactionType, string> = {
  signup_bonus: 'Bonus d\'inscription',
  daily_bonus: 'Bonus quotidien',
  recharge: 'Recharge',
  withdrawal: 'Retrait',
  machine_purchase: 'Achat de machine',
  referral_bonus: 'Commission parrainage',
  machine_earnings: 'Gains de machine',
};

const TRANSACTION_ICONS: Record<TransactionType, React.ReactNode> = {
  signup_bonus: <Gift size={18} />,
  daily_bonus: <Gift size={18} />,
  recharge: <ArrowDownLeft size={18} />,
  withdrawal: <ArrowUpRight size={18} />,
  machine_purchase: <Cpu size={18} />,
  referral_bonus: <Users size={18} />,
  machine_earnings: <TrendingUp size={18} />,
};

export const TransactionsPage = () => {
  const { transactions } = useAuth();
  const [filter, setFilter] = useState<TransactionType | 'all'>('all');

  const filteredTransactions = filter === 'all' 
    ? transactions 
    : transactions.filter(tx => tx.type === filter);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTransactionColor = (type: TransactionType, amount: number) => {
    if (amount >= 0) {
      if (type === 'referral_bonus') return 'bg-purple-100 text-purple-600';
      if (type === 'machine_earnings') return 'bg-emerald-100 text-emerald-600';
      return 'bg-green-100 text-green-600';
    }
    return 'bg-red-100 text-red-600';
  };

  // Calculate totals
  const totals = transactions.reduce((acc, tx) => {
    if (tx.amount > 0) acc.credits += tx.amount;
    else acc.debits += Math.abs(tx.amount);
    return acc;
  }, { credits: 0, debits: 0 });

  return (
    <Layout>
      <div className="animate-fade-in space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <History size={28} />
            Historique des transactions
          </h1>
          <p className="text-slate-500 mt-1">Toutes vos opérations sur le compte</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <ArrowDownLeft className="text-emerald-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-emerald-600">Total crédits</p>
                <p className="text-xl font-bold text-emerald-700">
                  +{totals.credits.toLocaleString()} pts
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-orange-50 border border-red-200 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center">
                <ArrowUpRight className="text-red-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-red-600">Total débits</p>
                <p className="text-xl font-bold text-red-700">
                  -{totals.debits.toLocaleString()} pts
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4">
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            <Filter size={18} className="text-slate-400 flex-shrink-0" />
            
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-all ${
                filter === 'all'
                  ? 'bg-primary-500 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Tout
            </button>
            
            {(Object.keys(TRANSACTION_LABELS) as TransactionType[]).map((type) => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-all flex items-center gap-2 ${
                  filter === type
                    ? 'bg-primary-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {TRANSACTION_ICONS[type]}
                {TRANSACTION_LABELS[type]}
              </button>
            ))}
          </div>
        </div>

        {/* Transactions List */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <History size={48} className="mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">Aucune transaction</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTransactions.map((tx) => (
                <div key={tx.id} className="p-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      getTransactionColor(tx.type as TransactionType, tx.amount)
                    }`}>
                      {TRANSACTION_ICONS[tx.type as TransactionType] || <Wallet size={18} />}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-800">
                        {TRANSACTION_LABELS[tx.type as TransactionType] || tx.type}
                      </p>
                      <p className="text-sm text-slate-500 truncate">
                        {formatDate(tx.created_at)}
                      </p>
                    </div>
                    
                    <div className="text-right">
                      <p className={`font-bold ${
                        tx.amount >= 0 ? 'text-emerald-600' : 'text-red-500'
                      }`}>
                        {tx.amount >= 0 ? '+' : ''}{tx.amount.toLocaleString()} pts
                      </p>
                      <p className="text-xs text-slate-400">
                        Solde: {tx.balance_after.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Metadata */}
                  {tx.metadata && Object.keys(tx.metadata).length > 0 && (
                    <div className="mt-3 ml-14 flex flex-wrap gap-2">
                      {tx.metadata.fee && (
                        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded-full">
                          Frais: {Number(tx.metadata.fee).toLocaleString()} pts
                        </span>
                      )}
                      {tx.metadata.net_amount && (
                        <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded-full">
                          Net: {Number(tx.metadata.net_amount).toLocaleString()} pts
                        </span>
                      )}
                      {tx.metadata.commission_rate && (
                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">
                          Commission: {(Number(tx.metadata.commission_rate) * 100)}%
                        </span>
                      )}
                      {tx.metadata.machine_price && (
                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                          Machine: {Number(tx.metadata.machine_price).toLocaleString()} pts
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};