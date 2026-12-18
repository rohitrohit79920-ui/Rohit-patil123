export type ExplanationLevel = 'simple' | 'bpharm' | 'advanced';

export type ActionType =
  | 'antagonist'
  | 'agonist'
  | 'enzyme_inhibitor'
  | 'transporter_inhibitor'
  | 'ion_channel_blocker'
  | 'dna_protein_inhibitor'
  | 'modulator';

export type EvidenceStatus = 'established' | 'partially_established' | 'proposed';

export type StageTemplate =
  | 'nephron'
  | 'cardiac_gpcr'
  | 'enzyme_pathway'
  | 'airway_smooth_muscle'
  | 'synapse_neuron'
  | 'gastric_parietal'
  | 'hepatic_metabolic'
  | 'vascular_endothelium'
  | 'microbial_cell'
  | 'endocrine_pancreas'
  | 'immune_inflammatory'
  | 'generic_membrane';

export type SceneNodeKind =
  | 'drug'
  | 'receptor_gpcr'
  | 'receptor_ion'
  | 'receptor_nuclear'
  | 'enzyme'
  | 'transporter'
  | 'ion'
  | 'messenger'
  | 'neurotransmitter'
  | 'organelle'
  | 'cell'
  | 'dna_rna'
  | 'mediator'
  | 'effect_meter';

export type SceneNodeState =
  | 'normal'
  | 'hyperactive'
  | 'blocked'
  | 'activated'
  | 'inhibited'
  | 'damaged'
  | 'restored'
  | 'entering'
  | 'elevated'
  | 'reduced';

export type SceneEdgeKind =
  | 'activate'
  | 'inhibit'
  | 'transport'
  | 'release'
  | 'bind'
  | 'convert'
  | 'diffusion'
  | 'feedback'
  | 'adr_branch';

export interface LayeredText {
  simple: string;
  bpharm: string;
  advanced: string;
}

export interface SceneNode {
  id: string;
  label: string;
  sublabel?: string;
  kind: SceneNodeKind;
  x: number; // 0..100 percentage of stage width (viewBox 1000x540)
  y: number; // 0..100 percentage of stage height
  state: SceneNodeState;
  colorHint?: 'cobalt' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate';
  compartment?: string;
  role: string;
  mechanismDetail: string;
  valueText?: string; // e.g. "↓ 45%", "1 Na⁺ : 1 K⁺ : 2 Cl⁻", "pH 1.5 → 4.8"
}

export interface SceneEdge {
  id: string;
  from: string;
  to: string;
  kind: SceneEdgeKind;
  label?: string;
  active: boolean;
  intensity?: 'low' | 'medium' | 'high';
  curve?: number; // -1 to 1 perpendicular offset factor
  stepIndex?: number; // optional beat highlight index
}

export interface StoryboardScene {
  id: string;
  sceneNumber: number; // 1..7 for core scenes, 8+ for dedicated ADR scenes
  key:
    | 'normal_physiology'
    | 'pathophysiology'
    | 'drug_administration'
    | 'drug_target_interaction'
    | 'molecular_mechanism'
    | 'pharmacological_effect'
    | 'adr_overview'
    | 'adr_detail';
  shortLabel: string;
  title: string;
  location: string;
  stageTemplate: StageTemplate;
  compartments: {
    topLabel: string;
    middleLabel?: string;
    bottomLabel: string;
  };
  durationSec: number;
  narration: LayeredText;
  subtitle: string;
  keySteps: string[];
  evidenceNote: string;
  relatedAdrId?: string;
  ligandDocked?: boolean; // drives 3D view
  receptorState3d?: 'resting' | 'hyperactive' | 'blocked' | 'activated' | 'inhibited' | 'off_target';
  nodes: SceneNode[];
  edges: SceneEdge[];
}

export interface ThreeDConfig {
  architecture: 'gpcr_7tm' | 'transporter_pore' | 'enzyme_dimer' | 'ion_channel' | 'pump_atpase' | 'ribosome_dna';
  targetLabel: string;
  ligandLabel: string;
  bindingSiteLabel: string;
  membranePresent: boolean;
  ionLabels: string[];
  primaryHex: string;
  ligandHex: string;
  offTargetNote: string;
}

export interface StoryboardPayload {
  threeD: ThreeDConfig;
  scenes: StoryboardScene[];
  adrScenes: StoryboardScene[];
}

export interface FlowchartNode {
  id: string;
  stage: 'input' | 'target' | 'signaling' | 'physiology' | 'effect' | 'adr';
  title: string;
  detail: string;
  sceneNumber: number;
  nextIds: string[];
  edgeLabels?: Record<string, string>;
}

export interface TherapeuticUseItem {
  indication: string;
  status: 'Approved' | 'Clinical Use' | 'Adjunct' | 'First-Line';
  mechanismLink: string;
  clinicalOutcome: string;
}

export interface AdrItem {
  id: string;
  name: string;
  severity: 'High Alert' | 'Moderate' | 'Common';
  frequency?: string;
  organSystem: string;
  whyItOccurs: string;
  mechanism: string;
  warning: string;
  hasDedicatedAnimation?: boolean;
}

export interface DrugInteractionItem {
  interactingDrug: string;
  severity: 'Major' | 'Moderate' | 'Minor';
  mechanism: string;
  effect: string;
  management: string;
}

export interface PharmacokineticsData {
  routes: string[];
  absorption: string;
  bioavailability: string;
  onset: string;
  peak: string;
  distribution: string;
  proteinBinding: string;
  metabolism: string;
  excretion: string;
  halfLife: string;
  duration: string;
  clinicalNote?: string;
  curveShape: {
    tPeakRatio: number; // 0.08..0.55 relative schematic peak position
    tHalfRatio: number; // 0.15..0.85 schematic decay rate
    mecRatio: number; // 0.15..0.45 minimum effective level line
    mtcRatio: number; // 0.72..0.95 minimum toxic level line
    peakRatio: number; // 0.55..0.82 peak height
    labelXMax: string; // e.g. "12 hr" or "24 hr"
  };
}

export interface ExamAnswerItem {
  question: string;
  answer: string;
  keyPoints?: string[];
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  topic: string;
}

export interface McqItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: 'Recall' | 'Application' | 'Exam';
}

export interface VivaItem {
  question: string;
  answer: string;
}

export interface ReferenceItem {
  title: string;
  source: string;
  type: 'FDA / Label' | 'WHO' | 'PubMed / Literature' | 'Textbook / Monograph' | 'Web Source';
  url?: string;
  note?: string;
}

export interface DrugProfilePayload {
  moaSummary: LayeredText;
  molecularTargetDetail: string;
  bindingType: string;
  physiologicalChanges: string[];
  finalTherapeuticEffect: string;
  establishedVsProposed: {
    established: string[];
    proposedOrUncertain: string[];
  };
  flowchart: FlowchartNode[];
  therapeuticUses: TherapeuticUseItem[];
  adverseReactions: AdrItem[];
  contraindications: string[];
  precautions: string[];
  interactions: DrugInteractionItem[];
  monitoring: string[];
  pharmacokinetics: PharmacokineticsData;
  examKit: {
    highYieldPoints: string[];
    twoMark: ExamAnswerItem[];
    fiveMark: ExamAnswerItem[];
    tenMark: ExamAnswerItem[];
    mnemonics: Array<{ title: string; acronym: string; breakdown: string }>;
    flashcards: FlashcardItem[];
    mcqs: McqItem[];
    viva: VivaItem[];
  };
  references: ReferenceItem[];
  uncertaintyFlags: string[];
  disclaimer: string;
}

export interface DrugRecord {
  id?: number;
  slug: string;
  genericName: string;
  brandNames: string[];
  synonyms: string[];
  drugClass: string;
  category: string;
  pharmacologicalClassification: string;
  chemicalClass: string;
  primaryTarget: string;
  targetOrgan: string;
  actionType: ActionType;
  stageTemplate: StageTemplate;
  evidenceStatus: EvidenceStatus;
  summary: string;
  isFeatured: boolean;
  isSeeded?: boolean;
  searchCount?: number;
  profileData: DrugProfilePayload;
  storyboardData: StoryboardPayload;
  updatedAt?: string;
}

export interface DrugSummary {
  slug: string;
  genericName: string;
  brandNames: string[];
  drugClass: string;
  category: string;
  primaryTarget: string;
  targetOrgan: string;
  actionType: ActionType;
  evidenceStatus: EvidenceStatus;
  summary: string;
  isFeatured: boolean;
  searchCount?: number;
  adrCount?: number;
}

export interface CollectionResolveResult {
  kind: 'collection';
  query: string;
  queryType: 'drug_class' | 'receptor_enzyme' | 'disease' | 'mechanism';
  title: string;
  explanation: string;
  matchedDrugs: Array<{
    genericName: string;
    slug: string;
    drugClass: string;
    primaryTarget: string;
    roleSummary: string;
    isCached: boolean;
  }>;
}

export type ResolveResponse =
  | { kind: 'drug'; drug: DrugRecord; cached: boolean; correctedFrom?: string }
  | CollectionResolveResult
  | { kind: 'unknown'; query: string; message: string; suggestions: string[] };

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface DrugComparisonPayload {
  drugA: string;
  drugB: string;
  overview: string;
  rows: Array<{
    criterion: string;
    drugAValue: string;
    drugBValue: string;
    clinicalNote: string;
  }>;
  keyDifferences: string[];
  examTakeaways: string[];
  whenPreferred: {
    drugA: string[];
    drugB: string[];
  };
  disclaimer: string;
}

export interface FavoriteRecord {
  drugSlug: string;
  genericName: string;
  drugClass: string;
  category: string;
  primaryTarget: string;
  targetOrgan: string;
  personalNote: string;
  createdAt: string;
}

export interface SearchHistoryRecord {
  id: number;
  query: string;
  drugSlug: string | null;
  genericName: string | null;
  drugClass: string | null;
  searchedAt: string;
}
