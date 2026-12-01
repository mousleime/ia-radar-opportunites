import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, X } from 'lucide-react';
import { Opportunity } from '../types';
import { formatFcfa } from '../services/radarService';

interface ValidationModalProps {
  opportunity: Opportunity | null;
  hasActionPlan: boolean;
  onConfirm: (opportunity: Opportunity, userNote: string) => void;
  onCancel: () => void;
}

export const ValidationModal: React.FC<ValidationModalProps> = ({
  opportunity,
  hasActionPlan,
  onConfirm,
  onCancel,
}) => {
  const [ackNoAutoExec, setAckNoAutoExec] = useState(false);
  const [ackRiskAccepted, setAckRiskAccepted] = useState(false);
  const [userNote, setUserNote] = useState('');

  if (!opportunity) return null;

  const canConfirm = ackNoAutoExec && ackRiskAccepted;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="validation-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-medium text-violet-700">Validation explicite requise</p>
            <h2
              id="validation-modal-title"
              className="mt-1 font-display text-lg font-bold text-slate-900"
            >
              Valider votre plan d’action
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Fermer la fenêtre de validation"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-slate-700">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="font-semibold text-slate-900">{opportunity.title}</p>
            <p className="mt-1 text-xs text-slate-600 tabular-nums">
              {opportunity.category} · Capital estimé : {formatFcfa(opportunity.capitalRequiredFcfa)} · Risque : {opportunity.riskLevel}
            </p>
            {!hasActionPlan && (
              <p className="mt-2 text-xs text-amber-700">
                Note : aucun plan détaillé IA n’est encore attaché à cette opportunité. Vous pourrez le générer juste après validation.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
            <div className="flex items-center gap-2 font-semibold">
              <Lock className="h-4 w-4 text-amber-700 shrink-0" />
              <span>Engagement de sécurité financière</span>
            </div>
            <p className="mt-1.5 leading-relaxed">
              Cette validation enregistre uniquement votre décision dans votre historique personnel. L’application n’effectue aucun paiement, aucun ordre de trading, aucune transaction crypto et ne vous demandera jamais votre phrase secrète ou clé privée.
            </p>
          </div>

          {opportunity.riskLevel === 'Très élevé' && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>
                Attention : cette catégorie comporte un risque très élevé de perte en capital. Ne dépassez jamais votre plafond d’exposition défini dans Gestion du capital.
              </span>
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={ackNoAutoExec}
                onChange={(e) => setAckNoAutoExec(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-600"
              />
              <span>
                Je confirme que j’exécuterai moi-même les démarches externes et qu’aucune opération financière n’est automatisée par l’application.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={ackRiskAccepted}
                onChange={(e) => setAckRiskAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-600"
              />
              <span>
                J’ai vérifié les conditions d’accès depuis le Bénin, les frais éventuels et je ne risque pas ma réserve de sécurité.
              </span>
            </label>
          </div>

          <div>
            <label htmlFor="validation-note" className="block text-xs font-medium text-slate-700 mb-1">
              Note personnelle de décision (optionnel)
            </label>
            <input
              id="validation-note"
              type="text"
              value={userNote}
              onChange={(e) => setUserNote(e.target.value)}
              placeholder="Ex. : Budget test plafonné à 20 000 FCFA sur 3 semaines"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-violet-600 focus:outline-none focus:ring-2 focus:ring-violet-600/20"
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => onConfirm(opportunity, userNote)}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Confirmer la validation</span>
          </button>
        </div>
      </div>
    </div>
  );
};
