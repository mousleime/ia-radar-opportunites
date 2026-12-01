import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Wrench,
} from 'lucide-react';
import { ActionPlan, CapitalProfile, Opportunity } from '../types';
import { formatBeninDateTime, formatFcfa } from '../services/radarService';

interface ActionPlansViewProps {
  opportunities: Opportunity[];
  plans: ActionPlan[];
  activePlanId: string;
  targetOpportunityId: string | null;
  capitalProfile: CapitalProfile;
  onSelectPlanId: (id: string) => void;
  onGeneratePlanForOpportunity: (opp: Opportunity) => void;
  isGeneratingPlanForId: string | null;
  planError: string | null;
  onToggleStepCompleted: (planId: string, stepId: string) => void;
  onRequestValidatePlan: (opp: Opportunity) => void;
  onBackToAnalysis: () => void;
}

export const ActionPlansView: React.FC<ActionPlansViewProps> = ({
  opportunities,
  plans,
  activePlanId,
  targetOpportunityId,
  capitalProfile,
  onSelectPlanId,
  onGeneratePlanForOpportunity,
  isGeneratingPlanForId,
  planError,
  onToggleStepCompleted,
  onRequestValidatePlan,
  onBackToAnalysis,
}) => {
  const [selectedOppToBuild, setSelectedOppToBuild] = useState<string>(
    targetOpportunityId || opportunities[0]?.id || ''
  );

  useEffect(() => {
    if (targetOpportunityId) {
      setSelectedOppToBuild(targetOpportunityId);
    }
  }, [targetOpportunityId]);

  const generatingOpp = isGeneratingPlanForId
    ? opportunities.find((o) => o.id === isGeneratingPlanForId) || null
    : null;

  const activePlan = plans.find((p) => p.id === activePlanId) || plans[0] || null;
  const linkedOpp = activePlan
    ? opportunities.find((o) => o.id === activePlan.opportunityId) || null
    : null;

  const reserveFcfa = Math.round(
    (capitalProfile.totalAvailableFcfa * capitalProfile.safetyReservePercent) / 100
  );
  const deployableFcfa = Math.max(0, capitalProfile.totalAvailableFcfa - reserveFcfa);
  const maxPerOppFcfa = Math.round(
    (deployableFcfa * capitalProfile.maxAllocationPerOpportunityPercent) / 100
  );

  const handleExportText = (plan: ActionPlan) => {
    const steps = Array.isArray(plan.steps) ? plan.steps : [];
    const budget = Array.isArray(plan.budgetBreakdown) ? plan.budgetBreakdown : [];
    const tools = Array.isArray(plan.tools) ? plan.tools : [];
    const risks = Array.isArray(plan.risksAndMitigations) ? plan.risksAndMitigations : [];
    const conditions = Array.isArray(plan.successConditions) ? plan.successConditions : [];
    const indicators = Array.isArray(plan.trackingIndicators) ? plan.trackingIndicators : [];

    const lines = [
      `PLAN D'ACTION — IA DU RADAR DES OPPORTUNITÉS`,
      `Opportunité : ${plan.opportunityTitle}`,
      `Statut : ${plan.validated ? 'Validé par l’utilisateur' : 'En préparation'}`,
      `Budget total estimé : ${formatFcfa(plan.totalEstimatedBudgetFcfa)}`,
      '',
      'RÉSUMÉ :',
      plan.summary,
      '',
      'OBJECTIF :',
      plan.objective || '',
      '',
      'ADAPTATION AU CAPITAL :',
      plan.capitalAdaptationNote || '',
      '',
      'ÉTAPES :',
      ...steps.map(
        (s) =>
          `${s.order}. [${s.completed ? 'X' : ' '}] ${s.title} (${s.duration}) — ${s.description} | Livrable : ${s.deliverable}`
      ),
      '',
      'BUDGET DÉTAILLÉ :',
      ...budget.map((b) => `- ${b.label} : ${formatFcfa(b.amountFcfa)} (${b.category})`),
      '',
      'OUTILS :',
      ...tools.map((t) => `- ${t}`),
      '',
      'RISQUES & PRÉVENTION :',
      ...risks.map((r) => `- ${r.risk} => ${r.mitigation}`),
      '',
      'CONDITIONS DE RÉUSSITE :',
      ...conditions.map((c) => `- ${c}`),
      '',
      'INDICATEURS DE SUIVI :',
      ...indicators.map((ind) => `- ${ind}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plan-action-${plan.opportunityId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const retryOpportunity =
    opportunities.find((o) => o.id === (targetOpportunityId || selectedOppToBuild)) || null;

  return (
    <div className="space-y-6">
      {/* Top Plan Generator & Back Navigation Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={onBackToAnalysis}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Revenir à l’analyse comparative</span>
          </button>

          <span className="text-xs text-slate-500 tabular-nums">
            Capital mobilisable : <strong className="text-slate-900">{formatFcfa(deployableFcfa)}</strong>{' '}
            · Plafond prudent : <strong className="text-violet-700">{formatFcfa(maxPerOppFcfa)}</strong>
          </span>
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex-1 space-y-1">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Préparation des plans d’action opérationnels
            </h2>
            <p className="text-xs text-slate-600">
              Générez un plan complet via Gemini IA (objectif, étapes, budget FCFA adapté à votre plafond prudent, outils, calendrier, risques, conditions de réussite et indicateurs de suivi).
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center shrink-0">
            <select
              aria-label="Choisir une opportunité pour générer un plan"
              value={selectedOppToBuild}
              onChange={(e) => setSelectedOppToBuild(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 max-w-xs focus:border-violet-600 focus:outline-none"
            >
              {opportunities.map((opp) => (
                <option key={opp.id} value={opp.id}>
                  {opp.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={!selectedOppToBuild || isGeneratingPlanForId !== null}
              onClick={() => {
                const target = opportunities.find((o) => o.id === selectedOppToBuild);
                if (target) onGeneratePlanForOpportunity(target);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50 whitespace-nowrap"
            >
              {isGeneratingPlanForId !== null ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>
                {isGeneratingPlanForId !== null
                  ? 'Génération en cours...'
                  : 'Préparer un plan avec l’IA'}
              </span>
            </button>
          </div>
        </div>

        {planError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Échec de la préparation du plan d’action IA</p>
                <p className="mt-0.5 leading-relaxed">{planError}</p>
              </div>
            </div>
            {retryOpportunity && (
              <button
                type="button"
                disabled={isGeneratingPlanForId !== null}
                onClick={() => onGeneratePlanForOpportunity(retryOpportunity)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Réessayer</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Active Generation Loading State (never shows a blank page) */}
      {isGeneratingPlanForId && (
        <section className="rounded-xl border border-violet-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-violet-600 shrink-0" />
            <div>
              <p className="font-display text-sm font-bold text-slate-900">
                Préparation du plan d’action personnalisé par Gemini IA...
              </p>
              <p className="text-xs text-slate-600">
                {generatingOpp
                  ? `Opportunité ciblée : « ${generatingOpp.title} » · Calibrage sur ${formatFcfa(maxPerOppFcfa)} de plafond prudent`
                  : 'Structuration des étapes, du budget FCFA et des indicateurs de suivi.'}
              </p>
            </div>
          </div>
          <div className="space-y-2.5 pt-2">
            <div className="h-3.5 w-2/3 rounded bg-slate-200 animate-pulse" />
            <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
              <div className="h-24 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-24 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-24 rounded-lg bg-slate-100 animate-pulse" />
            </div>
          </div>
        </section>
      )}

      {/* Plans Workspace */}
      {plans.length === 0 && !isGeneratingPlanForId ? (
        <section className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <p className="font-display text-base font-bold text-slate-900">
            Aucun plan d’action enregistré pour l’instant
          </p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Sélectionnez une opportunité ci-dessus et cliquez sur « Préparer un plan avec l’IA » pour générer votre feuille de route complète.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left List of Prepared Plans */}
          <div className="lg:col-span-4 space-y-3">
            <p className="text-xs font-semibold text-slate-600 px-1">
              Plans enregistrés ({plans.length})
            </p>
            {plans.map((plan) => {
              const steps = Array.isArray(plan.steps) ? plan.steps : [];
              const isSelected = activePlan?.id === plan.id;
              const completedSteps = steps.filter((s) => s.completed).length;

              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => onSelectPlanId(plan.id)}
                  className={`w-full text-left rounded-xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-violet-600 bg-white ring-2 ring-violet-600/15'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      {plan.isDemoExample
                        ? 'Exemple fictif de démonstration'
                        : `Plan généré par IA${plan.modelName ? ` (${plan.modelName})` : ''}`}
                    </span>
                    <span
                      className={`font-semibold ${
                        plan.validated ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {plan.validated ? 'Validé' : 'Brouillon'}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 leading-snug">
                    {plan.opportunityTitle}
                  </h3>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                    <span className="font-mono text-slate-800 font-medium">
                      Budget : {formatFcfa(plan.totalEstimatedBudgetFcfa)}
                    </span>
                    <span>
                      {completedSteps}/{steps.length} étapes
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Detailed Plan Document */}
          {activePlan && (
            <article className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
              <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {activePlan.isDemoExample
                      ? 'Exemple fictif de démonstration'
                      : `Plan personnalisé généré par Gemini IA${
                          activePlan.modelName ? ` (${activePlan.modelName})` : ''
                        }`}{' '}
                    · {formatBeninDateTime(activePlan.createdAt)}
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-slate-900">
                    {activePlan.opportunityTitle}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleExportText(activePlan)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Exporter (.txt)</span>
                  </button>

                  {linkedOpp && (
                    <button
                      type="button"
                      onClick={() => onRequestValidatePlan(linkedOpp)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                        activePlan.validated
                          ? 'border border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'bg-violet-600 text-white hover:bg-violet-700'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{activePlan.validated ? 'Plan validé' : 'Valider mon plan'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 1. Résumé + 2. Objectif + 3. Budget & Adaptation Capital */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2 space-y-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-bold text-slate-900">Résumé de l’opportunité</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {activePlan.summary}
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <Target className="h-3.5 w-3.5 text-violet-600" />
                      <span>Objectif à atteindre</span>
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                      {activePlan.objective}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-[#0B1120] p-4 text-white flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-slate-400">Budget total estimé</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-violet-300 tabular-nums">
                      {formatFcfa(activePlan.totalEstimatedBudgetFcfa)}
                    </p>
                  </div>
                  <div className="border-t border-slate-800 pt-3 text-[11px] leading-relaxed text-slate-300">
                    <p className="font-semibold text-white mb-1">Adaptation à votre capital</p>
                    <p>{activePlan.capitalAdaptationNote}</p>
                  </div>
                </div>
              </div>

              {/* 4. Étapes de réalisation */}
              <section className="space-y-3">
                <h4 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                  <ClipboardCheck className="h-4 w-4 text-violet-600" />
                  <span>Étapes de réalisation</span>
                </h4>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {(Array.isArray(activePlan.steps) ? activePlan.steps : []).map((step) => (
                    <label
                      key={step.id}
                      className="flex items-start gap-3.5 p-4 cursor-pointer hover:bg-slate-50/70 transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(step.completed)}
                        onChange={() => onToggleStepCompleted(activePlan.id, step.id)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-600"
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              step.completed ? 'line-through text-slate-400' : 'text-slate-900'
                            }`}
                          >
                            {step.order}. {step.title}
                          </span>
                          <span className="font-mono text-[11px] text-violet-700 font-medium">
                            {step.duration}
                          </span>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600">{step.description}</p>
                        <p className="text-[11px] text-slate-500">
                          <strong className="text-slate-700">Livrable attendu :</strong>{' '}
                          {step.deliverable}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              </section>

              {/* 5. Budget détaillé + 6. Outils + 7. Calendrier */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <section className="space-y-3">
                  <h4 className="font-display text-sm font-bold text-slate-900">
                    Budget détaillé en FCFA & dépenses
                  </h4>
                  <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
                    {(Array.isArray(activePlan.budgetBreakdown)
                      ? activePlan.budgetBreakdown
                      : []
                    ).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3 p-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">{item.label}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.category} {item.optional ? '· Optionnel' : '· Requis'}
                          </p>
                        </div>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                          {formatFcfa(item.amountFcfa)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-lg border border-slate-200 p-3.5">
                    <p className="text-xs font-bold text-slate-800 mb-1.5">
                      Dépenses récurrentes à prévoir
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {(Array.isArray(activePlan.recurringExpenses)
                        ? activePlan.recurringExpenses
                        : []
                      ).map((exp, i) => (
                        <li key={i}>• {exp}</li>
                      ))}
                    </ul>
                  </div>
                </section>

                <section className="space-y-3">
                  <h4 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                    <Calendar className="h-4 w-4 text-violet-600" />
                    <span>Calendrier d’exécution</span>
                  </h4>
                  <div className="rounded-lg border border-slate-200 divide-y divide-slate-100">
                    {(Array.isArray(activePlan.calendar) ? activePlan.calendar : []).map(
                      (cal, idx) => (
                        <div key={idx} className="p-3 text-xs">
                          <span className="font-mono font-semibold text-violet-700">{cal.week}</span>
                          <p className="mt-0.5 text-slate-700">{cal.focus}</p>
                        </div>
                      )
                    )}
                  </div>

                  <div className="rounded-lg border border-slate-200 p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-slate-800 mb-1.5">
                      <Wrench className="h-3.5 w-3.5 text-slate-500" />
                      <span>Outils et ressources nécessaires</span>
                    </p>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {(Array.isArray(activePlan.tools) ? activePlan.tools : []).map((tool, i) => (
                        <li key={i}>• {tool}</li>
                      ))}
                    </ul>
                  </div>
                </section>
              </div>

              {/* 8. Conditions de réussite + 9. Indicateurs de suivi */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 border-t border-slate-100 pt-5">
                <section className="space-y-2.5">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Conditions de réussite</span>
                  </h4>
                  <ul className="rounded-lg border border-slate-200 p-3.5 space-y-2 text-xs text-slate-700">
                    {(Array.isArray(activePlan.successConditions)
                      ? activePlan.successConditions
                      : []
                    ).map((cond, i) => (
                      <li key={i}>• {cond}</li>
                    ))}
                  </ul>
                </section>

                <section className="space-y-2.5">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold text-violet-800">
                    <Activity className="h-4 w-4" />
                    <span>Indicateurs de suivi</span>
                  </h4>
                  <ul className="rounded-lg border border-slate-200 p-3.5 space-y-2 text-xs text-slate-700">
                    {(Array.isArray(activePlan.trackingIndicators)
                      ? activePlan.trackingIndicators
                      : []
                    ).map((ind, i) => (
                      <li key={i}>• {ind}</li>
                    ))}
                  </ul>
                </section>
              </div>

              {/* Risques & Contrôles sécurité */}
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 border-t border-slate-100 pt-5">
                <section className="space-y-2.5">
                  <h4 className="text-xs font-bold text-rose-800">
                    Risques et mesures de prévention
                  </h4>
                  <div className="space-y-2.5">
                    {(Array.isArray(activePlan.risksAndMitigations)
                      ? activePlan.risksAndMitigations
                      : []
                    ).map((r, i) => (
                      <div key={i} className="rounded-lg border border-slate-200 p-3 text-xs">
                        <p className="font-semibold text-slate-900">Risque : {r.risk}</p>
                        <p className="mt-1 text-slate-600">Prévention : {r.mitigation}</p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="space-y-2.5">
                  <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <ShieldCheck className="h-4 w-4 text-violet-600" />
                    <span>Points de contrôle sécurité</span>
                  </h4>
                  <ul className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs text-slate-700">
                    {(Array.isArray(activePlan.securityChecklist)
                      ? activePlan.securityChecklist
                      : []
                    ).map((chk, i) => (
                      <li key={i}>✓ {chk}</li>
                    ))}
                  </ul>
                </section>
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
};
