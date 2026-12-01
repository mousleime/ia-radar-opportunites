import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Filter,
  Search,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import {
  DifficultyLevel,
  OPPORTUNITY_CATEGORIES,
  Opportunity,
  ProfitabilityLevel,
  RiskLevel,
} from '../types';
import { formatFcfa } from '../services/radarService';

interface RadarViewProps {
  opportunities: Opportunity[];
  selectedOpportunityId: string;
  onSelectOpportunity: (opp: Opportunity) => void;
  favorites: string[];
  validatedIds: string[];
  onToggleFavorite: (opp: Opportunity) => void;
  onAnalyzeOpportunity: (opp: Opportunity) => void;
  onPreparePlan: (opp: Opportunity) => void;
  onRequestValidate: (opp: Opportunity) => void;
  isGeneratingPlanForId: string | null;
}

export const RadarView: React.FC<RadarViewProps> = ({
  opportunities,
  selectedOpportunityId,
  onSelectOpportunity,
  favorites,
  validatedIds,
  onToggleFavorite,
  onAnalyzeOpportunity,
  onPreparePlan,
  onRequestValidate,
  isGeneratingPlanForId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Toutes');
  const [capitalFilter, setCapitalFilter] = useState<string>('Tous');
  const [riskFilter, setRiskFilter] = useState<string>('Tous');
  const [profitabilityFilter, setProfitabilityFilter] = useState<string>('Tous');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('Toutes');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opp) => {
      if (onlyFavorites && !favorites.includes(opp.id)) return false;
      if (categoryFilter !== 'Toutes' && opp.category !== categoryFilter) return false;
      if (riskFilter !== 'Tous' && opp.riskLevel !== (riskFilter as RiskLevel)) return false;
      if (
        profitabilityFilter !== 'Tous' &&
        opp.profitabilityLevel !== (profitabilityFilter as ProfitabilityLevel)
      ) {
        return false;
      }
      if (difficultyFilter !== 'Toutes' && opp.difficulty !== (difficultyFilter as DifficultyLevel)) {
        return false;
      }

      if (capitalFilter === '0' && opp.capitalRequiredFcfa !== 0) return false;
      if (capitalFilter === '25000' && opp.capitalRequiredFcfa > 25000) return false;
      if (capitalFilter === '100000' && opp.capitalRequiredFcfa > 100000) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matches =
          opp.title.toLowerCase().includes(q) ||
          opp.description.toLowerCase().includes(q) ||
          opp.category.toLowerCase().includes(q) ||
          opp.beninAccessConditions.toLowerCase().includes(q) ||
          opp.sourceName.toLowerCase().includes(q);
        if (!matches) return false;
      }

      return true;
    });
  }, [
    opportunities,
    onlyFavorites,
    favorites,
    categoryFilter,
    capitalFilter,
    riskFilter,
    profitabilityFilter,
    difficultyFilter,
    searchQuery,
  ]);

  const activeOpp =
    filteredOpportunities.find((o) => o.id === selectedOpportunityId) ||
    filteredOpportunities[0] ||
    null;

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('Toutes');
    setCapitalFilter('Tous');
    setRiskFilter('Tous');
    setProfitabilityFilter('Tous');
    setDifficultyFilter('Toutes');
    setOnlyFavorites(false);
  };

  const getRiskStyle = (risk: RiskLevel) => {
    switch (risk) {
      case 'Faible':
        return 'text-emerald-700';
      case 'Modéré':
        return 'text-amber-700';
      case 'Élevé':
        return 'text-orange-700';
      case 'Très élevé':
        return 'text-rose-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters Toolbar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par mot-clé, source, Mobile Money, Bénin..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                onlyFavorites
                  ? 'border-violet-600 bg-violet-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Favoris ({favorites.length})</span>
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
            >
              Réinitialiser
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-category" className="block text-[11px] font-medium text-slate-500 mb-1">
              Catégorie
            </label>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
            >
              <option value="Toutes">Toutes les catégories (8)</option>
              {OPPORTUNITY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-capital" className="block text-[11px] font-medium text-slate-500 mb-1">
              Capital nécessaire
            </label>
            <select
              id="filter-capital"
              value={capitalFilter}
              onChange={(e) => setCapitalFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
            >
              <option value="Tous">Tous budgets</option>
              <option value="0">0 FCFA (Testnet / Sans capital)</option>
              <option value="25000">≤ 25 000 FCFA</option>
              <option value="100000">≤ 100 000 FCFA</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-risk" className="block text-[11px] font-medium text-slate-500 mb-1">
              Niveau de risque
            </label>
            <select
              id="filter-risk"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
            >
              <option value="Tous">Tous risques</option>
              <option value="Faible">Faible</option>
              <option value="Modéré">Modéré</option>
              <option value="Élevé">Élevé</option>
              <option value="Très élevé">Très élevé</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-profit" className="block text-[11px] font-medium text-slate-500 mb-1">
              Rentabilité potentielle
            </label>
            <select
              id="filter-profit"
              value={profitabilityFilter}
              onChange={(e) => setProfitabilityFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
            >
              <option value="Tous">Toutes rentabilités</option>
              <option value="Élevé">Élevé</option>
              <option value="Moyen">Moyen</option>
              <option value="Variable">Variable</option>
              <option value="Faible">Faible</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-difficulty" className="block text-[11px] font-medium text-slate-500 mb-1">
              Difficulté
            </label>
            <select
              id="filter-difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
            >
              <option value="Toutes">Toutes difficultés</option>
              <option value="Débutant">Débutant</option>
              <option value="Intermédiaire">Intermédiaire</option>
              <option value="Avancé">Avancé</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span className="tabular-nums">
              {filteredOpportunities.length} opportunité{filteredOpportunities.length > 1 ? 's' : ''} affichée{filteredOpportunities.length > 1 ? 's' : ''} sur {opportunities.length}
            </span>
          </span>
          <span>Données de démonstration clairement identifiées · Aucune promesse de gain</span>
        </div>
      </section>

      {/* Empty state */}
      {filteredOpportunities.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 font-display text-base font-bold text-slate-900">
            Aucune opportunité ne correspond à ces filtres
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Élargissez vos critères de capital, de risque ou réinitialisez la recherche.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700"
          >
            Afficher toutes les opportunités
          </button>
        </div>
      ) : (
        /* Master-Detail Radar Workspace */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left column: Opportunity list */}
          <div className="lg:col-span-5 space-y-3">
            {filteredOpportunities.map((opp) => {
              const isSelected = activeOpp?.id === opp.id;
              const isFav = favorites.includes(opp.id);
              const isValidated = validatedIds.includes(opp.id);

              return (
                <button
                  key={opp.id}
                  type="button"
                  onClick={() => onSelectOpportunity(opp)}
                  className={`w-full text-left rounded-xl border p-4 transition-colors ${
                    isSelected
                      ? 'border-violet-600 bg-white ring-2 ring-violet-600/15'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="truncate font-medium text-violet-700">{opp.category}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      {opp.potentialScore}/100
                    </span>
                  </div>

                  <h3 className="mt-1.5 font-display text-sm font-bold text-slate-900 leading-snug">
                    {opp.title}
                  </h3>

                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-600 leading-relaxed">
                    {opp.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 tabular-nums">
                    <span className="font-mono text-slate-800 font-medium">
                      {formatFcfa(opp.capitalRequiredFcfa)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${getRiskStyle(opp.riskLevel)}`}>
                      Risque {opp.riskLevel.toLowerCase()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{opp.difficulty}</span>
                    {isFav && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-violet-700">Favori</span>
                      </>
                    )}
                    {isValidated && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-emerald-700">Plan validé</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right column: Full structured opportunity details */}
          {activeOpp && (
            <article className="lg:col-span-7 lg:sticky lg:top-6 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
              {/* Top metadata line */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="text-xs text-slate-500 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-violet-700">{activeOpp.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Fiche de démonstration fictive</span>
                    {validatedIds.includes(activeOpp.id) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-emerald-700">Plan validé</span>
                      </>
                    )}
                  </div>
                  <p className="tabular-nums">
                    Publié le {activeOpp.publishedAt} · Vérifié le {activeOpp.verifiedAt}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[11px] font-medium text-slate-500">Score de potentiel (démo)</p>
                  <p className="font-mono text-2xl font-bold text-violet-700 tabular-nums">
                    {activeOpp.potentialScore} / 100
                  </p>
                </div>
              </div>

              {/* Title & description */}
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 text-balance">
                  {activeOpp.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {activeOpp.description}
                </p>
                <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                  <span className="font-semibold text-slate-900">Explication du score : </span>
                  {activeOpp.scoreExplanation}
                </p>
              </div>

              {/* Required Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 border-y border-slate-100 py-4">
                <button
                  type="button"
                  onClick={() => onAnalyzeOpportunity(activeOpp)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0B1120] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5 text-violet-300" />
                  <span>Analyser</span>
                </button>

                <button
                  type="button"
                  disabled={isGeneratingPlanForId === activeOpp.id}
                  onClick={() => onPreparePlan(activeOpp)}
                  className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50 whitespace-nowrap"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  <span>
                    {isGeneratingPlanForId === activeOpp.id
                      ? 'Préparation en cours...'
                      : 'Préparer un plan'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(activeOpp)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                    favorites.includes(activeOpp.id)
                      ? 'border-violet-600 bg-violet-50 text-violet-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  <span>
                    {favorites.includes(activeOpp.id)
                      ? 'Retirer des favoris'
                      : 'Ajouter aux favoris'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onRequestValidate(activeOpp)}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-600 bg-white px-4 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 whitespace-nowrap"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Valider mon plan</span>
                </button>
              </div>

              {/* Financial & Access Metrics Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Capital nécessaire</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {activeOpp.capitalLabel}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">
                    Temps estimé avant premiers revenus
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {activeOpp.timeToFirstRevenue}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Niveau de risque & difficulté</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    <span className={getRiskStyle(activeOpp.riskLevel)}>{activeOpp.riskLevel}</span>
                    <span className="text-slate-400"> · </span>
                    <span>{activeOpp.difficulty}</span>
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-3.5">
                  <p className="text-[11px] font-medium text-slate-500">Frais éventuels</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {activeOpp.potentialFees}
                  </p>
                </div>
              </div>

              {/* Benin Access Conditions & Source */}
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-4">
                  <p className="text-xs font-semibold text-slate-900">
                    Conditions d’accès depuis le Bénin
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    {activeOpp.beninAccessConditions}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>
                    Source de référence : <strong className="text-slate-900">{activeOpp.sourceName}</strong>
                  </span>
                  <a
                    href={activeOpp.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-semibold text-violet-700 hover:underline whitespace-nowrap"
                  >
                    <span>Vérifier la source</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {/* Pros & Cons */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-5">
                <div>
                  <h4 className="flex items-center gap-2 text-xs font-bold text-emerald-800 mb-2.5">
                    <ThumbsUp className="h-3.5 w-3.5" />
                    <span>Avantages</span>
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {activeOpp.pros.map((pro, idx) => (
                      <li key={idx} className="leading-relaxed">
                        • {pro}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="flex items-center gap-2 text-xs font-bold text-rose-800 mb-2.5">
                    <ThumbsDown className="h-3.5 w-3.5" />
                    <span>Inconvénients & limites</span>
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-700">
                    {activeOpp.cons.map((con, idx) => (
                      <li key={idx} className="leading-relaxed">
                        • {con}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          )}
        </div>
      )}
    </div>
  );
};
