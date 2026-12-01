import React, { useState } from 'react';
import {
  AlertTriangle,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Wallet,
} from 'lucide-react';
import { CapitalProfile, ExpenseEntry, Opportunity } from '../types';
import { formatFcfa } from '../services/radarService';

interface CapitalViewProps {
  capitalProfile: CapitalProfile;
  opportunities: Opportunity[];
  onUpdateCapitalProfile: (next: CapitalProfile) => void;
}

export const CapitalView: React.FC<CapitalViewProps> = ({
  capitalProfile,
  opportunities,
  onUpdateCapitalProfile,
}) => {
  const [newExpenseLabel, setNewExpenseLabel] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newExpenseFreq, setNewExpenseFreq] = useState<'Mensuel' | 'Ponctuel'>('Mensuel');
  const [newExpenseCat, setNewExpenseCat] = useState('Connexion & Outils');
  const [simulatedOppId, setSimulatedOppId] = useState<string>(opportunities[0]?.id || '');

  const reserveFcfa = Math.round(
    (capitalProfile.totalAvailableFcfa * capitalProfile.safetyReservePercent) / 100
  );
  const deployableFcfa = Math.max(0, capitalProfile.totalAvailableFcfa - reserveFcfa);
  const maxPerTestFcfa = Math.round(
    (deployableFcfa * capitalProfile.maxAllocationPerOpportunityPercent) / 100
  );

  const monthlyExpensesTotal = capitalProfile.expenses
    .filter((e) => e.frequency === 'Mensuel')
    .reduce((sum, e) => sum + e.amountFcfa, 0);
  const oneOffExpensesTotal = capitalProfile.expenses
    .filter((e) => e.frequency === 'Ponctuel')
    .reduce((sum, e) => sum + e.amountFcfa, 0);

  const monthlyNetMargin = capitalProfile.monthlyBudgetFcfa - monthlyExpensesTotal;

  const simulatedOpp = opportunities.find((o) => o.id === simulatedOppId) || opportunities[0];
  const oppRequired = simulatedOpp ? simulatedOpp.capitalRequiredFcfa : 0;
  const remainingDeployableAfterOpp = deployableFcfa - oppRequired - oneOffExpensesTotal;
  const exceedsMaxAllocation = oppRequired > maxPerTestFcfa;
  const exceedsDeployable = oppRequired > deployableFcfa;

  const handleNumberChange = (
    field: keyof Pick<
      CapitalProfile,
      'totalAvailableFcfa' | 'safetyReservePercent' | 'monthlyBudgetFcfa' | 'maxAllocationPerOpportunityPercent'
    >,
    rawValue: string
  ) => {
    const parsed = Math.max(0, Number(rawValue) || 0);
    if (field === 'safetyReservePercent') {
      // Ne jamais risquer 100 % du capital : plancher minimum de sécurité à 30 %
      const clamped = Math.min(90, Math.max(30, parsed));
      onUpdateCapitalProfile({ ...capitalProfile, safetyReservePercent: clamped });
      return;
    }
    if (field === 'maxAllocationPerOpportunityPercent') {
      const clamped = Math.min(50, Math.max(5, parsed));
      onUpdateCapitalProfile({ ...capitalProfile, maxAllocationPerOpportunityPercent: clamped });
      return;
    }
    onUpdateCapitalProfile({ ...capitalProfile, [field]: parsed });
  };

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Math.max(0, Number(newExpenseAmount) || 0);
    if (!newExpenseLabel.trim() || amount <= 0) return;

    const entry: ExpenseEntry = {
      id: `exp-${Date.now()}`,
      label: newExpenseLabel.trim(),
      amountFcfa: amount,
      frequency: newExpenseFreq,
      category: newExpenseCat,
    };

    onUpdateCapitalProfile({
      ...capitalProfile,
      expenses: [entry, ...capitalProfile.expenses],
    });
    setNewExpenseLabel('');
    setNewExpenseAmount('');
  };

  const handleRemoveExpense = (id: string) => {
    onUpdateCapitalProfile({
      ...capitalProfile,
      expenses: capitalProfile.expenses.filter((e) => e.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      {/* Prudence Principle Banner */}
      <div className="rounded-xl border border-slate-200 bg-[#0B1120] p-5 text-white flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Règle stricte de gestion du capital</span>
          </div>
          <p className="text-sm text-slate-200">
            Votre capital total n’est jamais considéré comme une somme à risquer : une réserve minimale de 30 % reste systématiquement protégée.
          </p>
        </div>
        <div className="text-left md:text-right shrink-0">
          <p className="text-[11px] text-slate-400">Plafond prudent par opération</p>
          <p className="font-mono text-xl font-bold text-violet-300 tabular-nums">
            {formatFcfa(maxPerTestFcfa)}
          </p>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Capital total déclaré</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatFcfa(capitalProfile.totalAvailableFcfa)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Base de calcul globale</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            Réserve protégée ({capitalProfile.safetyReservePercent} %)
          </p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatFcfa(reserveFcfa)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Intouchable · Hors risque</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Capital mobilisable</p>
          <p className="mt-2 font-mono text-2xl font-bold text-violet-700 tabular-nums">
            {formatFcfa(deployableFcfa)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Max {capitalProfile.maxAllocationPerOpportunityPercent} % / opportunité
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Marge mensuelle nette</p>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              monthlyNetMargin >= 0 ? 'text-slate-900' : 'text-rose-700'
            }`}
          >
            {formatFcfa(monthlyNetMargin)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Budget {formatFcfa(capitalProfile.monthlyBudgetFcfa)} − {formatFcfa(monthlyExpensesTotal)}
          </p>
        </div>
      </div>

      {/* Main 2-column configuration & simulation */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Capital & Expenses form */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <Wallet className="h-4 w-4 text-violet-600" />
              <span>Paramètres financiers personnels</span>
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Renseignez vos montants réels en FCFA pour calibrer les recommandations.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="cap-total" className="block text-xs font-medium text-slate-700 mb-1">
                Capital disponible total (FCFA)
              </label>
              <input
                id="cap-total"
                type="number"
                min={0}
                step={5000}
                value={capitalProfile.totalAvailableFcfa}
                onChange={(e) => handleNumberChange('totalAvailableFcfa', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cap-monthly" className="block text-xs font-medium text-slate-700 mb-1">
                Budget mensuel d’activité (FCFA)
              </label>
              <input
                id="cap-monthly"
                type="number"
                min={0}
                step={2500}
                value={capitalProfile.monthlyBudgetFcfa}
                onChange={(e) => handleNumberChange('monthlyBudgetFcfa', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cap-reserve" className="block text-xs font-medium text-slate-700 mb-1">
                Réserve de sécurité protégée (30 % – 90 %)
              </label>
              <input
                id="cap-reserve"
                type="number"
                min={30}
                max={90}
                value={capitalProfile.safetyReservePercent}
                onChange={(e) => handleNumberChange('safetyReservePercent', e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cap-max-alloc" className="block text-xs font-medium text-slate-700 mb-1">
                Plafond max par test (5 % – 50 %)
              </label>
              <input
                id="cap-max-alloc"
                type="number"
                min={5}
                max={50}
                value={capitalProfile.maxAllocationPerOpportunityPercent}
                onChange={(e) =>
                  handleNumberChange('maxAllocationPerOpportunityPercent', e.target.value)
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-violet-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Expenses Tracker */}
          <div className="border-t border-slate-100 pt-5 space-y-4">
            <h4 className="font-display text-sm font-bold text-slate-900">
              Suivi des dépenses opérationnelles
            </h4>

            <form onSubmit={handleAddExpense} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={newExpenseLabel}
                onChange={(e) => setNewExpenseLabel(e.target.value)}
                placeholder="Ex. : Forfait fibre / MTN MoMo"
                className="sm:col-span-5 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
              />
              <input
                type="number"
                min={100}
                step={500}
                value={newExpenseAmount}
                onChange={(e) => setNewExpenseAmount(e.target.value)}
                placeholder="Montant FCFA"
                className="sm:col-span-3 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
              />
              <select
                aria-label="Fréquence de la dépense"
                value={newExpenseFreq}
                onChange={(e) => setNewExpenseFreq(e.target.value as 'Mensuel' | 'Ponctuel')}
                className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
              >
                <option value="Mensuel">Mensuel</option>
                <option value="Ponctuel">Ponctuel</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Ajouter</span>
              </button>
            </form>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>Catégorie par défaut :</span>
              <select
                aria-label="Catégorie de dépense"
                value={newExpenseCat}
                onChange={(e) => setNewExpenseCat(e.target.value)}
                className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-700"
              >
                <option value="Connexion & Outils">Connexion & Outils</option>
                <option value="Frais Mobile Money / Banque">Frais Mobile Money / Banque</option>
                <option value="Stock / Logistique">Stock / Logistique</option>
                <option value="Formation / Test">Formation / Test</option>
              </select>
            </div>

            {capitalProfile.expenses.length === 0 ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 text-center">
                Aucune dépense enregistrée pour l’instant.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {capitalProfile.expenses.map((exp) => (
                  <div
                    key={exp.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{exp.label}</p>
                      <p className="text-[11px] text-slate-500">
                        {exp.category} · {exp.frequency}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {formatFcfa(exp.amountFcfa)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveExpense(exp.id)}
                        aria-label={`Supprimer ${exp.label}`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right: Budget & Margin Simulator */}
        <section className="lg:col-span-6 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="border-b border-slate-100 pb-4">
              <h3 className="font-display text-base font-bold text-slate-900">
                Simulation d’impact sur une opportunité
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Testez la compatibilité budgétaire avant toute prise de décision (simulation mathématique sans promesse de rendement).
              </p>
            </div>

            <div>
              <label htmlFor="sim-opp" className="block text-xs font-medium text-slate-700 mb-1.5">
                Opportunité simulée
              </label>
              <select
                id="sim-opp"
                value={simulatedOppId}
                onChange={(e) => setSimulatedOppId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
              >
                {opportunities.map((opp) => (
                  <option key={opp.id} value={opp.id}>
                    {opp.title} ({formatFcfa(opp.capitalRequiredFcfa)})
                  </option>
                ))}
              </select>
            </div>

            {simulatedOpp && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-slate-200 p-3">
                    <p className="text-slate-500">Coût d’entrée estimé</p>
                    <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                      {formatFcfa(oppRequired)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 p-3">
                    <p className="text-slate-500">Solde mobilisable restant</p>
                    <p
                      className={`mt-1 font-mono text-base font-bold tabular-nums ${
                        remainingDeployableAfterOpp >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {formatFcfa(remainingDeployableAfterOpp)}
                    </p>
                  </div>
                </div>

                {exceedsDeployable ? (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>
                      Incompatible en l’état : le coût d’entrée ({formatFcfa(oppRequired)}) dépasse la totalité de votre capital mobilisable ({formatFcfa(deployableFcfa)}). Ne puisez pas dans votre réserve de sécurité.
                    </span>
                  </div>
                ) : exceedsMaxAllocation ? (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      Vigilance : cette option dépasse votre plafond prudent par opération ({formatFcfa(maxPerTestFcfa)}). Réduisez le périmètre de test ou démarrez en précommande.
                    </span>
                  </div>
                ) : (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 flex items-start gap-2.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      Budget compatible : cette opportunité respecte votre plafond prudent ({formatFcfa(maxPerTestFcfa)}) tout en préservant {formatFcfa(reserveFcfa)} en réserve intouchable.
                    </span>
                  </div>
                )}

                {/* Margin Buffer Simulation Scenarios */}
                <div className="border-t border-slate-100 pt-4 space-y-2.5">
                  <p className="text-xs font-bold text-slate-900">
                    Scénarios de marge opérationnelle (simulation indicative)
                  </p>
                  <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
                    <div className="flex items-center justify-between p-3">
                      <span className="text-slate-600">Scénario prudent (couverture des frais uniquement)</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        Seuil d’équilibre : {formatFcfa(oppRequired + monthlyExpensesTotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3">
                      <span className="text-slate-600">Exposition maximale en cas d’échec complet</span>
                      <span className="font-mono font-semibold text-rose-700 tabular-nums">
                        − {formatFcfa(oppRequired)} (réserve intacte)
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3">
                      <span className="text-slate-600">Autonomie de fonctionnement mensuelle</span>
                      <span className="font-mono font-semibold text-violet-700 tabular-nums">
                        {monthlyExpensesTotal > 0
                          ? `${Math.floor(deployableFcfa / monthlyExpensesTotal)} mois couverts`
                          : 'Aucune charge fixe saisie'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
