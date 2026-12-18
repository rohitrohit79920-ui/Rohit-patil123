import { GoogleGenAI } from '@google/genai';
import { MEDICAL_DISCLAIMER, sanitizeExternalUrl, slugifyDrug } from '../lib/url.ts';
import type {
  ActionType,
  DrugComparisonPayload,
  DrugProfilePayload,
  DrugRecord,
  EvidenceStatus,
  ExplanationLevel,
  ReferenceItem,
  SceneEdgeKind,
  SceneNodeKind,
  SceneNodeState,
  StageTemplate,
  StoryboardPayload,
  StoryboardScene,
} from '../types/pharmacology.ts';

const MODEL = 'gemini-4-hydrogen';
const LITE_MODEL = 'gemini-3.5-flash-lite';
const QUOTA_COOLDOWN_MS = 10 * 60 * 1000;

let cachedClient: GoogleGenAI | null = null;
let hydrogenCooldownUntil = 0;
let searchGroundingCooldownUntil = 0;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiServiceError(
      'GEMINI_API_KEY is not configured. Please check the API key in Settings > Secrets.',
      503,
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export class GeminiServiceError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

function extractErrorDetails(error: unknown): { status: number | null; message: string } {
  const e = error as {
    status?: unknown;
    statusCode?: unknown;
    message?: unknown;
    cause?: {
      status?: unknown;
      statusCode?: unknown;
      message?: unknown;
      error?: { message?: unknown; code?: unknown };
    };
    error?: { message?: unknown; code?: unknown };
  } | null;

  const messageParts = [
    typeof e?.message === 'string' ? e.message : '',
    typeof e?.error?.message === 'string' ? e.error.message : '',
    typeof e?.cause?.message === 'string' ? e.cause.message : '',
    typeof e?.cause?.error?.message === 'string' ? e.cause.error.message : '',
  ].filter(Boolean);
  const combined = messageParts.join(' | ') || (error instanceof Error ? error.message : String(error));

  const numericCandidates = [e?.statusCode, e?.status, e?.cause?.statusCode, e?.cause?.status];
  for (const cand of numericCandidates) {
    if (typeof cand === 'number' && cand >= 400 && cand < 600) {
      return { status: cand, message: combined };
    }
  }
  const match = combined.match(/\b(400|401|403|404|429|500|502|503)\b/);
  return { status: match ? Number(match[1]) : null, message: combined };
}

function isRateLimitError(error: unknown): boolean {
  const { status, message } = extractErrorDetails(error);
  return (
    status === 429 ||
    /RESOURCE_EXHAUSTED|too_many_requests|rate limit|exceeded your current quota/i.test(message)
  );
}

export function mapGeminiError(error: unknown): GeminiServiceError {
  if (error instanceof GeminiServiceError) return error;
  const { status, message } = extractErrorDetails(error);
  const code = status ?? (isRateLimitError(error) ? 429 : 502);

  if (code === 403 || (code === 400 && /API_KEY_INVALID|API key/i.test(message))) {
    return new GeminiServiceError(
      'The Gemini API key was rejected. Please verify or select an API key in Settings > Secrets.',
      403,
    );
  }
  if (code === 429 || isRateLimitError(error)) {
    return new GeminiServiceError(
      'Gemini API rate limit or daily quota reached. Please wait a moment, or select a billing-enabled API key in Settings > Secrets for higher quota.',
      429,
    );
  }
  console.error('Gemini API error:', message.slice(0, 400));
  return new GeminiServiceError(
    'Unable to generate pharmacology content right now. Please try again in a moment.',
    code >= 400 && code < 600 ? code : 502,
  );
}

function parseJsonOutput<T>(raw: string | undefined, label: string): T {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    throw new GeminiServiceError(`Empty AI response while generating ${label}.`, 502);
  }
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    console.error(`Failed to parse JSON for ${label}:`, err, cleaned.slice(0, 400));
    throw new GeminiServiceError(`Could not parse structured pharmacology data for ${label}.`, 502);
  }
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      // Do not double-retry 429 quota errors; the SDK already backs off internally.
      if (isRateLimitError(err)) break;
      const { status, message } = extractErrorDetails(err);
      const transient =
        status === 500 ||
        status === 502 ||
        status === 503 ||
        /UNAVAILABLE|timeout|ECONNRESET|fetch failed/i.test(message);
      if (!transient || i === maxAttempts - 1) break;
      await new Promise((r) => setTimeout(r, 700 * (i + 1)));
    }
  }
  throw lastErr;
}

function genConfigFor(model: string): { thinking_level: 'low' } | undefined {
  return model === MODEL ? { thinking_level: 'low' } : undefined;
}

async function runWithModelFallback<T>(fn: (model: string) => Promise<T>): Promise<T> {
  const useLiteFirst = Date.now() < hydrogenCooldownUntil;
  const order = useLiteFirst ? [LITE_MODEL] : [MODEL, LITE_MODEL];
  let lastErr: unknown;
  for (let i = 0; i < order.length; i++) {
    const model = order[i];
    try {
      return await withRetry(() => fn(model));
    } catch (err) {
      lastErr = err;
      if (model === MODEL && isRateLimitError(err)) {
        hydrogenCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
        continue;
      }
      throw mapGeminiError(err);
    }
  }
  throw mapGeminiError(lastErr);
}

export type QueryClassification =
  | {
      kind: 'single_drug';
      genericName: string;
      correctedFrom?: string;
      confidence: 'high' | 'medium';
    }
  | {
      kind: 'collection';
      queryType: 'drug_class' | 'receptor_enzyme' | 'disease' | 'mechanism';
      title: string;
      explanation: string;
      matchedDrugs: Array<{
        genericName: string;
        drugClass: string;
        primaryTarget: string;
        roleSummary: string;
      }>;
    }
  | {
      kind: 'unknown';
      message: string;
      suggestions: string[];
    };

export async function classifyPharmacologyQuery(query: string): Promise<QueryClassification> {
  const ai = getAiClient();
  const schema = {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: ['single_drug', 'collection', 'unknown'] },
      genericName: { type: 'string' },
      correctedFrom: { type: 'string' },
      confidence: { type: 'string', enum: ['high', 'medium'] },
      queryType: {
        type: 'string',
        enum: ['drug_class', 'receptor_enzyme', 'disease', 'mechanism'],
      },
      title: { type: 'string' },
      explanation: { type: 'string' },
      matchedDrugs: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            genericName: { type: 'string' },
            drugClass: { type: 'string' },
            primaryTarget: { type: 'string' },
            roleSummary: { type: 'string' },
          },
          required: ['genericName', 'drugClass', 'primaryTarget', 'roleSummary'],
        },
      },
      message: { type: 'string' },
      suggestions: { type: 'array', items: { type: 'string' } },
    },
    required: ['kind'],
  };

  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: LITE_MODEL,
      input: `Classify this pharmacology search query: "${query}"`,
      system_instruction: [
        'You are a pharmacology search router for a medical education platform.',
        'Decide if the user query refers to:',
        '1. "single_drug": a specific real approved, investigational, or classic drug/medication (including brand names like Lasix/Ozempic/Tylenol, INN/USAN synonyms like Albuterol/Acetaminophen, salts, or minor typos like "Paracetmol" or "Furosamide"). Return its canonical INN/common genericName (e.g., "Paracetamol", "Furosemide", "Semaglutide"). Set correctedFrom if the spelling was fixed or translated from a brand name.',
        '2. "collection": a drug class (e.g. "Loop diuretics", "Beta blockers"), receptor/enzyme/transporter (e.g. "COX-1", "Beta-1 receptor", "NKCC2"), disease/indication (e.g. "Hypertension", "Asthma"), or mechanism phrase (e.g. "Inhibition of Na+/K+/2Cl- cotransporter"). Return 6 real, representative clinically important drugs in matchedDrugs.',
        '3. "unknown": gibberish, fictional drug, or completely unrelated non-medical text. Provide 3-4 helpful real suggestions if close.',
        'Never invent fictional drugs.',
      ].join(' '),
      response_format: { type: 'text', mime_type: 'application/json', schema },
      store: false,
    }),
  ).catch((err) => {
    throw mapGeminiError(err);
  });

  const parsed = parseJsonOutput<Record<string, unknown>>(interaction.output_text, 'query classification');
  if (parsed.kind === 'single_drug' && typeof parsed.genericName === 'string' && parsed.genericName.trim()) {
    return {
      kind: 'single_drug',
      genericName: parsed.genericName.trim(),
      correctedFrom: typeof parsed.correctedFrom === 'string' && parsed.correctedFrom.trim() ? parsed.correctedFrom.trim() : undefined,
      confidence: parsed.confidence === 'medium' ? 'medium' : 'high',
    };
  }
  if (parsed.kind === 'collection' && Array.isArray(parsed.matchedDrugs) && parsed.matchedDrugs.length > 0) {
    return {
      kind: 'collection',
      queryType: (['drug_class', 'receptor_enzyme', 'disease', 'mechanism'].includes(String(parsed.queryType))
        ? parsed.queryType
        : 'drug_class') as 'drug_class' | 'receptor_enzyme' | 'disease' | 'mechanism',
      title: String(parsed.title || query),
      explanation: String(parsed.explanation || ''),
      matchedDrugs: parsed.matchedDrugs.slice(0, 8).map((d: Record<string, unknown>) => ({
        genericName: String(d.genericName || '').trim(),
        drugClass: String(d.drugClass || 'Medication').trim(),
        primaryTarget: String(d.primaryTarget || 'Multiple targets').trim(),
        roleSummary: String(d.roleSummary || '').trim(),
      })).filter((d) => d.genericName.length > 0),
    };
  }
  return {
    kind: 'unknown',
    message: String(
      parsed.message ||
        `We could not match "${query}" to a recognized medication, drug class, target, or condition.`,
    ),
    suggestions: Array.isArray(parsed.suggestions)
      ? parsed.suggestions.map(String).slice(0, 5)
      : ['Furosemide', 'Aspirin', 'Atropine', 'Metformin'],
  };
}

export async function getAiSearchSuggestions(query: string): Promise<string[]> {
  const ai = getAiClient();
  const schema = {
    type: 'object',
    properties: {
      suggestions: { type: 'array', items: { type: 'string' } },
    },
    required: ['suggestions'],
  };
  const interaction = await withRetry(() =>
    ai.interactions.create({
      model: LITE_MODEL,
      input: `Suggest up to 5 real drug names, drug classes, or targets matching or correcting the spelling of: "${query}"`,
      response_format: { type: 'text', mime_type: 'application/json', schema },
      store: false,
    }),
  ).catch((err) => {
    throw mapGeminiError(err);
  });
  const parsed = parseJsonOutput<{ suggestions?: string[] }>(interaction.output_text, 'suggestions');
  return (parsed.suggestions ?? []).map((s) => s.trim()).filter(Boolean).slice(0, 5);
}

interface GroundedBrief {
  notes: string;
  citations: ReferenceItem[];
}

async function gatherGroundedDrugBrief(drugName: string): Promise<GroundedBrief> {
  const ai = getAiClient();
  const ungroundedFallback = (): GroundedBrief => ({
    notes: `Live web search grounding was unavailable under the current API quota while generating "${drugName}". Use only established textbook pharmacology knowledge, do NOT invent URLs or uncertain numbers, and clearly note in uncertaintyFlags that live web search citations were unavailable and readers should cross-check official FDA/EMA/WHO monographs.`,
    citations: [],
  });

  if (Date.now() < searchGroundingCooldownUntil) {
    return ungroundedFallback();
  }

  let interaction;
  try {
    interaction = await runWithModelFallback((model) =>
      ai.interactions.create({
        model,
        input: `Compile a concise, verified clinical pharmacology fact sheet for "${drugName}" referencing authoritative sources (FDA/DailyMed prescribing information, WHO, PubMed/StatPearls, Goodman & Gilman). Include: generic/brand names, synonyms, pharmacological & chemical class, exact primary molecular target(s) and binding type, established vs proposed/uncertain mechanism details, FDA-approved therapeutic indications, major adverse drug reactions with their mechanisms (especially top 2 suitable for separate mechanistic animations), contraindications, precautions, major drug interactions, monitoring, ADME pharmacokinetics (bioavailability, onset, peak, protein binding, metabolism/CYP, excretion, half-life, duration), and any important uncertainty or boxed warning. Do NOT invent targets or dosing plans for individual patients.`,
        tools: [{ type: 'google_search' }],
        generation_config: genConfigFor(model),
        store: false,
      }),
    );
  } catch (err) {
    if (isRateLimitError(err) || (err instanceof GeminiServiceError && err.status === 429)) {
      searchGroundingCooldownUntil = Date.now() + QUOTA_COOLDOWN_MS;
      return ungroundedFallback();
    }
    throw mapGeminiError(err);
  }

  const citationsMap = new Map<string, ReferenceItem>();
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url) {
              const safeUrl = sanitizeExternalUrl(ann.url);
              if (safeUrl && !citationsMap.has(safeUrl)) {
                const host = new URL(safeUrl).hostname.replace(/^www\./, '');
                let type: ReferenceItem['type'] = 'Web Source';
                if (/fda\.gov|dailymed\.nlm/i.test(host)) type = 'FDA / Label';
                else if (/who\.int|essentialmeds/i.test(host)) type = 'WHO';
                else if (/ncbi\.nlm\.nih\.gov|pubmed|pmc/i.test(host)) type = 'PubMed / Literature';
                citationsMap.set(safeUrl, {
                  title: ann.title?.trim() || `${drugName} — ${host}`,
                  source: host,
                  type,
                  url: safeUrl,
                });
              }
            }
          }
        }
      }
    }
  }

  return {
    notes: interaction.output_text?.trim() || '',
    citations: Array.from(citationsMap.values()).slice(0, 8),
  };
}

const VALID_STAGE_TEMPLATES = new Set<StageTemplate>([
  'nephron',
  'cardiac_gpcr',
  'enzyme_pathway',
  'airway_smooth_muscle',
  'synapse_neuron',
  'gastric_parietal',
  'hepatic_metabolic',
  'vascular_endothelium',
  'microbial_cell',
  'endocrine_pancreas',
  'immune_inflammatory',
  'generic_membrane',
]);

const VALID_ACTION_TYPES = new Set<ActionType>([
  'antagonist',
  'agonist',
  'enzyme_inhibitor',
  'transporter_inhibitor',
  'ion_channel_blocker',
  'dna_protein_inhibitor',
  'modulator',
]);

const VALID_NODE_KINDS = new Set<SceneNodeKind>([
  'drug',
  'receptor_gpcr',
  'receptor_ion',
  'receptor_nuclear',
  'enzyme',
  'transporter',
  'ion',
  'messenger',
  'neurotransmitter',
  'organelle',
  'cell',
  'dna_rna',
  'mediator',
  'effect_meter',
]);

const VALID_NODE_STATES = new Set<SceneNodeState>([
  'normal',
  'hyperactive',
  'blocked',
  'activated',
  'inhibited',
  'damaged',
  'restored',
  'entering',
  'elevated',
  'reduced',
]);

const VALID_EDGE_KINDS = new Set<SceneEdgeKind>([
  'activate',
  'inhibit',
  'transport',
  'release',
  'bind',
  'convert',
  'diffusion',
  'feedback',
  'adr_branch',
]);

const layeredTextSchema = {
  type: 'object',
  properties: {
    simple: { type: 'string' },
    bpharm: { type: 'string' },
    advanced: { type: 'string' },
  },
  required: ['simple', 'bpharm', 'advanced'],
};

async function generateDrugProfileJson(drugName: string, brief: string) {
  const ai = getAiClient();
  const schema = {
    type: 'object',
    properties: {
      genericName: { type: 'string' },
      brandNames: { type: 'array', items: { type: 'string' } },
      synonyms: { type: 'array', items: { type: 'string' } },
      drugClass: { type: 'string' },
      category: {
        type: 'string',
        enum: [
          'Cardiovascular',
          'Renal',
          'Analgesics & NSAIDs',
          'Respiratory',
          'Gastrointestinal',
          'CNS & Autonomic',
          'Endocrine',
          'Antimicrobials',
          'Hematology',
          'Oncology & Immune',
        ],
      },
      pharmacologicalClassification: { type: 'string' },
      chemicalClass: { type: 'string' },
      primaryTarget: { type: 'string' },
      targetOrgan: { type: 'string' },
      actionType: { type: 'string', enum: Array.from(VALID_ACTION_TYPES) },
      stageTemplate: { type: 'string', enum: Array.from(VALID_STAGE_TEMPLATES) },
      evidenceStatus: { type: 'string', enum: ['established', 'partially_established', 'proposed'] },
      summary: { type: 'string' },
      profileData: {
        type: 'object',
        properties: {
          moaSummary: layeredTextSchema,
          molecularTargetDetail: { type: 'string' },
          bindingType: { type: 'string' },
          physiologicalChanges: { type: 'array', items: { type: 'string' } },
          finalTherapeuticEffect: { type: 'string' },
          establishedVsProposed: {
            type: 'object',
            properties: {
              established: { type: 'array', items: { type: 'string' } },
              proposedOrUncertain: { type: 'array', items: { type: 'string' } },
            },
            required: ['established', 'proposedOrUncertain'],
          },
          flowchart: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                stage: { type: 'string', enum: ['input', 'target', 'signaling', 'physiology', 'effect', 'adr'] },
                title: { type: 'string' },
                detail: { type: 'string' },
                sceneNumber: { type: 'integer' },
                nextIds: { type: 'array', items: { type: 'string' } },
              },
              required: ['id', 'stage', 'title', 'detail', 'sceneNumber', 'nextIds'],
            },
          },
          therapeuticUses: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                indication: { type: 'string' },
                status: { type: 'string', enum: ['Approved', 'Clinical Use', 'Adjunct', 'First-Line'] },
                mechanismLink: { type: 'string' },
                clinicalOutcome: { type: 'string' },
              },
              required: ['indication', 'status', 'mechanismLink', 'clinicalOutcome'],
            },
          },
          adverseReactions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                severity: { type: 'string', enum: ['High Alert', 'Moderate', 'Common'] },
                frequency: { type: 'string' },
                organSystem: { type: 'string' },
                whyItOccurs: { type: 'string' },
                mechanism: { type: 'string' },
                warning: { type: 'string' },
                hasDedicatedAnimation: { type: 'boolean' },
              },
              required: ['id', 'name', 'severity', 'organSystem', 'whyItOccurs', 'mechanism', 'warning'],
            },
          },
          contraindications: { type: 'array', items: { type: 'string' } },
          precautions: { type: 'array', items: { type: 'string' } },
          interactions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                interactingDrug: { type: 'string' },
                severity: { type: 'string', enum: ['Major', 'Moderate', 'Minor'] },
                mechanism: { type: 'string' },
                effect: { type: 'string' },
                management: { type: 'string' },
              },
              required: ['interactingDrug', 'severity', 'mechanism', 'effect', 'management'],
            },
          },
          monitoring: { type: 'array', items: { type: 'string' } },
          pharmacokinetics: {
            type: 'object',
            properties: {
              routes: { type: 'array', items: { type: 'string' } },
              absorption: { type: 'string' },
              bioavailability: { type: 'string' },
              onset: { type: 'string' },
              peak: { type: 'string' },
              distribution: { type: 'string' },
              proteinBinding: { type: 'string' },
              metabolism: { type: 'string' },
              excretion: { type: 'string' },
              halfLife: { type: 'string' },
              duration: { type: 'string' },
              clinicalNote: { type: 'string' },
              curveShape: {
                type: 'object',
                properties: {
                  tPeakRatio: { type: 'number' },
                  tHalfRatio: { type: 'number' },
                  mecRatio: { type: 'number' },
                  mtcRatio: { type: 'number' },
                  peakRatio: { type: 'number' },
                  labelXMax: { type: 'string' },
                },
                required: ['tPeakRatio', 'tHalfRatio', 'mecRatio', 'mtcRatio', 'peakRatio', 'labelXMax'],
              },
            },
            required: [
              'routes',
              'absorption',
              'bioavailability',
              'onset',
              'peak',
              'distribution',
              'proteinBinding',
              'metabolism',
              'excretion',
              'halfLife',
              'duration',
              'curveShape',
            ],
          },
          examKit: {
            type: 'object',
            properties: {
              highYieldPoints: { type: 'array', items: { type: 'string' } },
              twoMark: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { question: { type: 'string' }, answer: { type: 'string' } },
                  required: ['question', 'answer'],
                },
              },
              fiveMark: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    answer: { type: 'string' },
                    keyPoints: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['question', 'answer'],
                },
              },
              tenMark: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { question: { type: 'string' }, answer: { type: 'string' } },
                  required: ['question', 'answer'],
                },
              },
              mnemonics: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    acronym: { type: 'string' },
                    breakdown: { type: 'string' },
                  },
                  required: ['title', 'acronym', 'breakdown'],
                },
              },
              flashcards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    topic: { type: 'string' },
                    front: { type: 'string' },
                    back: { type: 'string' },
                  },
                  required: ['id', 'topic', 'front', 'back'],
                },
              },
              mcqs: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    difficulty: { type: 'string', enum: ['Recall', 'Application', 'Exam'] },
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                  },
                  required: ['id', 'difficulty', 'question', 'options', 'correctIndex', 'explanation'],
                },
              },
              viva: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { question: { type: 'string' }, answer: { type: 'string' } },
                  required: ['question', 'answer'],
                },
              },
            },
            required: ['highYieldPoints', 'twoMark', 'fiveMark', 'tenMark', 'mnemonics', 'flashcards', 'mcqs', 'viva'],
          },
          references: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                source: { type: 'string' },
                type: {
                  type: 'string',
                  enum: ['FDA / Label', 'WHO', 'PubMed / Literature', 'Textbook / Monograph', 'Web Source'],
                },
              },
              required: ['title', 'source', 'type'],
            },
          },
          uncertaintyFlags: { type: 'array', items: { type: 'string' } },
        },
        required: [
          'moaSummary',
          'molecularTargetDetail',
          'bindingType',
          'physiologicalChanges',
          'finalTherapeuticEffect',
          'establishedVsProposed',
          'flowchart',
          'therapeuticUses',
          'adverseReactions',
          'contraindications',
          'precautions',
          'interactions',
          'monitoring',
          'pharmacokinetics',
          'examKit',
          'references',
          'uncertaintyFlags',
        ],
      },
    },
    required: [
      'genericName',
      'brandNames',
      'synonyms',
      'drugClass',
      'category',
      'pharmacologicalClassification',
      'chemicalClass',
      'primaryTarget',
      'targetOrgan',
      'actionType',
      'stageTemplate',
      'evidenceStatus',
      'summary',
      'profileData',
    ],
  };

  const interaction = await runWithModelFallback((model) =>
    ai.interactions.create({
      model,
      input: `Generate the complete verified pharmacology learning module JSON for "${drugName}".\n\nVerified reference brief:\n${brief}`,
      system_instruction: [
        'You are a senior pharmacology professor authoring textbook-accurate educational content for pharmacy (B.Pharm/PharmD) and medical students.',
        'Rely strictly on established pharmacology and the provided verified brief. Never fabricate receptors, targets, or trial numbers. If an exact PK value or mechanism is incomplete/uncertain, state it plainly and list it in uncertaintyFlags.',
        'Give exact counts: 5-6 flowchart nodes (connected with valid nextIds), 4-5 therapeutic uses, 5-6 ADRs (use IDs "adr-1", "adr-2", ... and mark "adr-1" and "adr-2" hasDedicatedAnimation: true), 3-4 major interactions, 5 high-yield points, 2 two-mark QAs, 1 five-mark QA, 1 ten-mark QA, 1-2 mnemonics, 4 flashcards, 3 MCQs (exactly 4 options each), 2 viva QAs, and 2-3 standard textbook/monograph references (do NOT invent URLs; omit URLs here).',
        'Keep prose crisp, scientifically accurate, and strictly educational (no personalized treatment recommendations).',
      ].join(' '),
      generation_config: genConfigFor(model),
      response_format: { type: 'text', mime_type: 'application/json', schema },
      store: false,
    }),
  );

  return parseJsonOutput<Omit<DrugRecord, 'slug' | 'isFeatured' | 'storyboardData'>>(
    interaction.output_text,
    `${drugName} profile`,
  );
}

const sceneSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    sceneNumber: { type: 'integer' },
    key: {
      type: 'string',
      enum: [
        'normal_physiology',
        'pathophysiology',
        'drug_administration',
        'drug_target_interaction',
        'molecular_mechanism',
        'pharmacological_effect',
        'adr_overview',
        'adr_detail',
      ],
    },
    shortLabel: { type: 'string' },
    title: { type: 'string' },
    location: { type: 'string' },
    stageTemplate: { type: 'string', enum: Array.from(VALID_STAGE_TEMPLATES) },
    compartments: {
      type: 'object',
      properties: {
        topLabel: { type: 'string' },
        middleLabel: { type: 'string' },
        bottomLabel: { type: 'string' },
      },
      required: ['topLabel', 'bottomLabel'],
    },
    durationSec: { type: 'number' },
    narration: layeredTextSchema,
    subtitle: { type: 'string' },
    keySteps: { type: 'array', items: { type: 'string' } },
    evidenceNote: { type: 'string' },
    relatedAdrId: { type: 'string' },
    ligandDocked: { type: 'boolean' },
    receptorState3d: {
      type: 'string',
      enum: ['resting', 'hyperactive', 'blocked', 'activated', 'inhibited', 'off_target'],
    },
    nodes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          sublabel: { type: 'string' },
          kind: { type: 'string', enum: Array.from(VALID_NODE_KINDS) },
          x: { type: 'number' },
          y: { type: 'number' },
          state: { type: 'string', enum: Array.from(VALID_NODE_STATES) },
          colorHint: { type: 'string', enum: ['cobalt', 'cyan', 'emerald', 'amber', 'rose', 'slate'] },
          compartment: { type: 'string' },
          role: { type: 'string' },
          mechanismDetail: { type: 'string' },
          valueText: { type: 'string' },
        },
        required: ['id', 'label', 'kind', 'x', 'y', 'state', 'role', 'mechanismDetail'],
      },
    },
    edges: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          from: { type: 'string' },
          to: { type: 'string' },
          kind: { type: 'string', enum: Array.from(VALID_EDGE_KINDS) },
          label: { type: 'string' },
          active: { type: 'boolean' },
          intensity: { type: 'string', enum: ['low', 'medium', 'high'] },
          curve: { type: 'number' },
          stepIndex: { type: 'integer' },
        },
        required: ['id', 'from', 'to', 'kind', 'active'],
      },
    },
  },
  required: [
    'id',
    'sceneNumber',
    'key',
    'shortLabel',
    'title',
    'location',
    'stageTemplate',
    'compartments',
    'durationSec',
    'narration',
    'subtitle',
    'keySteps',
    'evidenceNote',
    'nodes',
    'edges',
  ],
};

async function generateStoryboardJson(drugName: string, brief: string): Promise<StoryboardPayload> {
  const ai = getAiClient();
  const schema = {
    type: 'object',
    properties: {
      threeD: {
        type: 'object',
        properties: {
          architecture: {
            type: 'string',
            enum: ['gpcr_7tm', 'transporter_pore', 'enzyme_dimer', 'ion_channel', 'pump_atpase', 'ribosome_dna'],
          },
          targetLabel: { type: 'string' },
          ligandLabel: { type: 'string' },
          bindingSiteLabel: { type: 'string' },
          membranePresent: { type: 'boolean' },
          ionLabels: { type: 'array', items: { type: 'string' } },
          primaryHex: { type: 'string' },
          ligandHex: { type: 'string' },
          offTargetNote: { type: 'string' },
        },
        required: [
          'architecture',
          'targetLabel',
          'ligandLabel',
          'bindingSiteLabel',
          'membranePresent',
          'ionLabels',
          'primaryHex',
          'ligandHex',
          'offTargetNote',
        ],
      },
      scenes: { type: 'array', items: sceneSchema },
      adrScenes: { type: 'array', items: sceneSchema },
    },
    required: ['threeD', 'scenes', 'adrScenes'],
  };

  const interaction = await runWithModelFallback((model) =>
    ai.interactions.create({
      model,
      input: `Generate the interactive 7-scene MOA animation storyboard PLUS 2 dedicated ADR animation scenes for "${drugName}".\n\nVerified reference brief:\n${brief}`,
      system_instruction: [
        'You are a scientific medical animator authoring a dynamic SVG/3D mechanism-of-action storyboard.',
        'Generate EXACTLY 7 core scenes in `scenes` numbered 1..7 with keys in exact order: 1 normal_physiology ("Normal"), 2 pathophysiology ("Disease"), 3 drug_administration ("Delivery"), 4 drug_target_interaction ("Binding"), 5 molecular_mechanism ("Mechanism"), 6 pharmacological_effect ("Effect"), 7 adr_overview ("ADRs").',
        'Generate 2 dedicated ADR animations in `adrScenes` numbered 8 and 9 with key "adr_detail", shortLabel "ADR: <short name>", and relatedAdrId "adr-1" and "adr-2" explaining the two most clinically important adverse reactions mechanistically.',
        'Spatial layout rules (CRITICAL — prevent overlapping!):',
        '- Stage is a 100×100 coordinate space. Keep x in 16..84 and y in 18..82.',
        '- Place 4 to 6 nodes per scene with generous horizontal spacing (>= 20 units apart) and vertical tiering: extracellular/lumen nodes at y=18..24, membrane receptors/channels/transporters/enzymes at y=47..53, intracellular/downstream/outcome nodes at y=74..82.',
        '- Every edge.from and edge.to MUST strictly equal an existing node.id in that same scene. Include 3-6 edges per scene.',
        '- Set ligandDocked: false for scenes 1-3, true for scenes 4-9.',
        '- Use crisp short node labels (<= 20 chars) and rich mechanismDetail text for click inspection.',
        '- Provide 3-4 concise keySteps per scene and clear simple, bpharm, and advanced narration scripts.',
        '- Use calibrated hex colors for threeD (primaryHex like "#2563EB" or "#0284C7", ligandHex "#06B6D4").',
        'If exact molecular binding is uncertain/proposed, build a scientifically grounded schematic clearly labeled in evidenceNote.',
      ].join(' '),
      generation_config: genConfigFor(model),
      response_format: { type: 'text', mime_type: 'application/json', schema },
      store: false,
    }),
  );

  return parseJsonOutput<StoryboardPayload>(interaction.output_text, `${drugName} storyboard`);
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return (min + max) / 2;
  return Math.max(min, Math.min(max, n));
}

function normalizeScene(raw: StoryboardScene, fallbackNum: number, fallbackTemplate: StageTemplate): StoryboardScene {
  const seen = new Set<string>();
  const nodes = (raw.nodes ?? []).slice(0, 9).map((n, idx) => {
    let id = String(n.id || `n${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '');
    if (!id || seen.has(id)) id = `n${idx + 1}_${fallbackNum}`;
    seen.add(id);
    return {
      ...n,
      id,
      label: String(n.label || 'Molecule').slice(0, 32),
      sublabel: n.sublabel ? String(n.sublabel).slice(0, 32) : undefined,
      kind: VALID_NODE_KINDS.has(n.kind) ? n.kind : 'messenger',
      state: VALID_NODE_STATES.has(n.state) ? n.state : 'normal',
      x: clamp(Number(n.x), 14, 86),
      y: clamp(Number(n.y), 16, 84),
      role: String(n.role || 'Molecular component'),
      mechanismDetail: String(n.mechanismDetail || 'Participates in this pharmacological step.'),
    };
  });

  // Gentle overlap repulsion so AI-generated nodes stay readable
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.hypot(dx * 0.8, dy * 1.4);
        if (dist < 19) {
          const angle = Math.atan2(dy || 0.1, dx || 0.5);
          const push = (19 - dist) * 0.35;
          nodes[i].x = clamp(nodes[i].x - Math.cos(angle) * push * 1.2, 13, 87);
          nodes[i].y = clamp(nodes[i].y - Math.sin(angle) * push * 0.7, 16, 84);
          nodes[j].x = clamp(nodes[j].x + Math.cos(angle) * push * 1.2, 13, 87);
          nodes[j].y = clamp(nodes[j].y + Math.sin(angle) * push * 0.7, 16, 84);
        }
      }
    }
  }

  const nodeIds = new Set(nodes.map((n) => n.id));
  const edges = (raw.edges ?? [])
    .filter((e) => nodeIds.has(String(e.from)) && nodeIds.has(String(e.to)) && e.from !== e.to)
    .slice(0, 12)
    .map((e, idx) => ({
      ...e,
      id: String(e.id || `e${idx + 1}_${fallbackNum}`),
      kind: VALID_EDGE_KINDS.has(e.kind) ? e.kind : 'activate',
      active: Boolean(e.active),
      intensity: (['low', 'medium', 'high'].includes(String(e.intensity)) ? e.intensity : 'medium') as
        | 'low'
        | 'medium'
        | 'high',
      curve: typeof e.curve === 'number' ? clamp(e.curve, -0.6, 0.6) : 0,
      stepIndex: typeof e.stepIndex === 'number' ? Math.max(0, Math.min(5, e.stepIndex)) : 0,
    }));

  return {
    ...raw,
    id: String(raw.id || `scene-${fallbackNum}`),
    sceneNumber: Number(raw.sceneNumber) || fallbackNum,
    shortLabel: String(raw.shortLabel || `Scene ${fallbackNum}`).slice(0, 22),
    title: String(raw.title || `Scene ${fallbackNum}`),
    location: String(raw.location || 'Target tissue'),
    stageTemplate: VALID_STAGE_TEMPLATES.has(raw.stageTemplate) ? raw.stageTemplate : fallbackTemplate,
    compartments: {
      topLabel: raw.compartments?.topLabel || 'Extracellular / Luminal',
      middleLabel: raw.compartments?.middleLabel || 'Cell Membrane / Active Site',
      bottomLabel: raw.compartments?.bottomLabel || 'Intracellular / Downstream',
    },
    durationSec: clamp(Number(raw.durationSec || 6.5), 4.5, 11),
    narration: {
      simple: raw.narration?.simple || raw.subtitle || '',
      bpharm: raw.narration?.bpharm || raw.narration?.simple || '',
      advanced: raw.narration?.advanced || raw.narration?.bpharm || '',
    },
    subtitle: String(raw.subtitle || raw.narration?.simple || ''),
    keySteps: (raw.keySteps ?? []).filter(Boolean).slice(0, 5),
    evidenceNote: String(raw.evidenceNote || 'Schematic grounded in pharmacology references.'),
    ligandDocked: typeof raw.ligandDocked === 'boolean' ? raw.ligandDocked : fallbackNum >= 4,
    receptorState3d: raw.receptorState3d || (fallbackNum <= 1 ? 'resting' : fallbackNum === 2 ? 'hyperactive' : fallbackNum >= 7 ? 'off_target' : 'blocked'),
    nodes,
    edges,
  };
}

export async function generateFullDrugModule(drugName: string): Promise<DrugRecord> {
  const brief = await gatherGroundedDrugBrief(drugName);
  const [profilePart, storyboardPart] = await Promise.all([
    generateDrugProfileJson(drugName, brief.notes),
    generateStoryboardJson(drugName, brief.notes),
  ]);

  const stageTemplate: StageTemplate = VALID_STAGE_TEMPLATES.has(profilePart.stageTemplate)
    ? profilePart.stageTemplate
    : 'generic_membrane';

  const coreScenes = (storyboardPart.scenes ?? [])
    .slice(0, 7)
    .map((s, idx) => normalizeScene(s, idx + 1, stageTemplate));
  const adrScenes = (storyboardPart.adrScenes ?? [])
    .slice(0, 3)
    .map((s, idx) => normalizeScene({ ...s, key: 'adr_detail' }, 8 + idx, stageTemplate));

  const textbookRefs: ReferenceItem[] = (profilePart.profileData.references ?? []).map((r) => ({
    title: r.title,
    source: r.source,
    type: r.type,
    url: sanitizeExternalUrl((r as ReferenceItem).url),
  }));

  const mergedRefs: ReferenceItem[] = [...brief.citations, ...textbookRefs].slice(0, 10);

  const flowIds = new Set((profilePart.profileData.flowchart ?? []).map((f) => f.id));
  const sanitizedFlow = (profilePart.profileData.flowchart ?? []).map((f) => ({
    ...f,
    nextIds: (f.nextIds ?? []).filter((id) => flowIds.has(id)),
    sceneNumber: clamp(Number(f.sceneNumber || 4), 1, 7),
  }));

  const adrs = (profilePart.profileData.adverseReactions ?? []).map((a, idx) => {
    const id = a.id || `adr-${idx + 1}`;
    const hasAnim = adrScenes.some((s) => s.relatedAdrId === id);
    return { ...a, id, hasDedicatedAnimation: hasAnim || Boolean(a.hasDedicatedAnimation && idx < adrScenes.length) };
  });

  // Link ADR scenes to matching ADR IDs cleanly
  adrScenes.forEach((scene, idx) => {
    if (!scene.relatedAdrId || !adrs.some((a) => a.id === scene.relatedAdrId)) {
      if (adrs[idx]) {
        scene.relatedAdrId = adrs[idx].id;
        adrs[idx].hasDedicatedAnimation = true;
      }
    }
  });

  const pk = profilePart.profileData.pharmacokinetics;
  const profileData: DrugProfilePayload = {
    ...profilePart.profileData,
    flowchart: sanitizedFlow,
    adverseReactions: adrs,
    pharmacokinetics: {
      ...pk,
      curveShape: {
        tPeakRatio: clamp(Number(pk?.curveShape?.tPeakRatio ?? 0.2), 0.08, 0.55),
        tHalfRatio: clamp(Number(pk?.curveShape?.tHalfRatio ?? 0.4), 0.15, 0.85),
        mecRatio: clamp(Number(pk?.curveShape?.mecRatio ?? 0.24), 0.15, 0.45),
        mtcRatio: clamp(Number(pk?.curveShape?.mtcRatio ?? 0.82), 0.7, 0.94),
        peakRatio: clamp(Number(pk?.curveShape?.peakRatio ?? 0.66), 0.5, 0.8),
        labelXMax: String(pk?.curveShape?.labelXMax || '24 hr'),
      },
    },
    references: mergedRefs,
    disclaimer: MEDICAL_DISCLAIMER,
  };

  const validHex = (v: string | undefined, fb: string) =>
    v && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fb;

  const storyboardData: StoryboardPayload = {
    threeD: {
      architecture: storyboardPart.threeD?.architecture || 'gpcr_7tm',
      targetLabel: storyboardPart.threeD?.targetLabel || profilePart.primaryTarget,
      ligandLabel: storyboardPart.threeD?.ligandLabel || profilePart.genericName,
      bindingSiteLabel: storyboardPart.threeD?.bindingSiteLabel || 'Active Binding Site',
      membranePresent: Boolean(storyboardPart.threeD?.membranePresent ?? true),
      ionLabels: (storyboardPart.threeD?.ionLabels ?? ['Na⁺', 'Ca²⁺']).slice(0, 3),
      primaryHex: validHex(storyboardPart.threeD?.primaryHex, '#2563EB'),
      ligandHex: validHex(storyboardPart.threeD?.ligandHex, '#06B6D4'),
      offTargetNote: storyboardPart.threeD?.offTargetNote || 'Off-target or exaggerated on-target effects explain key ADRs.',
    },
    scenes: coreScenes,
    adrScenes,
  };

  const genericName = profilePart.genericName?.trim() || drugName.trim();
  return {
    slug: slugifyDrug(genericName),
    genericName,
    brandNames: (profilePart.brandNames ?? []).slice(0, 8),
    synonyms: (profilePart.synonyms ?? []).slice(0, 8),
    drugClass: profilePart.drugClass || 'Medication',
    category: profilePart.category || 'Cardiovascular',
    pharmacologicalClassification: profilePart.pharmacologicalClassification || profilePart.drugClass,
    chemicalClass: profilePart.chemicalClass || 'Not specified',
    primaryTarget: profilePart.primaryTarget || 'See MOA',
    targetOrgan: profilePart.targetOrgan || 'Systemic',
    actionType: VALID_ACTION_TYPES.has(profilePart.actionType) ? profilePart.actionType : 'modulator',
    stageTemplate,
    evidenceStatus: (['established', 'partially_established', 'proposed'].includes(profilePart.evidenceStatus)
      ? profilePart.evidenceStatus
      : 'established') as EvidenceStatus,
    summary: profilePart.summary || '',
    isFeatured: false,
    isSeeded: false,
    profileData,
    storyboardData,
  };
}

export async function generateDrugComparison(drugA: string, drugB: string): Promise<DrugComparisonPayload> {
  const ai = getAiClient();
  const schema = {
    type: 'object',
    properties: {
      drugA: { type: 'string' },
      drugB: { type: 'string' },
      overview: { type: 'string' },
      rows: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            criterion: { type: 'string' },
            drugAValue: { type: 'string' },
            drugBValue: { type: 'string' },
            clinicalNote: { type: 'string' },
          },
          required: ['criterion', 'drugAValue', 'drugBValue', 'clinicalNote'],
        },
      },
      keyDifferences: { type: 'array', items: { type: 'string' } },
      examTakeaways: { type: 'array', items: { type: 'string' } },
      whenPreferred: {
        type: 'object',
        properties: {
          drugA: { type: 'array', items: { type: 'string' } },
          drugB: { type: 'array', items: { type: 'string' } },
        },
        required: ['drugA', 'drugB'],
      },
    },
    required: ['drugA', 'drugB', 'overview', 'rows', 'keyDifferences', 'examTakeaways', 'whenPreferred'],
  };

  const interaction = await runWithModelFallback((model) =>
    ai.interactions.create({
      model,
      input: `Compare "${drugA}" and "${drugB}" for pharmacy and medical students. Include 9–10 rows covering: Drug Class, Primary Molecular Target, Mechanism of Action, Selectivity / Reversibility, Site / Organ of Action, Key Pharmacokinetics (Bioavailability / t½ / Metabolism), Major Therapeutic Uses, Signature Adverse Effects, Key Contraindications, and Major Drug Interactions.`,
      system_instruction:
        'You are a pharmacology professor creating an accurate, exam-ready side-by-side comparison. Use established clinical pharmacology only; never fabricate differences or give individualized patient prescribing advice.',
      generation_config: genConfigFor(model),
      response_format: { type: 'text', mime_type: 'application/json', schema },
      store: false,
    }),
  );

  const parsed = parseJsonOutput<Omit<DrugComparisonPayload, 'disclaimer'>>(
    interaction.output_text,
    'drug comparison',
  );
  return { ...parsed, disclaimer: MEDICAL_DISCLAIMER };
}

export function buildTutorSystemInstruction(drug: DrugRecord | null, level: ExplanationLevel): string {
  const levelGuide =
    level === 'simple'
      ? 'Explain using clear, beginner-friendly language and helpful everyday analogies. Keep sentences approachable and define jargon.'
      : level === 'advanced'
        ? 'Explain at an advanced molecular/clinical pharmacology depth (specific receptor subtypes, G-protein/channel isoforms, structural residues, kinetic order, and nuanced evidence distinctions).'
        : 'Explain at a B.Pharm / MBBS exam-ready level: structured headings, bulleted pathways, arrows (→) for flowcharts, exact receptor/enzyme names, and high-yield exam takeaways.';

  const base = [
    'You are the PharmaMotion AI Pharmacology Tutor assisting pharmacy and medical students.',
    levelGuide,
    'Strict accuracy & safety rules:',
    '- Educational only. Never diagnose a person, recommend personal doses, or advise starting/stopping/changing a patient’s medication.',
    '- Write ions, formulas, and receptors with clean plain Unicode (e.g., Na⁺/K⁺/2Cl⁻, Ca²⁺, H⁺, β₁, β₂, H₂O, CO₂) — never use LaTeX or $...$ math delimiters.',
    '- Never invent drug targets, receptors, or mechanisms. Clearly label established vs. proposed/uncertain mechanisms.',
    '- Format cleanly with GitHub-flavored Markdown (headings, bullet lists, tables for comparisons, ASCII/arrow flowcharts using → when requested). Do NOT emit raw HTML.',
  ];

  if (drug) {
    const context = {
      genericName: drug.genericName,
      brandNames: drug.brandNames,
      drugClass: drug.drugClass,
      classification: drug.pharmacologicalClassification,
      primaryTarget: drug.primaryTarget,
      targetOrgan: drug.targetOrgan,
      bindingType: drug.profileData.bindingType,
      moaBpharm: drug.profileData.moaSummary.bpharm,
      uses: drug.profileData.therapeuticUses.map((u) => `${u.indication}: ${u.mechanismLink}`),
      adrs: drug.profileData.adverseReactions.map((a) => `${a.name} (${a.severity}): ${a.mechanism}`),
      contraindications: drug.profileData.contraindications,
      pk: {
        bioavailability: drug.profileData.pharmacokinetics.bioavailability,
        halfLife: drug.profileData.pharmacokinetics.halfLife,
        metabolism: drug.profileData.pharmacokinetics.metabolism,
        excretion: drug.profileData.pharmacokinetics.excretion,
      },
      establishedVsProposed: drug.profileData.establishedVsProposed,
    };
    base.push(`Active drug context (anchor your response to this verified profile):\n${JSON.stringify(context)}`);
  } else {
    base.push('No single drug is locked; answer general pharmacology questions accurately across classes and receptors.');
  }

  return base.join('\n\n');
}

export async function createTutorStream(params: {
  drug: DrugRecord | null;
  level: ExplanationLevel;
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  verifiedPreviousInteractionId?: string | null;
  isAuthenticated: boolean;
}) {
  const ai = getAiClient();
  const systemInstruction = buildTutorSystemInstruction(params.drug, params.level);

  const buildStatelessInput = () => {
    const turns = params.history.slice(-10).map((m) =>
      m.role === 'user'
        ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.content }] }
        : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.content }] },
    );
    turns.push({ type: 'user_input' as const, content: [{ type: 'text' as const, text: params.message }] });
    return turns;
  };

  return runWithModelFallback(async (model) => {
    if (params.isAuthenticated && params.verifiedPreviousInteractionId && model === MODEL) {
      try {
        return await ai.interactions.create({
          model,
          input: params.message,
          previous_interaction_id: params.verifiedPreviousInteractionId,
          system_instruction: systemInstruction,
          generation_config: genConfigFor(model),
          stream: true,
        });
      } catch (err) {
        if (isRateLimitError(err)) throw err;
        const { status } = extractErrorDetails(err);
        if (status !== 400 && status !== 404) throw err;
        // Stored interaction expired (e.g., free-tier 1-day TTL); fall back to replay
      }
    }

    return ai.interactions.create({
      model,
      input: params.history.length > 0 ? buildStatelessInput() : params.message,
      system_instruction: systemInstruction,
      generation_config: genConfigFor(model),
      stream: true,
      store: params.isAuthenticated && model === MODEL ? undefined : false,
    });
  });
}
