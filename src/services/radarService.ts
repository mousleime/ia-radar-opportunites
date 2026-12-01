import {
  AIComparativeAnalysis,
  ActionPlan,
  ConnectorConfig,
  Opportunity,
  ScheduleSlot,
} from '../types';

export interface ServerHealthStatus {
  ok: boolean;
  aiConfigured: boolean;
  model: string;
  beninTime: string;
  timezone: string;
  piNetworkMode: string;
}

export interface FutureSearchProvider {
  id: string;
  label: string;
  search: (query: string, region: string) => Promise<Opportunity[]>;
}

export const DEFAULT_SCHEDULE_SLOTS: ScheduleSlot[] = [
  { hourLabel: '06 h 00', hour24: 6, enabled: true, purpose: 'Veille matinale : appels d’offres, freelance & e-commerce' },
  { hourLabel: '10 h 00', hour24: 10, enabled: true, purpose: 'Session Bénin / UEMOA : commerce local & passerelles Mobile Money' },
  { hourLabel: '14 h 00', hour24: 14, enabled: true, purpose: 'Revue numérique : IA, produits digitaux & affiliation' },
  { hourLabel: '18 h 00', hour24: 18, enabled: true, purpose: 'Marchés internationaux : vérification des risques & crypto Testnet' },
  { hourLabel: '21 h 00', hour24: 21, enabled: false, purpose: 'Synthèse du soir et préparation du classement du lendemain' },
];

export const FUTURE_CONNECTORS: ConnectorConfig[] = [
  {
    id: 'conn-gemini',
    name: 'Moteur d’analyse IA (Gemini)',
    description: 'Comparaison multi-critères et génération de plans d’action via proxy serveur sécurisé.',
    status: 'Configuré côté serveur',
    endpointHint: 'POST /api/ai/analyze · POST /api/ai/action-plan',
  },
  {
    id: 'conn-web-search',
    name: 'API de recherche web & veille temps réel',
    description: 'Connecteur prévu pour interroger des sources web vérifiables à 06h, 10h, 14h, 18h et 21h.',
    status: 'À connecter',
    endpointHint: 'Interface FutureSearchProvider prête (aucun scraping actif actuellement)',
  },
  {
    id: 'conn-local-benin',
    name: 'Flux opportunités locales (Bénin / UEMOA)',
    description: 'Agrégation future de portails publics, marchés agricoles et appels à projets locaux.',
    status: 'À connecter',
    endpointHint: 'Connecteur RSS / API publique à relier ultérieurement',
  },
  {
    id: 'conn-pi-testnet',
    name: 'Pi Network SDK & Pi Sign-In (Testnet)',
    description: 'Authentification future via Pi Browser en mode sandbox Testnet sans phrase secrète.',
    status: 'Préparé (Testnet)',
    endpointHint: 'src/services/piNetworkStub.ts (non connecté)',
  },
];

export function formatFcfa(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} FCFA`;
}

export function formatBeninDateTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Africa/Porto-Novo',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function getCurrentBeninClock(): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Africa/Porto-Novo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date());
  } catch {
    return '--:--:--';
  }
}

export async function fetchServerHealth(): Promise<ServerHealthStatus> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error('Impossible de joindre le serveur de diagnostic.');
  }
  return res.json();
}

export function isValidComparativeAnalysis(data: unknown): data is AIComparativeAnalysis {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<AIComparativeAnalysis>;
  if (candidate.isLiveAI !== true) return false;
  if (typeof candidate.executiveSummary !== 'string' || candidate.executiveSummary.trim().length < 15) {
    return false;
  }
  if (typeof candidate.bestFitForCapital !== 'string' || candidate.bestFitForCapital.trim().length < 15) {
    return false;
  }
  if (!Array.isArray(candidate.comparisons) || candidate.comparisons.length === 0) {
    return false;
  }
  return candidate.comparisons.every(
    (item) =>
      item &&
      typeof item.opportunityTitle === 'string' &&
      item.opportunityTitle.trim().length > 0 &&
      typeof item.verdict === 'string' &&
      item.verdict.trim().length > 0 &&
      Array.isArray(item.advantages) &&
      item.advantages.length > 0 &&
      Array.isArray(item.disadvantages) &&
      item.disadvantages.length > 0 &&
      Array.isArray(item.risks) &&
      item.risks.length > 0 &&
      Array.isArray(item.successConditions) &&
      item.successConditions.length > 0
  );
}

export async function requestAIComparativeAnalysis(params: {
  opportunities: Opportunity[];
  userCapitalFcfa: number;
  safetyReserveFcfa?: number;
  monthlyBudgetFcfa?: number;
  maxPerOpportunityFcfa?: number;
  focusQuestion?: string;
}): Promise<AIComparativeAnalysis> {
  const res = await fetch('/api/ai/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Erreur serveur (${res.status}) lors de l'analyse IA.`);
  }
  if (!isValidComparativeAnalysis(payload)) {
    throw new Error(
      "La réponse reçue du backend IA est vide ou incomplète. Aucun rapport comparatif valide n'a pu être affiché."
    );
  }
  return payload;
}

export function isValidActionPlan(data: unknown): data is ActionPlan {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<ActionPlan>;
  if (typeof candidate.opportunityId !== 'string' || !candidate.opportunityId.trim()) return false;
  if (typeof candidate.opportunityTitle !== 'string' || !candidate.opportunityTitle.trim()) return false;
  if (typeof candidate.summary !== 'string' || candidate.summary.trim().length < 15) return false;
  if (typeof candidate.objective !== 'string' || candidate.objective.trim().length < 10) return false;
  if (!Array.isArray(candidate.steps) || candidate.steps.length === 0) return false;
  if (!Array.isArray(candidate.budgetBreakdown) || candidate.budgetBreakdown.length === 0) return false;
  if (!Array.isArray(candidate.tools) || candidate.tools.length === 0) return false;
  if (!Array.isArray(candidate.calendar) || candidate.calendar.length === 0) return false;
  if (!Array.isArray(candidate.risksAndMitigations) || candidate.risksAndMitigations.length === 0) return false;
  if (!Array.isArray(candidate.successConditions) || candidate.successConditions.length === 0) return false;
  if (!Array.isArray(candidate.trackingIndicators) || candidate.trackingIndicators.length === 0) return false;
  return true;
}

export function normalizeStoredActionPlan(raw: unknown): ActionPlan | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<ActionPlan>;
  if (!p.id || !p.opportunityId || !p.opportunityTitle || !p.summary) return null;
  return {
    id: String(p.id),
    opportunityId: String(p.opportunityId),
    opportunityTitle: String(p.opportunityTitle),
    createdAt: String(p.createdAt || new Date().toISOString()),
    isLiveAI: Boolean(p.isLiveAI),
    isDemoExample: Boolean(p.isDemoExample),
    modelName: p.modelName ? String(p.modelName) : undefined,
    validated: Boolean(p.validated),
    validatedAt: p.validatedAt ? String(p.validatedAt) : undefined,
    summary: String(p.summary),
    objective:
      typeof p.objective === 'string' && p.objective.trim()
        ? p.objective
        : 'Structurer le démarrage opérationnel avec une exposition financière maîtrisée.',
    capitalAdaptationNote:
      typeof p.capitalAdaptationNote === 'string' && p.capitalAdaptationNote.trim()
        ? p.capitalAdaptationNote
        : 'Plan calibré selon le profil financier configuré.',
    totalEstimatedBudgetFcfa: Number(p.totalEstimatedBudgetFcfa || 0),
    steps: Array.isArray(p.steps) ? p.steps : [],
    budgetBreakdown: Array.isArray(p.budgetBreakdown) ? p.budgetBreakdown : [],
    tools: Array.isArray(p.tools) ? p.tools : [],
    recurringExpenses: Array.isArray(p.recurringExpenses) ? p.recurringExpenses : [],
    risksAndMitigations: Array.isArray(p.risksAndMitigations) ? p.risksAndMitigations : [],
    calendar: Array.isArray(p.calendar) ? p.calendar : [],
    successConditions: Array.isArray(p.successConditions) ? p.successConditions : [],
    trackingIndicators: Array.isArray(p.trackingIndicators) ? p.trackingIndicators : [],
    securityChecklist: Array.isArray(p.securityChecklist) ? p.securityChecklist : [],
  };
}

export async function requestAIActionPlan(params: {
  opportunity: Opportunity;
  userCapitalFcfa: number;
  safetyReserveFcfa?: number;
  monthlyBudgetFcfa: number;
  maxPerOpportunityFcfa?: number;
}): Promise<ActionPlan> {
  const res = await fetch('/api/ai/action-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Erreur serveur (${res.status}) lors de la préparation du plan.`);
  }
  if (!isValidActionPlan(payload)) {
    throw new Error(
      "La réponse reçue du serveur Gemini pour ce plan d'action est vide ou incomplète."
    );
  }
  return payload;
}
