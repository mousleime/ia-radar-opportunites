import React, { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Cpu,
  History,
  Lock,
  PlugZap,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  HistoryEntry,
  HistoryEventType,
  PiNetworkConfig,
  ScheduleSlot,
} from '../types';
import {
  FUTURE_CONNECTORS,
  ServerHealthStatus,
  formatBeninDateTime,
} from '../services/radarService';
import { simulatePiArchitectureCheck } from '../services/piNetworkStub';

interface HistorySettingsViewProps {
  history: HistoryEntry[];
  onClearHistory: () => void;
  scheduleSlots: ScheduleSlot[];
  onToggleScheduleSlot: (hour24: number) => void;
  piConfig: PiNetworkConfig;
  serverHealth: ServerHealthStatus | null;
}

const EVENT_TYPE_LABELS: Record<HistoryEventType, string> = {
  CONSULTATION: 'Consultation',
  ANALYSE_IA: 'Analyse IA',
  PLAN_GENERE: 'Plan préparé',
  FAVORI: 'Favori',
  VALIDATION_PLAN: 'Décision validée',
  CAPITAL_MAJ: 'Gestion du capital',
};

export const HistorySettingsView: React.FC<HistorySettingsViewProps> = ({
  history,
  onClearHistory,
  scheduleSlots,
  onToggleScheduleSlot,
  piConfig,
  serverHealth,
}) => {
  const [historyFilter, setHistoryFilter] = useState<'TOUS' | HistoryEventType>('TOUS');
  const [piCheckResult, setPiCheckResult] = useState<string | null>(null);

  const filteredHistory =
    historyFilter === 'TOUS'
      ? history
      : history.filter((item) => item.type === historyFilter);

  const handleCheckPiArchitecture = () => {
    const result = simulatePiArchitectureCheck();
    setPiCheckResult(result.message);
  };

  return (
    <div className="space-y-8">
      {/* Section 1: User Activity History */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <History className="h-4 w-4 text-violet-600" />
              <span>Historique des actions et décisions</span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Traçabilité des opportunités consultées, analyses IA, plans préparés et validations (horodatage Bénin).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              aria-label="Filtrer l’historique par type"
              value={historyFilter}
              onChange={(e) => setHistoryFilter(e.target.value as 'TOUS' | HistoryEventType)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-violet-600 focus:outline-none"
            >
              <option value="TOUS">Tous les événements ({history.length})</option>
              {Object.entries(EVENT_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>

            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Effacer le journal</span>
              </button>
            )}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Aucun événement enregistré pour ce filtre. Consultez une opportunité ou lancez une analyse pour alimenter l’historique.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
            {filteredHistory.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col gap-1 px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-violet-700">
                      {EVENT_TYPE_LABELS[entry.type]}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-semibold text-slate-900">{entry.title}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{entry.details}</p>
                </div>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                  {formatBeninDateTime(entry.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Autonomy Schedule (Benin Time) & Future Connectors */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <CalendarClock className="h-4 w-4 text-violet-600" />
              <span>Programmation future des recherches (Heure du Bénin)</span>
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Planification cible à 06 h, 10 h, 14 h, 18 h et 21 h (UTC+1). Ces créneaux préparent les futurs appels automatisés : ils ne s’exécutent pas encore en arrière-plan sans un planificateur serveur (cron) et des sources de recherche web connectées.
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {scheduleSlots.map((slot) => (
              <div key={slot.hour24} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {slot.hourLabel} <span className="text-xs font-sans font-normal text-slate-500">· Bénin</span>
                  </p>
                  <p className="text-xs text-slate-600">{slot.purpose}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={slot.enabled}
                  onClick={() => onToggleScheduleSlot(slot.hour24)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                    slot.enabled ? 'bg-violet-600' : 'bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      slot.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
              <PlugZap className="h-4 w-4 text-violet-600" />
              <span>Architecture des connecteurs & services</span>
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              État réel de l’infrastructure applicative et points d’extension prêts pour le backend.
            </p>
          </div>

          <div className="space-y-3">
            {FUTURE_CONNECTORS.map((conn) => {
              let effectiveStatus = conn.status;
              if (conn.id === 'conn-gemini') {
                effectiveStatus = serverHealth?.aiConfigured
                  ? 'Configuré côté serveur'
                  : 'À connecter';
              }

              return (
                <div key={conn.id} className="rounded-lg border border-slate-200 p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{conn.name}</p>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap ${
                        effectiveStatus === 'Configuré côté serveur'
                          ? 'text-emerald-700'
                          : effectiveStatus === 'Préparé (Testnet)'
                            ? 'text-violet-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {effectiveStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{conn.description}</p>
                  <p className="font-mono text-[11px] text-slate-400">{conn.endpointHint}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Section 3: Pi Network Testnet Architecture & Security Charter */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-[#0B1120] p-6 text-white space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
            <div>
              <p className="text-xs font-semibold text-violet-300">
                Pré-intégration architecturale · Testnet prioritaire
              </p>
              <h3 className="mt-0.5 flex items-center gap-2 font-display text-base font-bold">
                <Cpu className="h-4 w-4 text-violet-400" />
                <span>Pi Network SDK & Pi Sign-In</span>
              </h3>
            </div>
            <span className="font-mono text-xs text-slate-300 shrink-0">
              {piConfig.environment}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-slate-800 bg-[#11192E] p-3.5">
              <p className="text-slate-400">Version SDK ciblée</p>
              <p className="mt-1 font-mono font-semibold text-white">{piConfig.sdkVersion}</p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#11192E] p-3.5">
              <p className="text-slate-400">Statut Pi Sign-In</p>
              <p className="mt-1 font-semibold text-violet-300">
                {piConfig.connected ? 'Connecté' : 'Non connecté (Testnet en attente)'}
              </p>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-slate-300">{piConfig.lastStatusNote}</p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleCheckPiArchitecture}
              className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-700 whitespace-nowrap"
            >
              Vérifier l’architecture Pi Testnet
            </button>
            <span className="font-mono text-[11px] text-slate-400">
              Mode sandbox: true · Scope: [&quot;username&quot;]
            </span>
          </div>

          {piCheckResult && (
            <div className="rounded-lg border border-violet-500/40 bg-violet-950/50 p-3.5 text-xs text-violet-100 flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-violet-300 shrink-0 mt-0.5" />
              <span>{piCheckResult}</span>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <Lock className="h-4 w-4 text-violet-600" />
            <h3 className="font-display text-base font-bold text-slate-900">
              Charte de sécurité & non-substitution
            </h3>
          </div>

          <ul className="space-y-3 text-xs leading-relaxed text-slate-700">
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Aucune exécution autonome :</strong> l’application prépare et analyse, mais n’envoie jamais de paiement, de transfert Mobile Money, de transaction crypto ni d’ordre de trading.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Zéro collecte de secrets :</strong> aucune phrase secrète (passphrase Pi ou autre), graine mnémonique ou clé privée n’est jamais demandée ni stockée.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Transparence sur les données :</strong> les fiches marquées fictives servent uniquement à démontrer les flux de travail en attendant la connexion de sources réelles.
              </span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
};
