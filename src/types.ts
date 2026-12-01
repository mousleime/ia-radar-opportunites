export const OPPORTUNITY_CATEGORIES = [
  'E-commerce et commerce en ligne',
  'Trading : Forex, or, cryptomonnaies et indices synthétiques',
  'Freelance et emplois à distance',
  "Marketing d'affiliation",
  'Vente de produits numériques et ebooks',
  'Cryptomonnaies, blockchain, airdrops et récompenses',
  'Opportunités commerciales locales au Bénin et en Afrique',
  'Intelligence artificielle et automatisation',
] as const;

export type OpportunityCategory = (typeof OPPORTUNITY_CATEGORIES)[number];

export type RiskLevel = 'Faible' | 'Modéré' | 'Élevé' | 'Très élevé';
export type ProfitabilityLevel = 'Faible' | 'Moyen' | 'Élevé' | 'Variable';
export type DifficultyLevel = 'Débutant' | 'Intermédiaire' | 'Avancé';
export type OpportunityStatus = 'Fort potentiel' | 'À examiner' | 'Validée';

export interface AICriteriaScores {
  rentabilite: number; // /10
  capitalRequis: number; // /10 (10 = très peu de capital requis)
  risquePerte: number; // /10 (10 = risque faible, 1 = risque extrême)
  fiabiliteSource: number; // /10
  demandeMarche: number; // /10
  concurrence: number; // /10 (10 = concurrence modérée / niche ouverte)
  tempsNecessaire: number; // /10 (10 = rapide à lancer)
  accessibiliteAfrique: number; // /10
}

export interface Opportunity {
  id: string;
  title: string;
  description: string;
  category: OpportunityCategory;
  isDemo: boolean;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  verifiedAt: string;
  capitalRequiredFcfa: number;
  capitalLabel: string;
  potentialFees: string;
  riskLevel: RiskLevel;
  profitabilityLevel: ProfitabilityLevel;
  difficulty: DifficultyLevel;
  timeToFirstRevenue: string;
  pros: string[];
  cons: string[];
  beninAccessConditions: string;
  potentialScore: number;
  scoreExplanation: string;
  status: OpportunityStatus;
  aiCriteriaScores: AICriteriaScores;
}

export interface AIAnalysisComparisonItem {
  opportunityId: string;
  opportunityTitle: string;
  isDemoData: boolean;
  verdict: string;
  advantages: string[];
  disadvantages: string[];
  risks: string[];
  successConditions: string[];
  beninFeasibility: string;
  recommendedCapitalAllocation: string;
}

export interface AIComparativeAnalysis {
  id: string;
  createdAt: string;
  isLiveAI: boolean;
  modelName: string;
  executiveSummary: string;
  bestFitForCapital: string;
  dataOriginNote: string;
  methodologyNote: string;
  comparisons: AIAnalysisComparisonItem[];
}

export interface ActionPlanStep {
  id: string;
  order: number;
  title: string;
  duration: string;
  description: string;
  deliverable: string;
  completed: boolean;
}

export interface ActionPlanBudgetItem {
  label: string;
  amountFcfa: number;
  category: 'Outils' | 'Publicité / Acquisition' | 'Stock / Capital' | 'Frais Mobile Money / Réseau' | 'Réserve';
  optional: boolean;
}

export interface ActionPlan {
  id: string;
  opportunityId: string;
  opportunityTitle: string;
  createdAt: string;
  isLiveAI: boolean;
  isDemoExample?: boolean;
  modelName?: string;
  validated: boolean;
  validatedAt?: string;
  summary: string;
  objective: string;
  capitalAdaptationNote: string;
  totalEstimatedBudgetFcfa: number;
  steps: ActionPlanStep[];
  budgetBreakdown: ActionPlanBudgetItem[];
  tools: string[];
  recurringExpenses: string[];
  risksAndMitigations: Array<{ risk: string; mitigation: string }>;
  calendar: Array<{ week: string; focus: string }>;
  successConditions: string[];
  trackingIndicators: string[];
  securityChecklist: string[];
}

export interface ExpenseEntry {
  id: string;
  label: string;
  amountFcfa: number;
  frequency: 'Mensuel' | 'Ponctuel';
  category: string;
}

export interface CapitalProfile {
  totalAvailableFcfa: number;
  safetyReservePercent: number; // Minimum protégé (jamais tout risquer)
  monthlyBudgetFcfa: number;
  maxAllocationPerOpportunityPercent: number;
  expenses: ExpenseEntry[];
}

export type HistoryEventType =
  | 'CONSULTATION'
  | 'ANALYSE_IA'
  | 'PLAN_GENERE'
  | 'FAVORI'
  | 'VALIDATION_PLAN'
  | 'CAPITAL_MAJ';

export interface HistoryEntry {
  id: string;
  timestamp: string;
  type: HistoryEventType;
  title: string;
  details: string;
  opportunityId?: string;
}

export interface ScheduleSlot {
  hourLabel: string; // e.g. '06 h 00'
  hour24: number;
  enabled: boolean;
  purpose: string;
}

export interface ConnectorConfig {
  id: string;
  name: string;
  description: string;
  status: 'À connecter' | 'Configuré côté serveur' | 'Préparé (Testnet)';
  endpointHint: string;
}

export interface PiNetworkConfig {
  environment: 'Testnet (Sandbox)';
  sdkVersion: string;
  signInPrepared: boolean;
  walletAddressPreview: string;
  connected: boolean;
  lastStatusNote: string;
}

export type AppSection =
  | 'dashboard'
  | 'radar'
  | 'analysis'
  | 'plans'
  | 'capital'
  | 'history';
