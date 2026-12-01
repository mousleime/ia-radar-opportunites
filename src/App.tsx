import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  AIComparativeAnalysis,
  ActionPlan,
  AppSection,
  CapitalProfile,
  HistoryEntry,
  HistoryEventType,
  Opportunity,
  ScheduleSlot,
} from './types';
import {
  DEMO_OPPORTUNITIES,
  DEMO_SAMPLE_ACTION_PLAN,
} from './data/demoOpportunities';
import {
  DEFAULT_SCHEDULE_SLOTS,
  ServerHealthStatus,
  fetchServerHealth,
  getCurrentBeninClock,
  isValidComparativeAnalysis,
  normalizeStoredActionPlan,
  requestAIActionPlan,
  requestAIComparativeAnalysis,
} from './services/radarService';
import { INITIAL_PI_CONFIG } from './services/piNetworkStub';
import { MobileMenuTrigger, Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { RadarView } from './components/RadarView';
import { AnalysisView } from './components/AnalysisView';
import { ActionPlansView } from './components/ActionPlansView';
import { CapitalView } from './components/CapitalView';
import { HistorySettingsView } from './components/HistorySettingsView';
import { ValidationModal } from './components/ValidationModal';

const STORAGE_KEYS = {
  favorites: 'radar_opp_favorites_v1',
  validated: 'radar_opp_validated_v1',
  plans: 'radar_opp_plans_v1',
  capital: 'radar_opp_capital_v1',
  history: 'radar_opp_history_v1',
  schedule: 'radar_opp_schedule_v1',
  analysis: 'radar_opp_analysis_v1',
};

const DEFAULT_CAPITAL_PROFILE: CapitalProfile = {
  totalAvailableFcfa: 250000,
  safetyReservePercent: 50,
  monthlyBudgetFcfa: 60000,
  maxAllocationPerOpportunityPercent: 25,
  expenses: [
    {
      id: 'exp-init-1',
      label: 'Connexion internet (Fibre / 4G Bénin)',
      amountFcfa: 15000,
      frequency: 'Mensuel',
      category: 'Connexion & Outils',
    },
    {
      id: 'exp-init-2',
      label: 'Frais de transfert & retraits Mobile Money',
      amountFcfa: 3500,
      frequency: 'Mensuel',
      category: 'Frais Mobile Money / Banque',
    },
  ],
};

const SECTION_TITLES: Record<AppSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Tableau de bord',
    subtitle: 'Synthèse des opportunités, répartition et discipline financière',
  },
  radar: {
    title: 'Radar des opportunités',
    subtitle: 'Recherche, filtres multi-critères et fiches détaillées pour le Bénin',
  },
  analysis: {
    title: 'Analyse intelligente',
    subtitle: 'Comparatif IA sur 8 critères sans promesse de gains garantis',
  },
  plans: {
    title: "Plans d'action",
    subtitle: 'Feuilles de route, budgets en FCFA, risques et calendrier',
  },
  capital: {
    title: 'Gestion du capital',
    subtitle: 'Protection de la réserve, dépenses et simulations budgétaires',
  },
  history: {
    title: 'Historique & Paramètres',
    subtitle: 'Journal des décisions, créneaux Bénin et architecture Pi Testnet',
  },
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface ViewErrorBoundaryProps {
  onResetToAnalysis: () => void;
  children: React.ReactNode;
}

interface ViewErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class ViewErrorBoundary extends React.Component<
  ViewErrorBoundaryProps,
  ViewErrorBoundaryState
> {
  constructor(props: ViewErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ViewErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Erreur inattendue lors de l’affichage.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-rose-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-rose-900">
            Un problème d’affichage est survenu dans ce module
          </h2>
          <p className="text-xs text-slate-600">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMessage: '' });
              this.props.onResetToAnalysis();
            }}
            className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700"
          >
            Revenir à l’analyse comparative
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [opportunities] = useState<Opportunity[]>(DEMO_OPPORTUNITIES);
  const [selectedOpportunityId, setSelectedOpportunityId] = useState<string>(
    DEMO_OPPORTUNITIES[0].id
  );

  const [favorites, setFavorites] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.favorites, ['opp-ia-pme-cotonou'])
  );
  const [validatedIds, setValidatedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.validated, [])
  );
  const [plans, setPlans] = useState<ActionPlan[]>(() => {
    const rawPlans = readStorage<unknown[]>(STORAGE_KEYS.plans, [DEMO_SAMPLE_ACTION_PLAN]);
    if (!Array.isArray(rawPlans)) return [DEMO_SAMPLE_ACTION_PLAN];
    const normalized = rawPlans
      .map(normalizeStoredActionPlan)
      .filter((p): p is ActionPlan => p !== null);
    return normalized.length > 0 ? normalized : [DEMO_SAMPLE_ACTION_PLAN];
  });
  const [activePlanId, setActivePlanId] = useState<string>(
    DEMO_SAMPLE_ACTION_PLAN.id
  );
  const [targetPlanOpportunityId, setTargetPlanOpportunityId] = useState<string | null>(
    null
  );

  const [capitalProfile, setCapitalProfile] = useState<CapitalProfile>(() =>
    readStorage<CapitalProfile>(STORAGE_KEYS.capital, DEFAULT_CAPITAL_PROFILE)
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readStorage<HistoryEntry[]>(STORAGE_KEYS.history, [
      {
        id: 'hist-init-1',
        timestamp: '2026-12-01T10:00:00.000Z',
        type: 'CONSULTATION',
        title: 'Initialisation du jeu de démonstration',
        details: 'Chargement de 10 fiches fictives couvrant les 8 catégories surveillées.',
      },
    ])
  );
  const [scheduleSlots, setScheduleSlots] = useState<ScheduleSlot[]>(() =>
    readStorage<ScheduleSlot[]>(STORAGE_KEYS.schedule, DEFAULT_SCHEDULE_SLOTS)
  );

  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([
    'opp-ia-pme-cotonou',
    'opp-ecom-fedapay-benin',
    'opp-freelance-malt-upwork',
  ]);
  const [latestAnalysis, setLatestAnalysis] = useState<AIComparativeAnalysis | null>(() => {
    const cached = readStorage<unknown>(STORAGE_KEYS.analysis, null);
    return isValidComparativeAnalysis(cached) ? cached : null;
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [isGeneratingPlanForId, setIsGeneratingPlanForId] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);

  const [validationTarget, setValidationTarget] = useState<Opportunity | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const [beninClock, setBeninClock] = useState<string>(() => getCurrentBeninClock());
  const [serverHealth, setServerHealth] = useState<ServerHealthStatus | null>(null);

  // Persist states
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.validated, JSON.stringify(validatedIds));
  }, [validatedIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.plans, JSON.stringify(plans));
  }, [plans]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.capital, JSON.stringify(capitalProfile));
  }, [capitalProfile]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.schedule, JSON.stringify(scheduleSlots));
  }, [scheduleSlots]);

  useEffect(() => {
    if (latestAnalysis && isValidComparativeAnalysis(latestAnalysis)) {
      localStorage.setItem(STORAGE_KEYS.analysis, JSON.stringify(latestAnalysis));
    } else {
      localStorage.removeItem(STORAGE_KEYS.analysis);
    }
  }, [latestAnalysis]);

  // Live Benin clock & server health
  useEffect(() => {
    const timer = window.setInterval(() => {
      setBeninClock(getCurrentBeninClock());
    }, 1000);

    fetchServerHealth()
      .then((status) => setServerHealth(status))
      .catch(() => setServerHealth(null));

    return () => window.clearInterval(timer);
  }, []);

  // Auto-hide feedback banner
  useEffect(() => {
    if (!feedbackBanner) return;
    const t = window.setTimeout(() => setFeedbackBanner(null), 5000);
    return () => window.clearTimeout(t);
  }, [feedbackBanner]);

  const appendHistory = (
    type: HistoryEventType,
    title: string,
    details: string,
    opportunityId?: string
  ) => {
    const entry: HistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      type,
      title,
      details,
      opportunityId,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 80));
  };

  const handleSelectOpportunity = (opp: Opportunity) => {
    setSelectedOpportunityId(opp.id);
    appendHistory(
      'CONSULTATION',
      opp.title,
      `Fiche consultée (${opp.category}).`,
      opp.id
    );
  };

  const handleInspectFromDashboard = (opp: Opportunity) => {
    handleSelectOpportunity(opp);
    setActiveSection('radar');
  };

  const handleToggleFavorite = (opp: Opportunity) => {
    const exists = favorites.includes(opp.id);
    const next = exists
      ? favorites.filter((id) => id !== opp.id)
      : [opp.id, ...favorites];
    setFavorites(next);
    appendHistory(
      'FAVORI',
      opp.title,
      exists ? 'Retirée des favoris.' : 'Ajoutée aux favoris pour suivi.',
      opp.id
    );
    setFeedbackBanner(
      exists
        ? `« ${opp.title} » retirée de vos favoris.`
        : `« ${opp.title} » ajoutée à vos favoris.`
    );
  };

  const handleToggleCompareId = (id: string) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const handleAnalyzeSingleOpportunity = (opp: Opportunity) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(opp.id)) return prev;
      return [opp.id, ...prev].slice(0, 4);
    });
    setActiveSection('analysis');
  };

  const handleRunAIAnalysis = async (focusQuestion: string) => {
    const targetOpps = opportunities.filter((o) => selectedCompareIds.includes(o.id));
    if (targetOpps.length === 0) return;

    setIsAnalyzing(true);
    setAnalysisError(null);
    setLatestAnalysis(null);

    try {
      const reserveFcfa = Math.round(
        (capitalProfile.totalAvailableFcfa * capitalProfile.safetyReservePercent) / 100
      );
      const deployableFcfa = Math.max(0, capitalProfile.totalAvailableFcfa - reserveFcfa);
      const maxPerOppFcfa = Math.round(
        (deployableFcfa * capitalProfile.maxAllocationPerOpportunityPercent) / 100
      );

      const result = await requestAIComparativeAnalysis({
        opportunities: targetOpps,
        userCapitalFcfa: deployableFcfa,
        safetyReserveFcfa: reserveFcfa,
        monthlyBudgetFcfa: capitalProfile.monthlyBudgetFcfa,
        maxPerOpportunityFcfa: maxPerOppFcfa,
        focusQuestion,
      });

      setLatestAnalysis(result);
      appendHistory(
        'ANALYSE_IA',
        `Comparatif de ${targetOpps.length} opportunité(s)`,
        `Analyse IA générée sur la base d’un capital mobilisable de ${deployableFcfa.toLocaleString('fr-FR')} FCFA.`
      );
      setFeedbackBanner('Analyse comparative IA terminée.');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Erreur lors de la communication avec le serveur d’analyse IA.';
      setLatestAnalysis(null);
      setAnalysisError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePreparePlan = async (opp: Opportunity) => {
    setTargetPlanOpportunityId(opp.id);
    setIsGeneratingPlanForId(opp.id);
    setPlanError(null);
    setActiveSection('plans');

    try {
      const reserveFcfa = Math.round(
        (capitalProfile.totalAvailableFcfa * capitalProfile.safetyReservePercent) / 100
      );
      const deployableFcfa = Math.max(0, capitalProfile.totalAvailableFcfa - reserveFcfa);
      const maxPerOppFcfa = Math.round(
        (deployableFcfa * capitalProfile.maxAllocationPerOpportunityPercent) / 100
      );

      const generated = await requestAIActionPlan({
        opportunity: opp,
        userCapitalFcfa: deployableFcfa,
        safetyReserveFcfa: reserveFcfa,
        monthlyBudgetFcfa: capitalProfile.monthlyBudgetFcfa,
        maxPerOpportunityFcfa: maxPerOppFcfa,
      });

      setPlans((prev) => [generated, ...prev]);
      setActivePlanId(generated.id);
      appendHistory(
        'PLAN_GENERE',
        opp.title,
        `Plan d’action IA préparé (budget estimé : ${generated.totalEstimatedBudgetFcfa.toLocaleString('fr-FR')} FCFA).`,
        opp.id
      );
      setFeedbackBanner(`Plan d’action personnalisé prêt pour « ${opp.title} ».`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossible de générer le plan d’action IA pour le moment.';
      setPlanError(msg);
    } finally {
      setIsGeneratingPlanForId(null);
    }
  };

  const handleToggleStepCompleted = (planId: string, stepId: string) => {
    setPlans((prev) =>
      prev.map((plan) => {
        if (plan.id !== planId) return plan;
        return {
          ...plan,
          steps: plan.steps.map((s) =>
            s.id === stepId ? { ...s, completed: !s.completed } : s
          ),
        };
      })
    );
  };

  const handleConfirmValidation = (opp: Opportunity, userNote: string) => {
    if (!validatedIds.includes(opp.id)) {
      setValidatedIds((prev) => [opp.id, ...prev]);
    }

    setPlans((prev) =>
      prev.map((plan) =>
        plan.opportunityId === opp.id
          ? { ...plan, validated: true, validatedAt: new Date().toISOString() }
          : plan
      )
    );

    appendHistory(
      'VALIDATION_PLAN',
      opp.title,
      userNote.trim()
        ? `Plan validé manuellement. Note : ${userNote.trim()}`
        : 'Plan validé manuellement par l’utilisateur (contrôle humain confirmé).',
      opp.id
    );

    setValidationTarget(null);
    setFeedbackBanner(
      `Décision enregistrée pour « ${opp.title} ». Aucune opération financière automatique déclenchée.`
    );
  };

  const handleUpdateCapitalProfile = (next: CapitalProfile) => {
    setCapitalProfile(next);
    appendHistory(
      'CAPITAL_MAJ',
      'Mise à jour du profil financier',
      `Capital déclaré : ${next.totalAvailableFcfa.toLocaleString('fr-FR')} FCFA · Réserve protégée : ${next.safetyReservePercent} %.`
    );
  };

  const handleToggleScheduleSlot = (hour24: number) => {
    setScheduleSlots((prev) =>
      prev.map((slot) =>
        slot.hour24 === hour24 ? { ...slot, enabled: !slot.enabled } : slot
      )
    );
  };

  const headerInfo = SECTION_TITLES[activeSection];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        favoritesCount={favorites.length}
        validatedCount={validatedIds.length}
        plansCount={plans.length}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Viewport */}
      <div className="lg:pl-64 flex min-h-screen flex-col">
        {/* Top Bar Contract: Breadcrumb/title left · single primary action right */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 min-w-0">
              <MobileMenuTrigger onClick={() => setMobileMenuOpen(true)} />
              <div className="min-w-0">
                <h1 className="truncate font-display text-base font-bold text-slate-900 sm:text-lg">
                  {headerInfo.title}
                </h1>
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  {headerInfo.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <span className="hidden xl:inline text-xs text-slate-500 whitespace-nowrap">
                Données démo fictives · Bénin UTC+1
              </span>
              <button
                type="button"
                onClick={() => setActiveSection('analysis')}
                className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-violet-700 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Analyser avec l’IA</span>
              </button>
            </div>
          </div>
        </header>

        {/* Feedback notification */}
        {feedbackBanner && (
          <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
            <div className="rounded-lg border border-violet-200 bg-violet-50 px-4 py-2.5 text-xs font-medium text-violet-900 flex items-center justify-between gap-4">
              <span>{feedbackBanner}</span>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                className="text-violet-700 hover:text-violet-950 font-semibold shrink-0"
              >
                Fermer
              </button>
            </div>
          </div>
        )}

        {/* Active Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <ViewErrorBoundary onResetToAnalysis={() => setActiveSection('analysis')}>
            {activeSection === 'dashboard' && (
              <DashboardView
                opportunities={opportunities}
                favorites={favorites}
                validatedIds={validatedIds}
                capitalProfile={capitalProfile}
                scheduleSlots={scheduleSlots}
                beninClock={beninClock}
                aiConfigured={serverHealth ? serverHealth.aiConfigured : null}
                onNavigate={setActiveSection}
                onInspectOpportunity={handleInspectFromDashboard}
              />
            )}

            {activeSection === 'radar' && (
              <RadarView
                opportunities={opportunities}
                selectedOpportunityId={selectedOpportunityId}
                onSelectOpportunity={handleSelectOpportunity}
                favorites={favorites}
                validatedIds={validatedIds}
                onToggleFavorite={handleToggleFavorite}
                onAnalyzeOpportunity={handleAnalyzeSingleOpportunity}
                onPreparePlan={handlePreparePlan}
                onRequestValidate={setValidationTarget}
                isGeneratingPlanForId={isGeneratingPlanForId}
              />
            )}

            {activeSection === 'analysis' && (
              <AnalysisView
                opportunities={opportunities}
                selectedCompareIds={selectedCompareIds}
                onToggleCompareId={handleToggleCompareId}
                capitalProfile={capitalProfile}
                latestAnalysis={latestAnalysis}
                analysisError={analysisError}
                isAnalyzing={isAnalyzing}
                isGeneratingPlanForId={isGeneratingPlanForId}
                onRunAIAnalysis={handleAnalyzeSingleOrBatch}
                onPreparePlan={handlePreparePlan}
              />
            )}

            {activeSection === 'plans' && (
              <ActionPlansView
                opportunities={opportunities}
                plans={plans}
                activePlanId={activePlanId}
                targetOpportunityId={targetPlanOpportunityId}
                capitalProfile={capitalProfile}
                onSelectPlanId={setActivePlanId}
                onGeneratePlanForOpportunity={handlePreparePlan}
                isGeneratingPlanForId={isGeneratingPlanForId}
                planError={planError}
                onToggleStepCompleted={handleToggleStepCompleted}
                onRequestValidatePlan={setValidationTarget}
                onBackToAnalysis={() => setActiveSection('analysis')}
              />
            )}

            {activeSection === 'capital' && (
              <CapitalView
                capitalProfile={capitalProfile}
                opportunities={opportunities}
                onUpdateCapitalProfile={handleUpdateCapitalProfile}
              />
            )}

            {activeSection === 'history' && (
              <HistorySettingsView
                history={history}
                onClearHistory={() => {
                  setHistory([]);
                  setFeedbackBanner('Historique effacé.');
                }}
                scheduleSlots={scheduleSlots}
                onToggleScheduleSlot={handleToggleScheduleSlot}
                piConfig={INITIAL_PI_CONFIG}
                serverHealth={serverHealth}
              />
            )}
          </ViewErrorBoundary>
        </main>

        {/* Quiet clean footer */}
        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>
              IA DU RADAR DES OPPORTUNITÉS — Assistant d’aide à la décision (Bénin & Afrique francophone)
            </span>
            <span>
              Aucun conseil financier garanti · Validation humaine obligatoire · Testnet Pi préparé
            </span>
          </div>
        </footer>
      </div>

      {/* Human-in-the-loop Validation Modal */}
      <ValidationModal
        opportunity={validationTarget}
        hasActionPlan={
          validationTarget
            ? plans.some((p) => p.opportunityId === validationTarget.id)
            : false
        }
        onConfirm={handleConfirmValidation}
        onCancel={() => setValidationTarget(null)}
      />
    </div>
  );

  function handleAnalyzeSingleOrBatch(focusQuestion: string) {
    return handleRunAIAnalysis(focusQuestion);
  }
}
