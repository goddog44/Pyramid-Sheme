import {
    AlertCircle,
    Calendar,
    CheckCircle,
    Clock,
    Cpu,
    Loader2,
    TrendingUp,
    Wallet,
    Zap
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { getMachineTypes, purchaseMachine } from '../lib/api';
import type { MachineType } from '../types';
import { Layout } from './Layout';

export const MachinesPage = () => {
  const { userData, machines, refreshData } = useAuth();
  const [machineTypes, setMachineTypes] = useState<MachineType[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadMachineTypes();
  }, []);

  const loadMachineTypes = async () => {
    try {
      const data = await getMachineTypes();
      setMachineTypes(data.machineTypes);
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (machineType: MachineType) => {
    if (!userData || userData.pointsBalance < machineType.price) {
      setMessage({ type: 'error', text: 'Solde insuffisant' });
      return;
    }

    setPurchasing(machineType.id);
    setMessage(null);

    try {
      await purchaseMachine(machineType.id);
      setMessage({ type: 'success', text: `Machine de ${machineType.price.toLocaleString()} pts achetée !` });
      await refreshData();
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Erreur' });
    } finally {
      setPurchasing(null);
    }
  };

  const activeMachines = machines.filter(m => m.is_active);
  const expiredMachines = machines.filter(m => !m.is_active);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getDaysRemaining = (expiryDate: string) => {
    const expiry = new Date(expiryDate);
    const now = new Date();
    const diff = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  };

  return (
    <Layout>
      <div className="animate-fade-in space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Cpu size={28} />
              Machines
            </h1>
            <p className="text-slate-500 mt-1">Achetez des machines pour générer des gains quotidiens</p>
          </div>
          
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 px-4 py-2 rounded-xl flex items-center gap-2">
            <Wallet size={18} className="text-emerald-600" />
            <span className="font-bold text-emerald-700">
              {userData?.pointsBalance?.toLocaleString() || 0} pts
            </span>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl ${
            message.type === 'success' 
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}>
            {message.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Machine Types */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-lg font-semibold text-slate-800">Machines disponibles</h2>
            <p className="text-sm text-slate-500 mt-1">
              Rendement : 15% par jour pendant 90 jours = 1350% de ROI total
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-primary-500" size={32} />
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-5">
              {machineTypes.map((mt) => {
                const canAfford = userData && userData.pointsBalance >= mt.price;
                const isPurchasing = purchasing === mt.id;

                return (
                  <div
                    key={mt.id}
                    className={`relative bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-5 border-2 transition-all ${
                      canAfford ? 'border-primary-200 hover:border-primary-400 hover:shadow-lg' : 'border-slate-200 opacity-75'
                    }`}
                  >
                    <div className="absolute top-3 right-3">
                      <span className="bg-primary-100 text-primary-700 text-xs font-semibold px-2 py-1 rounded-full">
                        {mt.roi.toFixed(0)}% ROI
                      </span>
                    </div>

                    <div className="w-14 h-14 bg-gradient-to-br from-primary-500 to-purple-500 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-primary-500/30">
                      <Cpu className="text-white" size={28} />
                    </div>

                    <p className="text-2xl font-bold text-slate-800">
                      {mt.price.toLocaleString()} <span className="text-base font-normal text-slate-500">pts</span>
                    </p>

                    <div className="mt-4 space-y-2">
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <TrendingUp size={16} className="text-emerald-500" />
                        <span>+{mt.dailyEarnings.toLocaleString()} pts/jour</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Calendar size={16} className="text-blue-500" />
                        <span>{mt.durationDays} jours</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <Zap size={16} className="text-amber-500" />
                        <span>Total: {mt.totalReturn.toLocaleString()} pts</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handlePurchase(mt)}
                      disabled={!canAfford || isPurchasing}
                      className={`w-full mt-4 py-2.5 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
                        canAfford
                          ? 'bg-gradient-to-r from-primary-500 to-purple-500 text-white shadow-lg shadow-primary-500/30 hover:shadow-xl'
                          : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isPurchasing ? (
                        <>
                          <Loader2 className="animate-spin" size={18} />
                          Achat...
                        </>
                      ) : canAfford ? (
                        'Acheter'
                      ) : (
                        'Solde insuffisant'
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Machines */}
        {activeMachines.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Zap className="text-emerald-500" size={20} />
                Mes machines actives ({activeMachines.length})
              </h2>
            </div>

            <div className="divide-y divide-slate-100">
              {activeMachines.map((machine) => {
                const daysRemaining = getDaysRemaining(machine.expiry_date);
                const progress = ((90 - daysRemaining) / 90) * 100;

                return (
                  <div key={machine.id} className="p-5 hover:bg-slate-50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30">
                          <Cpu className="text-white" size={24} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">
                            Machine {machine.price.toLocaleString()} pts
                          </p>
                          <p className="text-sm text-slate-500">
                            Achetée le {formatDate(machine.purchase_date)}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 text-center sm:text-right">
                        <div>
                          <p className="text-xs text-slate-500">Gain/jour</p>
                          <p className="font-semibold text-emerald-600">+{machine.daily_earnings}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Total gagné</p>
                          <p className="font-semibold text-slate-800">{machine.total_earned.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Jours restants</p>
                          <p className="font-semibold text-blue-600">{daysRemaining}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>Progression</span>
                        <span>{progress.toFixed(0)}%</span>
                      </div>
                      <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Expired Machines */}
        {expiredMachines.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-500 flex items-center gap-2">
                <Clock size={20} />
                Machines expirées ({expiredMachines.length})
              </h2>
            </div>

            <div className="divide-y divide-slate-100 opacity-60">
              {expiredMachines.map((machine) => (
                <div key={machine.id} className="p-5">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-200 rounded-xl flex items-center justify-center">
                      <Cpu className="text-slate-400" size={24} />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-slate-600">
                        Machine {machine.price.toLocaleString()} pts
                      </p>
                      <p className="text-sm text-slate-400">
                        Expirée le {formatDate(machine.expiry_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-400">Total gagné</p>
                      <p className="font-semibold text-slate-600">{machine.total_earned.toLocaleString()} pts</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};