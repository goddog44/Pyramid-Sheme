import {
    ArrowRight,
    CheckCircle,
    Clock,
    Cpu,
    Gift,
    Loader2,
    Sparkles,
    TrendingUp, Users,
    Wallet
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { collectDailyBonus } from '../lib/api';
import { Layout } from './Layout';

export const DashboardPage = () => {
  const { userData, machines, transactions, refreshData } = useAuth();
  const [collectingBonus, setCollectingBonus] = useState(false);
  const [bonusMessage, setBonusMessage] = useState('');

  const activeMachines = machines.filter(m => m.is_active);
  const totalDailyEarnings = activeMachines.reduce((sum, m) => sum + m.daily_earnings, 0);
  const totalEarned = activeMachines.reduce((sum, m) => sum + m.total_earned, 0);

  const handleCollectBonus = async () => {
    setCollectingBonus(true);
    setBonusMessage('');

    try {
      const result = await collectDailyBonus();
      setBonusMessage(`+${result.bonusAmount} points collectés !`);
      await refreshData();
    } catch (error) {
      setBonusMessage(error instanceof Error ? error.message : 'Erreur');
    } finally {
      setCollectingBonus(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'signup_bonus':
      case 'daily_bonus':
      case 'referral_bonus':
        return <Gift size={16} />;
      case 'machine_purchase':
        return <Cpu size={16} />;
      case 'machine_earnings':
        return <TrendingUp size={16} />;
      default:
        return <Wallet size={16} />;
    }
  };

  const getTransactionColor = (amount: number) => {
    return amount >= 0 ? 'text-emerald-600' : 'text-red-500';
  };

  return (
    <Layout>
      <div className="animate-fade-in space-y-6">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-primary-500 via-purple-500 to-primary-600 rounded-2xl p-6 text-white shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <Sparkles size={24} />
                Bienvenue !
              </h1>
              <p className="text-white/80 mt-1">Votre tableau de bord PyramidSim</p>
            </div>
            
            {userData?.canCollectDailyBonus ? (
              <button
                onClick={handleCollectBonus}
                disabled={collectingBonus}
                className="bg-white/20 hover:bg-white/30 backdrop-blur-sm px-6 py-3 rounded-xl font-semibold transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {collectingBonus ? (
                  <Loader2 className="animate-spin" size={20} />
                ) : (
                  <Gift size={20} />
                )}
                {collectingBonus ? 'Collecte...' : 'Bonus quotidien (+10 pts)'}
              </button>
            ) : (
              <div className="bg-white/20 backdrop-blur-sm px-6 py-3 rounded-xl flex items-center gap-2">
                <CheckCircle size={20} />
                <span>Bonus collecté aujourd'hui</span>
              </div>
            )}
          </div>
          
          {bonusMessage && (
            <div className="mt-4 bg-white/20 rounded-lg px-4 py-2 text-center">
              {bonusMessage}
            </div>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <Wallet className="text-emerald-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Solde</p>
                <p className="text-xl font-bold text-slate-800">
                  {userData?.pointsBalance?.toLocaleString() || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Cpu className="text-blue-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Machines actives</p>
                <p className="text-xl font-bold text-slate-800">{activeMachines.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <TrendingUp className="text-purple-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Gains/jour</p>
                <p className="text-xl font-bold text-slate-800">
                  +{totalDailyEarnings.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <Users className="text-amber-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Filleuls</p>
                <p className="text-xl font-bold text-slate-800">{userData?.referralsCount || 0}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Active Machines */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Cpu size={20} />
                Mes machines
              </h2>
              <Link to="/machines" className="text-primary-500 hover:text-primary-600 text-sm font-medium flex items-center gap-1">
                Voir tout <ArrowRight size={16} />
              </Link>
            </div>
            
            <div className="p-5">
              {activeMachines.length === 0 ? (
                <div className="text-center py-8">
                  <Cpu size={40} className="mx-auto text-slate-300 mb-3" />
                  <p className="text-slate-500">Aucune machine active</p>
                  <Link to="/machines" className="text-primary-500 font-medium text-sm mt-2 inline-block">
                    Acheter une machine
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {activeMachines.slice(0, 3).map((machine) => (
                    <div key={machine.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-purple-500 rounded-lg flex items-center justify-center">
                          <Cpu className="text-white" size={20} />
                        </div>
                        <div>
                          <p className="font-medium text-slate-800">
                            Machine {machine.price.toLocaleString()} pts
                          </p>
                          <p className="text-xs text-slate-500">
                            +{machine.daily_earnings}/jour
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-emerald-600 font-semibold">
                          +{machine.total_earned.toLocaleString()}
                        </p>
                        <p className="text-xs text-slate-500">Total gagné</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Clock size={20} />
                Transactions récentes
              </h2>
              <Link to="/transactions" className="text-primary-500 hover:text-primary-600 text-sm font-medium flex items-center gap-1">
                Voir tout <ArrowRight size={16} />
              </Link>
            </div>
            
            <div className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <div className="text-center py-8">
                  <Clock size={40} className="mx-auto text-slate-300 mb-3" />
                  <p className="text-slate-500">Aucune transaction</p>
                </div>
              ) : (
                transactions.slice(0, 5).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        tx.amount >= 0 ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-500'
                      }`}>
                        {getTransactionIcon(tx.type)}
                      </div>
                      <div>
                        <p className="font-medium text-slate-800 text-sm capitalize">
                          {tx.type.replace(/_/g, ' ')}
                        </p>
                        <p className="text-xs text-slate-500">{formatDate(tx.created_at)}</p>
                      </div>
                    </div>
                    <span className={`font-semibold ${getTransactionColor(tx.amount)}`}>
                      {tx.amount >= 0 ? '+' : ''}{tx.amount.toLocaleString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Total Earned Banner */}
        {totalEarned > 0 && (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl p-6 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100">Total gagné avec vos machines</p>
                <p className="text-3xl font-bold mt-1">+{totalEarned.toLocaleString()} points</p>
              </div>
              <TrendingUp size={48} className="text-white/30" />
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};