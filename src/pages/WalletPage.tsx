import {
    AlertCircle,
    ArrowDownLeft, ArrowUpRight,
    CheckCircle,
    CreditCard,
    Info,
    Loader2,
    Percent,
    Wallet
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { rechargePoints, withdrawPoints } from '../lib/api';
import { Layout } from './Layout';

const RECHARGE_AMOUNTS = [1000, 2000, 5000, 10000, 25000, 50000];
const MIN_WITHDRAWAL = 1000;
const WITHDRAWAL_FEE = 0.20; // 20%

export const WalletPage = () => {
  const { userData, refreshData } = useAuth();
  const [activeTab, setActiveTab] = useState<'recharge' | 'withdraw'>('recharge');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleRecharge = async () => {
    const numAmount = parseInt(amount);
    if (!numAmount || numAmount <= 0) {
      setMessage({ type: 'error', text: 'Montant invalide' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const result = await rechargePoints(numAmount);
      setMessage({ 
        type: 'success', 
        text: `+${result.amountAdded.toLocaleString()} points ajoutés !` 
      });
      setAmount('');
      await refreshData();
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Erreur' });
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    const numAmount = parseInt(amount);
    if (!numAmount || numAmount < MIN_WITHDRAWAL) {
      setMessage({ type: 'error', text: `Montant minimum: ${MIN_WITHDRAWAL} points` });
      return;
    }

    if (userData && numAmount > userData.pointsBalance) {
      setMessage({ type: 'error', text: 'Solde insuffisant' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const result = await withdrawPoints(numAmount);
      setMessage({ 
        type: 'success', 
        text: `Retrait effectué ! Net: ${result.netAmount.toLocaleString()} pts (frais: ${result.fee.toLocaleString()})` 
      });
      setAmount('');
      await refreshData();
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Erreur' });
    } finally {
      setLoading(false);
    }
  };

  const numAmount = parseInt(amount) || 0;
  const withdrawalFee = activeTab === 'withdraw' ? numAmount * WITHDRAWAL_FEE : 0;
  const netAmount = activeTab === 'withdraw' ? numAmount - withdrawalFee : numAmount;

  return (
    <Layout>
      <div className="animate-fade-in space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Wallet size={28} />
            Portefeuille
          </h1>
          <p className="text-slate-500 mt-1">Gérez vos points</p>
        </div>

        {/* Balance Card */}
        <div className="bg-gradient-to-r from-primary-500 via-purple-500 to-primary-600 rounded-2xl p-6 text-white shadow-xl">
          <p className="text-white/80">Solde actuel</p>
          <p className="text-4xl font-bold mt-2">
            {userData?.pointsBalance?.toLocaleString() || 0} <span className="text-lg font-normal">points</span>
          </p>
        </div>

        {/* Info Banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <Info className="text-blue-500 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-medium text-blue-800">Simulation uniquement</p>
              <p className="text-sm text-blue-700 mt-1">
                Les recharges et retraits sont simulés. Aucune transaction réelle n'est effectuée.
                Dans un vrai système pyramidal, les retraits sont souvent bloqués ou retardés.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="flex border-b border-slate-100">
            <button
              onClick={() => { setActiveTab('recharge'); setMessage(null); }}
              className={`flex-1 py-4 font-medium transition-colors flex items-center justify-center gap-2 ${
                activeTab === 'recharge'
                  ? 'text-emerald-600 bg-emerald-50 border-b-2 border-emerald-500'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <ArrowDownLeft size={20} />
              Recharger
            </button>
            <button
              onClick={() => { setActiveTab('withdraw'); setMessage(null); }}
              className={`flex-1 py-4 font-medium transition-colors flex items-center justify-center gap-2 ${
                activeTab === 'withdraw'
                  ? 'text-red-600 bg-red-50 border-b-2 border-red-500'
                  : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              <ArrowUpRight size={20} />
              Retirer
            </button>
          </div>

          <div className="p-6">
            {/* Message */}
            {message && (
              <div className={`flex items-center gap-2 px-4 py-3 rounded-xl mb-6 ${
                message.type === 'success' 
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                  : 'bg-red-50 border border-red-200 text-red-700'
              }`}>
                {message.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
                <span>{message.text}</span>
              </div>
            )}

            {activeTab === 'recharge' ? (
              <>
                <h3 className="font-semibold text-slate-800 mb-4">Montants rapides</h3>
                <div className="grid grid-cols-3 gap-3 mb-6">
                  {RECHARGE_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setAmount(amt.toString())}
                      className={`py-3 rounded-xl font-medium transition-all ${
                        amount === amt.toString()
                          ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
                <div className="flex items-center gap-2 text-amber-700">
                  <Percent size={18} />
                  <span className="font-medium">Frais de retrait: 20%</span>
                </div>
                <p className="text-sm text-amber-600 mt-1">
                  Minimum de retrait: {MIN_WITHDRAWAL.toLocaleString()} points
                </p>
              </div>
            )}

            {/* Amount Input */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Montant personnalisé
              </label>
              <div className="relative">
                <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Entrez un montant"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-12 pr-16 py-4 text-lg font-medium focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  min="1"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500">pts</span>
              </div>
            </div>

            {/* Preview */}
            {numAmount > 0 && activeTab === 'withdraw' && (
              <div className="bg-slate-50 rounded-xl p-4 mb-6 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Montant demandé</span>
                  <span className="text-slate-700">{numAmount.toLocaleString()} pts</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Frais (20%)</span>
                  <span className="text-red-500">-{withdrawalFee.toLocaleString()} pts</span>
                </div>
                <div className="border-t border-slate-200 pt-2 flex justify-between font-semibold">
                  <span className="text-slate-700">Vous recevez</span>
                  <span className="text-emerald-600">{netAmount.toLocaleString()} pts</span>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              onClick={activeTab === 'recharge' ? handleRecharge : handleWithdraw}
              disabled={loading || numAmount <= 0}
              className={`w-full py-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                activeTab === 'recharge'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/30'
                  : 'bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg shadow-red-500/30'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Traitement...
                </>
              ) : activeTab === 'recharge' ? (
                <>
                  <ArrowDownLeft size={20} />
                  Recharger {numAmount > 0 && `${numAmount.toLocaleString()} pts`}
                </>
              ) : (
                <>
                  <ArrowUpRight size={20} />
                  Retirer {numAmount > 0 && `${numAmount.toLocaleString()} pts`}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
};