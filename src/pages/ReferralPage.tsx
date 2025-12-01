import {
    AlertTriangle,
    CheckCircle,
    Copy,
    Gift,
    Percent,
    Share2,
    Users
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Layout } from './Layout';

export const ReferralPage = () => {
  const { userData, transactions } = useAuth();
  const [copied, setCopied] = useState(false);

  const referralCode = userData?.referralCode || '';
  const referralLink = `${window.location.origin}/register?ref=${referralCode}`;

  // Calculate referral earnings
  const referralEarnings = transactions
    .filter(tx => tx.type === 'referral_bonus')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const shareLink = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Rejoins PyramidSim',
        text: 'Inscris-toi avec mon code de parrainage et reçois 1000 points gratuits !',
        url: referralLink,
      });
    } else {
      copyToClipboard(referralLink);
    }
  };

  return (
    <Layout>
      <div className="animate-fade-in space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Users size={28} />
            Programme de parrainage
          </h1>
          <p className="text-slate-500 mt-1">Invitez vos amis et gagnez 25% de leurs achats</p>
        </div>

        {/* Warning */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-amber-500 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-medium text-amber-800">Rappel éducatif</p>
              <p className="text-sm text-amber-700 mt-1">
                Dans un vrai système pyramidal, le parrainage est le principal moyen de générer de l'argent. 
                Les systèmes s'effondrent quand il n'y a plus assez de nouveaux participants. 
                C'est pourquoi ces systèmes sont illégaux.
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Users className="text-purple-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-purple-600">Mes filleuls</p>
                <p className="text-2xl font-bold text-purple-700">
                  {userData?.referralsCount || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center">
                <Gift className="text-emerald-600" size={24} />
              </div>
              <div>
                <p className="text-sm text-emerald-600">Gains de parrainage</p>
                <p className="text-2xl font-bold text-emerald-700">
                  {referralEarnings.toLocaleString()} pts
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Referral Code */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Votre code de parrainage</h2>
          
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-gradient-to-r from-primary-50 to-purple-50 border-2 border-primary-200 rounded-xl px-6 py-4">
              <p className="text-3xl font-bold text-primary-600 tracking-wider text-center">
                {referralCode}
              </p>
            </div>
            
            <button
              onClick={() => copyToClipboard(referralCode)}
              className="p-4 bg-primary-100 hover:bg-primary-200 text-primary-600 rounded-xl transition-colors"
            >
              {copied ? <CheckCircle size={24} /> : <Copy size={24} />}
            </button>
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Lien d'invitation
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={referralLink}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-600"
              />
              <button
                onClick={() => copyToClipboard(referralLink)}
                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-colors"
              >
                <Copy size={20} />
              </button>
              <button
                onClick={shareLink}
                className="p-3 bg-primary-500 hover:bg-primary-600 text-white rounded-xl transition-colors"
              >
                <Share2 size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* How it works */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-6">Comment ça marche</h2>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-500/30">
                <Share2 className="text-white" size={28} />
              </div>
              <h3 className="font-semibold text-slate-800">1. Partagez</h3>
              <p className="text-sm text-slate-500 mt-2">
                Envoyez votre lien d'invitation à vos amis
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-purple-500/30">
                <Users className="text-white" size={28} />
              </div>
              <h3 className="font-semibold text-slate-800">2. Ils s'inscrivent</h3>
              <p className="text-sm text-slate-500 mt-2">
                Vos amis créent un compte avec votre code
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-500/30">
                <Gift className="text-white" size={28} />
              </div>
              <h3 className="font-semibold text-slate-800">3. Vous gagnez</h3>
              <p className="text-sm text-slate-500 mt-2">
                Recevez 25% de chaque machine qu'ils achètent
              </p>
            </div>
          </div>
        </div>

        {/* Commission Details */}
        <div className="bg-gradient-to-r from-primary-500 via-purple-500 to-primary-600 rounded-2xl p-6 text-white">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
              <Percent className="text-white" size={32} />
            </div>
            <div>
              <h3 className="text-xl font-bold">Commission de 25%</h3>
              <p className="text-white/80 mt-1">
                Chaque fois qu'un de vos filleuls achète une machine, vous recevez automatiquement 25% du prix en points !
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[2000, 5000, 10000, 25000].map((price) => (
              <div key={price} className="bg-white/20 rounded-xl p-4 text-center">
                <p className="text-sm text-white/70">Machine {price.toLocaleString()}</p>
                <p className="text-xl font-bold">+{(price * 0.25).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Referral Earnings */}
        {transactions.filter(tx => tx.type === 'referral_bonus').length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800">
                Commissions récentes
              </h2>
            </div>

            <div className="divide-y divide-slate-100">
              {transactions
                .filter(tx => tx.type === 'referral_bonus')
                .slice(0, 5)
                .map((tx) => (
                  <div key={tx.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                        <Users className="text-purple-600" size={18} />
                      </div>
                      <div>
                        <p className="font-medium text-slate-800">Commission parrainage</p>
                        <p className="text-sm text-slate-500">
                          Machine de {Number(tx.metadata?.machine_price || 0).toLocaleString()} pts
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-emerald-600">
                      +{tx.amount.toLocaleString()} pts
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};