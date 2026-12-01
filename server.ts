import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const PRIMARY_GEMINI_MODEL = 'gemini-4-hydrogen';
const FALLBACK_GEMINI_MODEL = 'gemini-3.1-flash-lite';

function getBeninTimestamp(): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      timeZone: 'Africa/Porto-Novo',
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date());
  } catch {
    return new Date().toISOString();
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 10) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientHighDemandError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('429')
  );
}

function extractJsonText(raw: string | undefined): string {
  if (!raw) return '';
  let cleaned = raw.trim();
  const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }
  return cleaned;
}

async function generateWithResilience(
  ai: GoogleGenAI,
  buildParams: (model: string) => Parameters<GoogleGenAI['models']['generateContent']>[0]
): Promise<{ text: string; modelUsed: string }> {
  const modelsToTry = [
    PRIMARY_GEMINI_MODEL,
    FALLBACK_GEMINI_MODEL,
    PRIMARY_GEMINI_MODEL,
    FALLBACK_GEMINI_MODEL,
  ];
  let lastError: unknown;

  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    try {
      const response = await ai.models.generateContent(buildParams(model));
      const text = extractJsonText(response.text);
      if (!text) {
        throw new Error(`Réponse vide renvoyée par le modèle ${model}.`);
      }
      return { text, modelUsed: model };
    } catch (err) {
      lastError = err;
      if (isTransientHighDemandError(err) && i < modelsToTry.length - 1) {
        await sleep(900 * (i + 1));
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Échec de génération Gemini.');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const aiReady = Boolean(getGeminiClient());
    res.json({
      ok: true,
      aiConfigured: aiReady,
      model: PRIMARY_GEMINI_MODEL,
      beninTime: getBeninTimestamp(),
      timezone: 'Africa/Porto-Novo',
      piNetworkMode: 'Testnet architecture ready (non connecté)',
    });
  });

  app.post('/api/opportunities/search', async (req, res) => {
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        error: "Gemini n'est pas configuré. Vérifiez GEMINI_API_KEY."
      });
    }

    const query =
      typeof req.body?.query === 'string'
        ? req.body.query.trim()
        : '';

    if (query.length < 3 || query.length > 500) {
      return res.status(400).json({
        error: 'La recherche doit contenir entre 3 et 500 caractères.'
      });
    }

    try {
      const prompt = `
Tu es le moteur de recherche d'IA DU RADAR DES OPPORTUNITÉS.

Effectue une recherche Google réelle sur le sujet suivant :
${query}

CONTEXTE :
- Priorité au Bénin et à l'Afrique francophone.
- Recherche des opportunités concrètes et accessibles.
- Examine les offres, plateformes, programmes et activités commerciales.
- Privilégie les informations récentes et les sources officielles.

CONSIGNES :
1. Distingue les opportunités réelles des simples idées.
2. Ne fabrique aucune entreprise, offre, date ou adresse web.
3. Explique les conditions d'accès depuis le Bénin.
4. Signale les frais, risques et conditions de retrait lorsqu'ils sont documentés.
5. Si une information est inconnue, indique-le clairement.
6. Ne promets aucun revenu ni rendement.
7. Cite les sources utilisées dans ta réponse.
`;

      const response = await ai.models.generateContent({
        model: PRIMARY_GEMINI_MODEL,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const candidate = response.candidates?.[0] as any;
      const metadata = candidate?.groundingMetadata;
      const chunks = metadata?.groundingChunks ?? [];

      const sources = chunks
        .filter((chunk: any) =>
          typeof chunk.web?.uri === 'string' &&
          /^https?:\/\//i.test(chunk.web.uri)
        )
        .map((chunk: any) => ({
          title: String(chunk.web.title || 'Source web'),
          url: chunk.web.uri
        }));

      const uniqueSources = Array.from(
        new Map(
          sources.map((source: any) => [source.url, source])
        ).values()
      );

      const resultText = response.text || '';

      if (!resultText.trim()) {
        return res.status(502).json({
          error: 'Google Search et Gemini ont renvoyé une réponse vide.'
        });
      }

      return res.json({
        success: true,
        isLiveSearch: true,
        query,
        model: PRIMARY_GEMINI_MODEL,
        searchedAt: new Date().toISOString(),
        beninTime: getBeninTimestamp(),
        result: resultText,
        sources: uniqueSources,
        searchQueries: metadata?.webSearchQueries ?? [],
        searchEntryPoint:
          metadata?.searchEntryPoint?.renderedContent ?? null,
        warning: uniqueSources.length === 0
          ? "Aucune référence web exploitable n'a été retournée. Les résultats ne doivent pas être considérés comme vérifiés."
          : null
      });

    } catch (err) {
      const message = err instanceof Error
        ? err.message
        : 'Erreur inconnue pendant la recherche Google.';

      console.error('Google Search /api/opportunities/search error:', message);

      return res.status(502).json({
        error: `La recherche Google n'a pas abouti : ${message}`
      });
    }
  });

  app.post('/api/ai/analyze', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          "Le service d'analyse IA (Gemini) n'est pas encore configuré côté serveur (GEMINI_API_KEY absente ou invalide). Vérifiez le panneau Settings > Secrets.",
      });
    }

    const {
      opportunities,
      userCapitalFcfa,
      safetyReserveFcfa,
      monthlyBudgetFcfa,
      maxPerOpportunityFcfa,
      focusQuestion,
    } = req.body ?? {};

    if (!Array.isArray(opportunities) || opportunities.length === 0) {
      return res.status(400).json({
        error: 'Veuillez sélectionner au moins une opportunité à analyser.',
      });
    }

    try {
      const safeCapital = Number(userCapitalFcfa || 0);
      const safeReserve = Number(safetyReserveFcfa || 0);
      const safeMonthly = Number(monthlyBudgetFcfa || 0);
      const safeMaxPerOpp = Number(maxPerOpportunityFcfa || 0);

      const compactOpps = opportunities.map((o: Record<string, unknown>) => ({
        id: String(o.id || ''),
        title: String(o.title || ''),
        category: String(o.category || ''),
        isDemo: Boolean(o.isDemo),
        sourceName: String(o.sourceName || ''),
        capitalRequiredFcfa: Number(o.capitalRequiredFcfa || 0),
        potentialFees: String(o.potentialFees || ''),
        riskLevel: String(o.riskLevel || ''),
        profitabilityLevel: String(o.profitabilityLevel || ''),
        difficulty: String(o.difficulty || ''),
        timeToFirstRevenue: String(o.timeToFirstRevenue || ''),
        beninAccessConditions: String(o.beninAccessConditions || ''),
        pros: Array.isArray(o.pros) ? o.pros : [],
        cons: Array.isArray(o.cons) ? o.cons : [],
      }));

      const prompt = `
Analyse et compare rigoureusement les opportunités sélectionnées pour un utilisateur basé au Bénin / Afrique francophone.

PROFIL FINANCIER DÉCLARÉ PAR L'UTILISATEUR (données réelles saisies par l'utilisateur) :
- Capital mobilisable hors réserve de sécurité : ${safeCapital.toLocaleString('fr-FR')} FCFA
- Réserve de sécurité protégée (intouchable) : ${safeReserve.toLocaleString('fr-FR')} FCFA
- Budget mensuel d'activité : ${safeMonthly.toLocaleString('fr-FR')} FCFA
- Plafond prudent maximal par opportunité : ${safeMaxPerOpp.toLocaleString('fr-FR')} FCFA
- Question / priorité de l'utilisateur : ${focusQuestion || 'Comparer ces opportunités de manière réaliste et prudente.'}

OPPORTUNITÉS SÉLECTIONNÉES :
${JSON.stringify(compactOpps, null, 2)}

RÈGLES ABSOLUES DE RÉDACTION :
1. Rédige exclusivement en français professionnel, clair, structuré et argumenté.
2. Chaque champ du JSON doit être rempli de manière substantielle (aucun champ vide).
3. Dans "executiveSummary" : rédige une comparaison argumentée (4 à 6 phrases) opposant concrètement les options sélectionnées (délai de mise en route, niveau de risque, barrière à l'entrée, pertinence au Bénin).
4. Dans "bestFitForCapital" : recommande de façon précise et chiffrée (en FCFA, en citant le capital mobilisable de ${safeCapital.toLocaleString('fr-FR')} FCFA et le plafond par opération de ${safeMaxPerOpp.toLocaleString('fr-FR')} FCFA) quelle option convient le mieux ou lesquelles dépassent le plafond prudent.
5. Pour CHAQUE opportunité dans "comparisons", renseigne obligatoirement :
   - "opportunityId" et "opportunityTitle" exacts
   - "isDemoData" : reprend la valeur booléenne exacte "isDemo" de la fiche fournie
   - "verdict" : synthèse argumentée de 2 à 3 phrases
   - "advantages" : 2 à 4 avantages concrets
   - "disadvantages" : 2 à 4 inconvénients ou freins concrets
   - "risks" : 2 à 3 risques précis (financiers, techniques, fraude ou liquidité)
   - "successConditions" : 2 à 3 conditions concrètes pour réussir depuis le Bénin
   - "beninFeasibility" : accès paiement/retrait/logistique depuis le Bénin
   - "recommendedCapitalAllocation" : allocation prudente adaptée au capital mobilisable de l'utilisateur
6. DISTINCTION FICTIF / RÉEL ET INTERDICTION D'INVENTER :
   - Indique clairement dans "dataOriginNote" quelles fiches proviennent du jeu de démonstration fictif (isDemo: true) par opposition aux paramètres financiers réels de l'utilisateur et aux plateformes de référence citées.
   - N'invente JAMAIS de nouvelles notes chiffrées, de statistiques de marché, de taux de réussite ni de promesses de rentabilité ou de gains garantis.
`;

      const { text, modelUsed } = await generateWithResilience(ai, (model) => ({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            "Tu es l'analyste prudent d'IA DU RADAR DES OPPORTUNITÉS. Tu produis des comparatifs argumentés en français pour le Bénin et l'Afrique francophone, adaptés au capital mobilisable réel de l'utilisateur, sans jamais inventer de statistiques, de notes ni de rentabilités garanties.",
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            required: [
              'executiveSummary',
              'bestFitForCapital',
              'dataOriginNote',
              'methodologyNote',
              'comparisons',
            ],
            properties: {
              executiveSummary: {
                type: Type.STRING,
                description: 'Comparaison argumentée détaillée des opportunités sélectionnées.',
              },
              bestFitForCapital: {
                type: Type.STRING,
                description:
                  'Recommandation chiffrée adaptée au capital mobilisable et au plafond prudent de l’utilisateur.',
              },
              dataOriginNote: {
                type: Type.STRING,
                description:
                  'Distinction explicite entre les fiches fictives de démonstration et les données réelles saisies par l’utilisateur ou sources vérifiées.',
              },
              methodologyNote: {
                type: Type.STRING,
                description:
                  'Rappel clair qu’aucune statistique ni rentabilité n’est inventée ou garantie.',
              },
              comparisons: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: [
                    'opportunityId',
                    'opportunityTitle',
                    'isDemoData',
                    'verdict',
                    'advantages',
                    'disadvantages',
                    'risks',
                    'successConditions',
                    'beninFeasibility',
                    'recommendedCapitalAllocation',
                  ],
                  properties: {
                    opportunityId: { type: Type.STRING },
                    opportunityTitle: { type: Type.STRING },
                    isDemoData: { type: Type.BOOLEAN },
                    verdict: { type: Type.STRING },
                    advantages: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    disadvantages: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    risks: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    successConditions: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    beninFeasibility: { type: Type.STRING },
                    recommendedCapitalAllocation: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      }));

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        return res.status(502).json({
          error:
            "La réponse reçue du modèle Gemini n'était pas un JSON exploitable. Veuillez relancer l'analyse.",
        });
      }

      const executiveSummary =
        typeof parsed.executiveSummary === 'string' ? parsed.executiveSummary.trim() : '';
      const bestFitForCapital =
        typeof parsed.bestFitForCapital === 'string' ? parsed.bestFitForCapital.trim() : '';
      const dataOriginNote =
        typeof parsed.dataOriginNote === 'string' ? parsed.dataOriginNote.trim() : '';
      const methodologyNote =
        typeof parsed.methodologyNote === 'string' ? parsed.methodologyNote.trim() : '';
      const rawComparisons = Array.isArray(parsed.comparisons) ? parsed.comparisons : [];

      if (!executiveSummary || !bestFitForCapital || rawComparisons.length === 0) {
        return res.status(502).json({
          error:
            "Le modèle Gemini a renvoyé une réponse vide ou incomplète. Aucun rapport comparatif n'a été validé.",
        });
      }

      const normalizedComparisons = rawComparisons.map((item: Record<string, unknown>, idx: number) => {
        const matchedInput =
          compactOpps.find((o) => o.id === String(item.opportunityId || '')) || compactOpps[idx];
        return {
          opportunityId: String(item.opportunityId || matchedInput?.id || `opp-${idx}`),
          opportunityTitle: String(
            item.opportunityTitle || matchedInput?.title || `Opportunité ${idx + 1}`
          ),
          isDemoData:
            typeof item.isDemoData === 'boolean'
              ? item.isDemoData
              : Boolean(matchedInput?.isDemo ?? true),
          verdict: String(item.verdict || '').trim(),
          advantages: Array.isArray(item.advantages)
            ? item.advantages.map(String).filter((s) => s.trim().length > 0)
            : [],
          disadvantages: Array.isArray(item.disadvantages)
            ? item.disadvantages.map(String).filter((s) => s.trim().length > 0)
            : [],
          risks: Array.isArray(item.risks)
            ? item.risks.map(String).filter((s) => s.trim().length > 0)
            : [],
          successConditions: Array.isArray(item.successConditions)
            ? item.successConditions.map(String).filter((s) => s.trim().length > 0)
            : [],
          beninFeasibility: String(item.beninFeasibility || '').trim(),
          recommendedCapitalAllocation: String(item.recommendedCapitalAllocation || '').trim(),
        };
      });

      const hasEmptyComparison = normalizedComparisons.some(
        (c) =>
          !c.verdict ||
          c.advantages.length === 0 ||
          c.disadvantages.length === 0 ||
          c.risks.length === 0 ||
          c.successConditions.length === 0
      );

      if (hasEmptyComparison) {
        return res.status(502).json({
          error:
            "Certaines sections de la comparaison Gemini étaient incomplètes. Veuillez relancer l'analyse.",
        });
      }

      return res.json({
        id: `analysis-${Date.now()}`,
        createdAt: new Date().toISOString(),
        isLiveAI: true,
        modelName: modelUsed,
        executiveSummary,
        bestFitForCapital,
        dataOriginNote:
          dataOriginNote ||
          'Analyse basée sur les fiches sélectionnées (données de démonstration fictives identifiées) et votre profil de capital déclaré.',
        methodologyNote:
          methodologyNote ||
          'Analyse qualitative sans statistiques inventées ni promesse de rentabilité garantie.',
        comparisons: normalizedComparisons,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue lors de l’appel Gemini.';
      console.error('Gemini /api/ai/analyze error:', message);
      return res.status(502).json({
        error: `Impossible de finaliser l'analyse IA pour le moment : ${message}`,
      });
    }
  });

  app.post('/api/ai/action-plan', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error:
          "Le service de génération de plan IA (Gemini) n'est pas configuré côté serveur (GEMINI_API_KEY absente ou invalide). Vérifiez Settings > Secrets.",
      });
    }

    const {
      opportunity,
      userCapitalFcfa,
      safetyReserveFcfa,
      monthlyBudgetFcfa,
      maxPerOpportunityFcfa,
    } = req.body ?? {};
    if (!opportunity || !opportunity.title) {
      return res.status(400).json({
        error: 'Opportunité manquante pour la génération du plan d’action.',
      });
    }

    try {
      const safeCapital = Number(userCapitalFcfa || 0);
      const safeReserve = Number(safetyReserveFcfa || 0);
      const safeMonthly = Number(monthlyBudgetFcfa || 0);
      const safeMaxPerOpp = Number(maxPerOpportunityFcfa || 0);

      const prompt = `
Prépare un plan d'action opérationnel, réaliste et personnalisé pour l'opportunité suivante, adapté à une personne opérant depuis le Bénin / Afrique francophone :

OPPORTUNITÉ SÉLECTIONNÉE :
- ID : ${opportunity.id}
- Titre : ${opportunity.title}
- Catégorie : ${opportunity.category}
- Origine de la fiche : ${opportunity.isDemo ? 'Fiche de démonstration fictive' : 'Source externe'}
- Description : ${opportunity.description}
- Capital de référence de la fiche : ${Number(opportunity.capitalRequiredFcfa || 0).toLocaleString('fr-FR')} FCFA
- Frais éventuels : ${opportunity.potentialFees}
- Niveau de risque : ${opportunity.riskLevel}
- Conditions Bénin : ${opportunity.beninAccessConditions}

PROFIL FINANCIER RÉEL DE L'UTILISATEUR :
- Capital mobilisable (hors réserve de sécurité) : ${safeCapital.toLocaleString('fr-FR')} FCFA
- Réserve de sécurité protégée (intouchable) : ${safeReserve.toLocaleString('fr-FR')} FCFA
- Budget mensuel d’activité : ${safeMonthly.toLocaleString('fr-FR')} FCFA
- Plafond prudent maximal recommandé par opportunité : ${safeMaxPerOpp.toLocaleString('fr-FR')} FCFA

EXIGENCES IMPÉRATIVES :
1. Rédige exclusivement en français clair et professionnel.
2. Adapte impérativement le budget du plan au capital mobilisable (${safeCapital.toLocaleString('fr-FR')} FCFA) et au plafond prudent (${safeMaxPerOpp.toLocaleString('fr-FR')} FCFA). Si le coût nominal de la fiche dépasse le plafond prudent, propose une approche par phase ou test réduit respectant le plafond, et explique-le explicitement dans "capitalAdaptationNote".
3. Ne jamais proposer de risquer la réserve de sécurité ni de promettre des revenus ou rentabilités garantis. N'invente aucune statistique.
4. Renseigne de façon substantielle toutes les rubriques :
   - "summary" : résumé de l'opportunité et de l'approche retenue
   - "objective" : objectif concret, mesurable et réaliste à 30 jours
   - "capitalAdaptationNote" : explication chiffrée de l'adaptation au capital mobilisable et au plafond prudent
   - "totalEstimatedBudgetFcfa" et "budgetBreakdown" : postes détaillés en FCFA
   - "tools" : outils et ressources accessibles depuis le Bénin
   - "recurringExpenses" : dépenses récurrentes mensuelles
   - "steps" : 4 à 6 étapes chronologiques concrètes avec durée et livrable
   - "calendar" : calendrier d'exécution semaine par semaine (Semaine 1 à Semaine 4)
   - "risksAndMitigations" : risques concrets et mesures de prévention
   - "successConditions" : 3 à 4 conditions concrètes de réussite
   - "trackingIndicators" : 3 à 4 indicateurs simples de suivi (KPI opérationnels non financiers garantis)
   - "securityChecklist" : 3 points de contrôle sécurité (aucune exécution automatique, aucune clé privée).
`;

      const { text, modelUsed } = await generateWithResilience(ai, (model) => ({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            "Tu es un conseiller opérationnel prudent pour IA DU RADAR DES OPPORTUNITÉS. Tu rédiges des plans d'action réalistes, chiffrés avec prudence en FCFA, adaptés au Bénin et au plafond prudent de l'utilisateur, sans jamais inventer de statistiques ni promettre de gains garantis.",
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            required: [
              'summary',
              'objective',
              'capitalAdaptationNote',
              'totalEstimatedBudgetFcfa',
              'steps',
              'budgetBreakdown',
              'tools',
              'recurringExpenses',
              'risksAndMitigations',
              'calendar',
              'successConditions',
              'trackingIndicators',
              'securityChecklist',
            ],
            properties: {
              summary: { type: Type.STRING },
              objective: { type: Type.STRING },
              capitalAdaptationNote: { type: Type.STRING },
              totalEstimatedBudgetFcfa: { type: Type.INTEGER },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['order', 'title', 'duration', 'description', 'deliverable'],
                  properties: {
                    order: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    description: { type: Type.STRING },
                    deliverable: { type: Type.STRING },
                  },
                },
              },
              budgetBreakdown: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['label', 'amountFcfa', 'category', 'optional'],
                  properties: {
                    label: { type: Type.STRING },
                    amountFcfa: { type: Type.INTEGER },
                    category: { type: Type.STRING },
                    optional: { type: Type.BOOLEAN },
                  },
                },
              },
              tools: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recurringExpenses: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              risksAndMitigations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['risk', 'mitigation'],
                  properties: {
                    risk: { type: Type.STRING },
                    mitigation: { type: Type.STRING },
                  },
                },
              },
              calendar: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: ['week', 'focus'],
                  properties: {
                    week: { type: Type.STRING },
                    focus: { type: Type.STRING },
                  },
                },
              },
              successConditions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              trackingIndicators: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              securityChecklist: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
          },
        },
      }));

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        return res.status(502).json({
          error:
            "La réponse renvoyée par Gemini pour le plan d'action n'était pas un JSON valide.",
        });
      }

      const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
      const objective = typeof parsed.objective === 'string' ? parsed.objective.trim() : '';
      const capitalAdaptationNote =
        typeof parsed.capitalAdaptationNote === 'string'
          ? parsed.capitalAdaptationNote.trim()
          : '';
      const rawSteps = Array.isArray(parsed.steps) ? parsed.steps : [];
      const budgetBreakdown = Array.isArray(parsed.budgetBreakdown) ? parsed.budgetBreakdown : [];
      const tools = Array.isArray(parsed.tools)
        ? parsed.tools.map(String).filter((s) => s.trim().length > 0)
        : [];
      const recurringExpenses = Array.isArray(parsed.recurringExpenses)
        ? parsed.recurringExpenses.map(String).filter((s) => s.trim().length > 0)
        : [];
      const risksAndMitigations = Array.isArray(parsed.risksAndMitigations)
        ? parsed.risksAndMitigations
        : [];
      const calendar = Array.isArray(parsed.calendar) ? parsed.calendar : [];
      const successConditions = Array.isArray(parsed.successConditions)
        ? parsed.successConditions.map(String).filter((s) => s.trim().length > 0)
        : [];
      const trackingIndicators = Array.isArray(parsed.trackingIndicators)
        ? parsed.trackingIndicators.map(String).filter((s) => s.trim().length > 0)
        : [];
      const securityChecklist = Array.isArray(parsed.securityChecklist)
        ? parsed.securityChecklist.map(String).filter((s) => s.trim().length > 0)
        : [];

      if (
        !summary ||
        !objective ||
        rawSteps.length === 0 ||
        budgetBreakdown.length === 0 ||
        tools.length === 0 ||
        calendar.length === 0 ||
        risksAndMitigations.length === 0 ||
        successConditions.length === 0 ||
        trackingIndicators.length === 0
      ) {
        return res.status(502).json({
          error:
            "Le modèle Gemini a renvoyé un plan d'action incomplet. Veuillez relancer la génération.",
        });
      }

      const normalizedSteps = rawSteps.map((s: Record<string, unknown>, idx: number) => ({
        id: `step-${Date.now()}-${idx}`,
        order: Number(s.order || idx + 1),
        title: String(s.title || `Étape ${idx + 1}`),
        duration: String(s.duration || 'À définir'),
        description: String(s.description || ''),
        deliverable: String(s.deliverable || ''),
        completed: false,
      }));

      return res.json({
        id: `plan-${Date.now()}`,
        opportunityId: String(opportunity.id),
        opportunityTitle: String(opportunity.title),
        createdAt: new Date().toISOString(),
        isLiveAI: true,
        modelName: modelUsed,
        validated: false,
        summary,
        objective,
        capitalAdaptationNote:
          capitalAdaptationNote ||
          `Plan calibré pour un capital mobilisable de ${safeCapital.toLocaleString('fr-FR')} FCFA et un plafond prudent de ${safeMaxPerOpp.toLocaleString('fr-FR')} FCFA.`,
        totalEstimatedBudgetFcfa: Number(parsed.totalEstimatedBudgetFcfa || 0),
        steps: normalizedSteps,
        budgetBreakdown,
        tools,
        recurringExpenses,
        risksAndMitigations,
        calendar,
        successConditions,
        trackingIndicators,
        securityChecklist,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue lors de l’appel Gemini.';
      console.error('Gemini /api/ai/action-plan error:', message);
      return res.status(502).json({
        error: `Impossible de générer le plan d'action IA : ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IA DU RADAR DES OPPORTUNITÉS serveur actif sur http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Échec du démarrage serveur:', err);
  process.exit(1);
});
