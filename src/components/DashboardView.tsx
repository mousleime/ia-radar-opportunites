import React from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  Eye,
  Info,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  AppSection,
  CapitalProfile,
  OPPORTUNITY_CATEGORIES,
  Opportunity,
  ScheduleSlot,
} from '../types';
import { DEMO_LAST_UPDATED_LABEL } from '../data/demoOpportunities';
import { formatFcfa } from '../services/radarService';

interface DashboardViewProps {
  opportunities: Opportunity[];
  favorites: string[];
  validatedIds: string[];
  capitalProfile: CapitalProfile;
  scheduleSlots: ScheduleSlot[];
  beninClock: string;
  aiConfigured: boolean | null;
  onNavigate: (section: AppSection) => void;
  onInspectOpportunity: (opportunity: Opportunity) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  opportunities,
  favorites,
  validatedIds,
  capitalProfile,
  scheduleSlots,
  beninClock,
  aiConfigured,
  onNavigate,
  onInspectOpportunity,
}) => {
  const totalCount = opportunities.length;
  const highPotentialCount = opportunities.filter(
    (o) => o.status === 'Fort potentiel' || o.potentialScore >= 80
  ).length;
  const toReviewCount = opportunities.filter(
    (o) => !validatedIds.includes(o.id) && o.status === 'À examiner'
  ).length;
  const validatedCount = validatedIds.length;

  const categoryDistribution = OPPORTUNITY_CATEGORIES.map((category) => {
    const items = opportunities.filter((o) => o.category === category);
    const avgScore =
      items.length > 0
        ? Math.round(items.reduce((acc, cur) => acc + cur.potentialScore, 0) / items.length)
        : 0;
    return {
      category,
      count: items.length,
      avgScore,
      percent: totalCount > 0 ? Math.round((items.length / totalCount) * 100) : 0,
    };
  });

  const reserveFcfa = Math.round(
    (capitalProfile.totalAvailableFcfa * capitalProfile.safetyReservePercent) / 100
  );
  const deployableFcfa = Math.max(0, capitalProfile.totalAvailableFcfa - reserveFcfa);
  const maxPerTestFcfa = Math.round(
    (deployableFcfa * capitalProfile.maxAllocationPerOpportunityPercent) / 100
  );

  const topOpportunities = [...opportunities]
    .sort((a, b) => b.potentialScore - a.potentialScore)
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Transparent demo & time banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <Info className="h-3.5 w-3.5 text-violet-600 shrink-0" />
            <span className="font-medium text-slate-800">Jeu de données de démonstration fictif</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Dernière mise à jour : {DEMO_LAST_UPDATED_LABEL}</span>
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 text-balance">
            Vue d’ensemble du radar d’opportunités (Bénin & Afrique francophone)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
            <span className="text-slate-500">Heure Bénin (UTC+1) : </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">{beninClock}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('radar')}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 whitespace-nowrap"
          >
            <Compass className="h-4 w-4" />
            <span>Explorer le radar</span>
          </button>
        </div>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Opportunités détectées</span>
            <Compass className="h-4 w-4 text-slate-400" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {totalCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            8 catégories surveillées (données démo)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>À fort potentiel</span>
            <TrendingUp className="h-4 w-4 text-violet-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-violet-700 tabular-nums">
            {highPotentialCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Score indicatif ≥ 80 / 100
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>À examiner</span>
            <Eye className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {toReviewCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Nécessitent vérification ou vigilance accrue
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Opportunités validées</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-emerald-700 tabular-nums">
            {validatedCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {favorites.length} mise(s) en favoris
          </p>
        </div>
      </div>

      {/* Main 2-column grid: Category distribution + Benin autonomy & capital summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Category distribution */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Répartition par catégorie
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Couverture des 8 axes d’opportunités suivis par le radar
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="text-xs font-semibold text-violet-700 hover:text-violet-800 whitespace-nowrap"
            >
              Comparer avec l’IA →
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {categoryDistribution.map((item) => (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between gap-4 text-xs">
                  <span className="font-medium text-slate-800 truncate">{item.category}</span>
                  <span className="font-mono text-slate-600 tabular-nums shrink-0">
                    {item.count} fiche{item.count > 1 ? 's' : ''} · Score moy. {item.avgScore}/100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-violet-600 transition-all duration-300"
                    style={{ width: `${Math.max(item.percent * 2.5, item.count > 0 ? 12 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Right column: Capital snapshot + Scheduled radar slots */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-[#0B1120] p-6 text-white">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold">Plafond de capital sécurisé</h3>
              <button
                type="button"
                onClick={() => onNavigate('capital')}
                className="text-xs font-medium text-violet-300 hover:text-white whitespace-nowrap"
              >
                Ajuster
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Votre réserve de sécurité reste protégée à tout moment.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-800 pt-4">
              <div>
                <p className="text-[11px] text-slate-400">Capital mobilisable</p>
                <p className="mt-1 font-mono text-lg font-semibold text-white tabular-nums">
                  {formatFcfa(deployableFcfa)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-400">Plafond par test ({capitalProfile.maxAllocationPerOpportunityPercent} %)</p>
                <p className="mt-1 font-mono text-lg font-semibold text-violet-300 tabular-nums">
                  {formatFcfa(maxPerTestFcfa)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-slate-400 tabular-nums">
              Réserve intouchable ({capitalProfile.safetyReservePercent} %) : {formatFcfa(reserveFcfa)}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-violet-600" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Créneaux de veille prévus
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-semibold text-violet-700 hover:text-violet-800 whitespace-nowrap"
              >
                Configurer
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Horaires cibles au Bénin (UTC+1). L’automatisation s’activera après connexion d’un backend planifié et de sources web.
            </p>

            <div className="mt-4 divide-y divide-slate-100">
              {scheduleSlots.map((slot) => (
                <div key={slot.hourLabel} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      {slot.hourLabel}
                    </span>
                    <span className="truncate text-slate-600">{slot.purpose}</span>
                  </div>
                  <span
                    className={`ml-3 shrink-0 font-medium ${
                      slot.enabled ? 'text-violet-700' : 'text-slate-400'
                    }`}
                  >
                    {slot.enabled ? 'Prévu' : 'En pause'}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                <span>Moteur d’analyse Gemini serveur :</span>
              </span>
              <span className="font-medium text-slate-800">
                {aiConfigured === null
                  ? 'Vérification...'
                  : aiConfigured
                    ? 'Prêt à analyser'
                    : 'Clé serveur requise'}
              </span>
            </div>
          </section>
        </div>
      </div>

      {/* Priority demo opportunities table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Opportunités prioritaires du jeu de démonstration
            </h3>
            <p className="text-xs text-slate-500">
              Sélection indicative classée selon l’accessibilité depuis le Bénin et la maîtrise du risque
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('radar')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:text-violet-800 whitespace-nowrap"
          >
            <span>Voir les {totalCount} opportunités</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-6 py-3">Opportunité</th>
                <th className="px-4 py-3">Catégorie</th>
                <th className="px-4 py-3 text-right">Capital requis</th>
                <th className="px-4 py-3">Risque</th>
                <th className="px-4 py-3 text-right">Score démo</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topOpportunities.map((opp) => (
                <tr key={opp.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-900">{opp.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Délai estimé : {opp.timeToFirstRevenue} · Donnée fictive
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600 max-w-[220px] truncate">
                    {opp.category}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums whitespace-nowrap">
                    {formatFcfa(opp.capitalRequiredFcfa)}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium text-slate-700 whitespace-nowrap">
                    {opp.riskLevel}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-violet-700 tabular-nums whitespace-nowrap">
                    {opp.potentialScore}/100
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onInspectOpportunity(opp)}
                      className="text-xs font-semibold text-violet-700 hover:text-violet-900 whitespace-nowrap"
                    >
                      Examiner →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
