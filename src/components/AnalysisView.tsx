import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  ClipboardList,
  Info,
  Loader2,
  ShieldAlert,
  Sparkles,
  Target,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { AIComparativeAnalysis, CapitalProfile, Opportunity } from '../types';
import {
  formatBeninDateTime,
  formatFcfa,
  isValidComparativeAnalysis,
} from '../services/radarService';

interface AnalysisViewProps {
  opportunities: Opportunity[];
  selectedCompareIds: string[];
  onToggleCompareId: (id: string) => void;
  capitalProfile: CapitalProfile;
  latestAnalysis: AIComparativeAnalysis | null;
  analysisError: string | null;
  isAnalyzing: boolean;
  isGeneratingPlanForId: string | null;
  onRunAIAnalysis: (focusQuestion: string) => void;
  onPreparePlan: (opp: Opportunity) => void;
}

const CRITERIA_LABELS: Array<{ key: keyof Opportunity['aiCriteriaScores']; label: string }> = [
  { key: 'rentabilite', label: 'Potentiel de rentabilité' },
  { key: 'capitalRequis', label: 'Accessibilité en capital' },
  { key: 'risquePerte', label: 'Maîtrise du risque de perte' },
  { key: 'fiabiliteSource', label: 'Fiabilité de la source' },
  { key: 'demandeMarche', label: 'Demande du marché' },
  { key: 'concurrence', label: 'Marge face à la concurrence' },
  { key: 'tempsNecessaire', label: 'Rapidité de mise en œuvre' },
  { key: 'accessibiliteAfrique', label: 'Accessibilité depuis l’Afrique / Bénin' },
];

export const AnalysisView: React.FC<AnalysisViewProps> = ({
  opportunities,
  selectedCompareIds,
  onToggleCompareId,
  capitalProfile,
  latestAnalysis,
  analysisError,
  isAnalyzing,
  isGeneratingPlanForId,
  onRunAIAnalysis,
  onPreparePlan,
}) => {
  const [focusQuestion, setFocusQuestion] = useState(
    'Quelle option offre le meilleur équilibre prudence / délai de premier revenu depuis le Bénin ?'
  );

  const selectedOpps = opportunities.filter((o) => selectedCompareIds.includes(o.id));
  const reserveFcfa = Math.round(
    (capitalProfile.totalAvailableFcfa * capitalProfile.safetyReservePercent) / 100
  );
  const deployableFcfa = Math.max(0, capitalProfile.totalAvailableFcfa - reserveFcfa);
  const maxPerOppFcfa = Math.round(
    (deployableFcfa * capitalProfile.maxAllocationPerOpportunityPercent) / 100
  );

  const hasValidReport = !isAnalyzing && isValidComparativeAnalysis(latestAnalysis);

  return (
    <div className="space-y-6">
      {/* Selection & AI Trigger Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Analyse intelligente & comparatif multi-critères
            </h2>
            <p className="mt-1 text-xs text-slate-600 max-w-2xl leading-relaxed">
              Sélectionnez de 1 à 4 opportunités pour lancer un comparatif argumenté par Gemini IA selon votre capital mobilisable réel ({formatFcfa(deployableFcfa)} · plafond prudent {formatFcfa(maxPerOppFcfa)}/opération), sans inventer de notes ni garantir de rentabilité.
            </p>
          </div>
          <button
            type="button"
            disabled={isAnalyzing || selectedOpps.length === 0}
            onClick={() => onRunAIAnalysis(focusQuestion)}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isAnalyzing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {isAnalyzing ? 'Analyse IA en cours...' : 'Lancer l’analyse IA comparative'}
            </span>
          </button>
        </div>

        {/* Selector grid */}
        <div>
          <p className="text-xs font-semibold text-slate-700 mb-2.5">
            Opportunités sélectionnées pour comparaison ({selectedOpps.length} / 4 max) :
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {opportunities.map((opp) => {
              const checked = selectedCompareIds.includes(opp.id);
              const disabled = !checked && selectedCompareIds.length >= 4;
              return (
                <button
                  key={opp.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onToggleCompareId(opp.id)}
                  className={`flex items-start gap-3 rounded-lg border p-3 text-left transition-colors ${
                    checked
                      ? 'border-violet-600 bg-violet-50/60'
                      : 'border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{opp.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {formatFcfa(opp.capitalRequiredFcfa)} · Risque {opp.riskLevel.toLowerCase()} ·{' '}
                      {opp.isDemo ? 'Démo fictive' : 'Source réelle'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional focus prompt */}
        <div>
          <label htmlFor="ai-focus-question" className="block text-xs font-medium text-slate-700 mb-1.5">
            Orientation de l’analyse (optionnel)
          </label>
          <input
            id="ai-focus-question"
            type="text"
            value={focusQuestion}
            onChange={(e) => setFocusQuestion(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
          />
        </div>
      </section>

      {/* Error State (explicit, never renders an empty Gemini report) */}
      {analysisError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900 flex items-start gap-3"
        >
          <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Impossible d’afficher l’analyse Gemini IA</p>
            <p className="text-xs leading-relaxed">{analysisError}</p>
            <p className="text-[11px] text-rose-700">
              Aucune synthèse partielle ou vide n’a été affichée. Vérifiez la sélection et relancez l’analyse.
            </p>
          </div>
        </div>
      )}

      {/* Quantitative 8-Criteria Comparison Matrix (from dataset) */}
      {selectedOpps.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <h3 className="font-display text-base font-bold text-slate-900">
              Matrice des 8 critères (repères du catalogue de démonstration sur 10)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Valeurs indicatives associées aux fiches fictives pour préparer la comparaison ; l’IA n’invente aucune nouvelle note.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-6 py-3 font-semibold">Critère d’évaluation</th>
                  {selectedOpps.map((opp) => (
                    <th key={opp.id} className="px-4 py-3 font-semibold min-w-[180px]">
                      <span className="line-clamp-2 text-slate-900">{opp.title}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CRITERIA_LABELS.map((crit) => (
                  <tr key={crit.key} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-medium text-slate-700">{crit.label}</td>
                    {selectedOpps.map((opp) => {
                      const val = opp.aiCriteriaScores[crit.key];
                      return (
                        <td key={opp.id} className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono font-semibold text-slate-900 tabular-nums w-8">
                              {val}/10
                            </span>
                            <div className="h-1.5 w-24 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-violet-600"
                                style={{ width: `${val * 10}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="bg-slate-50/70">
                  <td className="px-6 py-3 font-semibold text-slate-900">Capital requis (FCFA)</td>
                  {selectedOpps.map((opp) => (
                    <td key={opp.id} className="px-4 py-3 font-mono font-semibold text-slate-900 tabular-nums">
                      {formatFcfa(opp.capitalRequiredFcfa)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Loading skeleton */}
      {isAnalyzing && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-medium text-violet-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Interrogation du backend Gemini et validation de la réponse...</span>
          </div>
          <div className="h-4 w-56 rounded bg-slate-200 animate-pulse" />
          <div className="h-3 w-full rounded bg-slate-100 animate-pulse" />
          <div className="h-3 w-4/5 rounded bg-slate-100 animate-pulse" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 pt-2">
            <div className="h-36 rounded-lg bg-slate-100 animate-pulse" />
            <div className="h-36 rounded-lg bg-slate-100 animate-pulse" />
          </div>
        </section>
      )}

      {/* Prompt state when no valid report exists yet */}
      {!isAnalyzing && !hasValidReport && !analysisError && (
        <section className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-2">
          <p className="font-display text-sm font-bold text-slate-900">
            Aucune analyse IA générée pour la sélection actuelle
          </p>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Cliquez sur « Lancer l’analyse IA comparative » ci-dessus pour obtenir une comparaison argumentée, adaptée à votre capital mobilisable ({formatFcfa(deployableFcfa)}).
          </p>
        </section>
      )}

      {/* Validated Gemini Comparative Analysis Report */}
      {hasValidReport && latestAnalysis && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs font-semibold text-violet-700 tabular-nums">
                Synthèse générée par Gemini IA ({latestAnalysis.modelName}) ·{' '}
                {formatBeninDateTime(latestAnalysis.createdAt)}
              </p>
              <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                Rapport comparatif d’aide à la décision
              </h3>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              {latestAnalysis.comparisons.length} opportunité(s) comparée(s)
            </span>
          </div>

          {/* Clear distinction between demo data and real user inputs */}
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
            <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Origine des données : </span>
              <span>{latestAnalysis.dataOriginNote}</span>
            </div>
          </div>

          {/* Executive Summary & Capital Fit */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-900">Résumé comparatif</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
                {latestAnalysis.executiveSummary}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#0B1120] p-4 text-white">
              <p className="text-xs font-bold text-violet-300">
                Adéquation avec votre capital ({formatFcfa(deployableFcfa)} mobilisables)
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-200 whitespace-pre-line">
                {latestAnalysis.bestFitForCapital}
              </p>
            </div>
          </div>

          {/* Per-opportunity deep comparative cards */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {latestAnalysis.comparisons.map((item) => {
              const sourceOpp =
                opportunities.find((o) => o.id === item.opportunityId) ||
                opportunities.find(
                  (o) =>
                    o.title.trim().toLowerCase() === item.opportunityTitle.trim().toLowerCase()
                );
              const isGeneratingThis = Boolean(sourceOpp && isGeneratingPlanForId === sourceOpp.id);

              return (
                <div
                  key={item.opportunityId || item.opportunityTitle}
                  className="rounded-lg border border-slate-200 p-5 space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="space-y-1 border-b border-slate-100 pb-3">
                      <p className="text-[11px] font-medium text-slate-500">
                        {item.isDemoData
                          ? 'Basé sur une fiche fictive de démonstration'
                          : 'Basé sur une source externe vérifiée'}
                      </p>
                      <h4 className="font-display text-sm font-bold text-slate-900 leading-snug">
                        {item.opportunityTitle}
                      </h4>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold text-slate-800 mb-1">
                        Comparaison argumentée
                      </p>
                      <p className="text-xs leading-relaxed text-slate-700">{item.verdict}</p>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                          <ThumbsUp className="h-3.5 w-3.5" />
                          <span>Avantages</span>
                        </p>
                        <ul className="space-y-1 text-xs text-slate-600">
                          {item.advantages.map((s, i) => (
                            <li key={i}>• {s}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                          <ThumbsDown className="h-3.5 w-3.5 text-slate-500" />
                          <span>Inconvénients</span>
                        </p>
                        <ul className="space-y-1 text-xs text-slate-600">
                          {item.disadvantages.map((d, i) => (
                            <li key={i}>• {d}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-slate-100 pt-3">
                      <div className="space-y-1.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-rose-800">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          <span>Risques identifiés</span>
                        </p>
                        <ul className="space-y-1 text-xs text-slate-600">
                          {item.risks.map((r, i) => (
                            <li key={i}>• {r}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-1.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-bold text-violet-800">
                          <Target className="h-3.5 w-3.5" />
                          <span>Conditions de réussite</span>
                        </p>
                        <ul className="space-y-1 text-xs text-slate-600">
                          {item.successConditions.map((c, i) => (
                            <li key={i}>• {c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-3 text-xs text-slate-600 space-y-1.5">
                      <p>
                        <strong className="text-slate-900">Faisabilité Bénin :</strong>{' '}
                        {item.beninFeasibility}
                      </p>
                      <p>
                        <strong className="text-slate-900">Allocation adaptée au capital :</strong>{' '}
                        {item.recommendedCapitalAllocation}
                      </p>
                    </div>
                  </div>

                  {sourceOpp && (
                    <button
                      type="button"
                      disabled={isGeneratingPlanForId !== null}
                      onClick={() => onPreparePlan(sourceOpp)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-violet-600 bg-white px-3.5 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-50 disabled:opacity-50 whitespace-nowrap"
                    >
                      {isGeneratingThis ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ClipboardList className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {isGeneratingThis
                          ? 'Préparation du plan...'
                          : 'Préparer un plan pour cette option'}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
            <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
            <span>{latestAnalysis.methodologyNote}</span>
          </div>
        </section>
      )}
    </div>
  );
};
