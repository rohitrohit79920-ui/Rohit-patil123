import type { DrugRecord } from '../../types/pharmacology.ts';
import { MEDICAL_DISCLAIMER } from '../../lib/url.ts';

export const OMEPRAZOLE_SEED: DrugRecord = {
  slug: 'omeprazole',
  genericName: 'Omeprazole',
  brandNames: ['Prilosec', 'Omez', 'Losec', 'Zegerid'],
  synonyms: ['Omeprazole magnesium'],
  drugClass: 'Proton Pump Inhibitor (PPI)',
  category: 'Gastrointestinal',
  pharmacologicalClassification: 'Irreversible gastric H⁺/K⁺-ATPase inhibitor (prodrug)',
  chemicalClass: 'Substituted benzimidazole',
  primaryTarget: 'Gastric H⁺/K⁺-ATPase (Proton Pump)',
  targetOrgan: 'Stomach (Gastric Parietal Cells)',
  actionType: 'enzyme_inhibitor',
  stageTemplate: 'gastric_parietal',
  evidenceStatus: 'established',
  summary:
    'Acid-activated prodrug that irreversibly forms covalent disulfide bonds with parietal cell H⁺/K⁺-ATPase, halting the final common step of gastric acid secretion for 24+ hours.',
  isFeatured: false,
  isSeeded: true,
  profileData: {
    moaSummary: {
      simple:
        'Omeprazole is swallowed as an inactive prodrug wrapped to survive the stomach. It travels through the blood into acid-making parietal cells, gets switched ON by trapped acid, and permanently locks the proton pump shut.',
      bpharm:
        'Omeprazole is a weak-base prodrug (enteric-coated to avoid premature gastric degradation). Absorbed in the duodenum, it enters parietal cells from the bloodstream and accumulates in the acidic secretory canaliculus (pH ~1, ion trapping). Acid converts it into an active cyclic sulfenamide, which forms irreversible covalent disulfide bonds with cysteine residues (primarily Cys813) on the luminal face of the H⁺/K⁺-ATPase—blocking the final common step of acid secretion regardless of the stimulus (histamine, gastrin, or ACh).',
      advanced:
        'Only actively secreting H⁺/K⁺-ATPase pumps inserted into the apical canalicular membrane are exposed to the acid-trapped sulfenamide metabolite—explaining why PPIs are taken 30–60 minutes before a meal and why 2–4 days of daily dosing are required for maximal steady-state acid suppression (~90–95%). Acid secretion returns only upon de novo pump biosynthesis (t½ of pump turnover ~24–50 hr).',
    },
    molecularTargetDetail: 'Parietal cell apical H⁺/K⁺-ATPase (Cys813 / Cys892 covalent disulfide bond).',
    bindingType: 'Irreversible covalent disulfide inhibition (acid-activated prodrug)',
    physiologicalChanges: [
      'Selectively concentrates inside acidic parietal cell canaliculi via ion trapping',
      'Blocks final common step of HCl secretion (independent of H₂, M₃, or CCK₂ stimulation)',
      'Raises intragastric pH above 4.0 for prolonged periods (>16–24 hr)',
      'Produces compensatory mild hypergastrinemia due to loss of acid feedback',
    ],
    finalTherapeuticEffect: 'Profound, sustained suppression of basal and meal-stimulated gastric acid, allowing esophageal, gastric, and duodenal mucosa to heal.',
    establishedVsProposed: {
      established: [
        'Enteric-protected prodrug converted by canalicular acid to sulfenamide, covalently binding Cys813 of H⁺/K⁺-ATPase.',
        'Taken 30–60 min before breakfast to coincide with meal-stimulated proton pump activation.',
      ],
      proposedOrUncertain: [
        'Several observational associations of very long-term PPI use (e.g., dementia, CKD) remain non-causal/debated, whereas C. difficile, hypomagnesemia, and B₁₂/fracture risk have stronger mechanistic/clinical support.',
      ],
    },
    flowchart: [
      { id: 'o1', stage: 'input', title: 'Duodenal Absorption', detail: 'Enteric coating shields prodrug from stomach acid.', sceneNumber: 3, nextIds: ['o2'] },
      { id: 'o2', stage: 'target', title: 'Acid Ion Trapping → Sulfenamide', detail: 'Accumulates in parietal canaliculus (pH ~1) and activates.', sceneNumber: 4, nextIds: ['o3'] },
      { id: 'o3', stage: 'signaling', title: 'Covalent Block of H⁺/K⁺-ATPase', detail: 'Disulfide bond with Cys813 permanently shuts active pump.', sceneNumber: 5, nextIds: ['o4', 'o5'] },
      { id: 'o4', stage: 'effect', title: '↓↓ Gastric HCl (24+ hr)', detail: 'Heals GERD, ulcers & protects against NSAID injury.', sceneNumber: 6, nextIds: [] },
      { id: 'o5', stage: 'adr', title: 'Hypochlorhydria Effects', detail: '↓ B₁₂/Mg²⁺/Ca²⁺ uptake, ↑ C. difficile risk (long-term).', sceneNumber: 7, nextIds: [] },
    ],
    therapeuticUses: [
      { indication: 'GERD & Erosive Esophagitis', status: 'First-Line', mechanismLink: 'Suppresses gastric acid below reflux-injury threshold.', clinicalOutcome: 'High healing rates and symptom resolution.' },
      { indication: 'Peptic Ulcer Disease & H. pylori Eradication', status: 'First-Line', mechanismLink: 'Raises gastric pH to accelerate healing and enhance antibiotic stability/activity against H. pylori.', clinicalOutcome: 'Rapid ulcer healing and improved eradication when combined with antibiotics.' },
      { indication: 'NSAID-Associated Ulcer Prevention', status: 'Approved', mechanismLink: 'Eliminates luminal acid assault while COX-1 mucus defenses are lowered.', clinicalOutcome: 'Cuts upper GI bleeding risk in high-risk NSAID users.' },
      { indication: 'Zollinger–Ellison Syndrome', status: 'First-Line', mechanismLink: 'Blocks final acid step regardless of massive gastrin drive.', clinicalOutcome: 'Controls refractory acid hypersecretion.' },
    ],
    adverseReactions: [
      { id: 'ome-adr-malabs', name: 'Hypomagnesemia, ↓ B₁₂ & Fracture Risk (Long-Term)', severity: 'Moderate', organSystem: 'Metabolic / Skeletal / GI', whyItOccurs: 'Gastric acid is needed to cleave dietary B₁₂ from protein and solubilize calcium salts; TRPM6/7 Mg²⁺ uptake declines.', mechanism: 'Prolonged hypochlorhydria impairs mineral/vitamin liberation and intestinal transport.', warning: 'Use the lowest effective dose for the shortest clinically indicated duration; monitor Mg²⁺ on chronic therapy.', hasDedicatedAnimation: true },
      { id: 'ome-adr-cdiff', name: 'C. difficile & Enteric Infections', severity: 'High Alert', organSystem: 'Gastrointestinal / Infectious', whyItOccurs: 'Stomach acid is a primary chemical barrier against ingested bacteria.', mechanism: 'Sustained elevation of gastric pH permits higher survival of enteric pathogens and alters gut flora.', warning: 'Evaluate persistent unexplained diarrhea.' },
      { id: 'ome-adr-rebound', name: 'Rebound Acid Hypersecretion', severity: 'Common', organSystem: 'Gastrointestinal', whyItOccurs: 'Prolonged acid suppression stimulates compensatory gastrin release and ECL-cell hyperplasia.', mechanism: 'Stopping abruptly unleashes high gastrin drive onto newly synthesized proton pumps.', warning: 'Taper off gradually after prolonged use if guided by clinician.' },
      { id: 'ome-adr-ain', name: 'Acute Interstitial Nephritis (Rare)', severity: 'High Alert', organSystem: 'Renal', whyItOccurs: 'Idiosyncratic immune-mediated reaction.', mechanism: 'T-cell/hypersensitivity inflammation of renal interstitium.', warning: 'Discontinue and evaluate if unexplained creatinine rise occurs.' },
    ],
    contraindications: ['Hypersensitivity to substituted benzimidazoles', 'Concurrent rilpivirine (requires acidic gastric pH for absorption)'],
    precautions: ['Screen for alarm symptoms (dysphagia, weight loss, GI bleed) to avoid masking gastric malignancy.', 'Long-term use: periodically review need for ongoing therapy; monitor Mg²⁺, B₁₂, and bone health.'],
    interactions: [
      { interactingDrug: 'Clopidogrel', severity: 'Major', mechanism: 'Omeprazole inhibits CYP2C19, the enzyme required to bioactivate clopidogrel.', effect: 'Reduced active clopidogrel metabolite and antiplatelet effect.', management: 'Avoid omeprazole/esomeprazole with clopidogrel; pantoprazole is preferred when a PPI is needed.' },
      { interactingDrug: 'Methotrexate (high dose)', severity: 'Major', mechanism: 'Inhibits renal elimination of methotrexate.', effect: 'Elevated methotrexate toxicity.', management: 'Consider temporary interruption under specialist supervision.' },
      { interactingDrug: 'Ketoconazole / Iron Salts / Atazanavir', severity: 'Moderate', mechanism: 'Raised gastric pH reduces solubility and absorption.', effect: 'Decreased drug efficacy.', management: 'Check monograph; avoid or select alternatives.' },
    ],
    monitoring: ['Symptom resolution & periodic reassessment of long-term need', 'Serum Mg²⁺ and vitamin B₁₂ during prolonged therapy (>1 year)', 'Bone density in at-risk chronic users'],
    pharmacokinetics: {
      routes: ['Oral delayed-release (enteric-coated capsules/tablets)'],
      absorption: 'Small intestine after enteric coating dissolves; take 30–60 min before a meal.',
      bioavailability: '30–40% initially (rises to ~60% after repeated doses as acid breakdown drops)',
      onset: 'Within 1 hr (maximal suppression after 3–5 days)',
      peak: '0.5–3.5 hr (plasma)',
      distribution: 'Concentrates selectively in parietal cell canaliculi (Vd ≈ 0.3–0.4 L/kg).',
      proteinBinding: '~95%',
      metabolism: 'Hepatic via CYP2C19 (major; polymorphic) and CYP3A4.',
      excretion: 'Renal (~77% as metabolites); remainder biliary/fecal.',
      halfLife: 'Plasma t½: 0.5–1 hr (but pharmacological effect lasts 24–72 hr!)',
      duration: '24–72 hr (until new H⁺/K⁺-ATPase pumps are synthesized)',
      curveShape: { tPeakRatio: 0.14, tHalfRatio: 0.25, mecRatio: 0.2, mtcRatio: 0.85, peakRatio: 0.65, labelXMax: '24 hr' },
    },
    examKit: {
      highYieldPoints: [
        'Classic "hit-and-run" drug: plasma t½ is only ~1 hr, yet acid suppression lasts 24–72 hr because covalent binding is irreversible.',
        'Must be given 30–60 min BEFORE a meal so plasma peak hits actively secreting proton pumps.',
        'Inhibits CYP2C19 → avoid with clopidogrel (use pantoprazole instead).',
        'Acid-activated prodrug via ion trapping in the parietal secretory canaliculus (pH ~1).',
      ],
      twoMark: [
        { question: 'Why does omeprazole last 24+ hours despite a plasma half-life of only 1 hour?', answer: 'Its active sulfenamide metabolite forms an irreversible covalent disulfide bond with H⁺/K⁺-ATPase (Cys813). Acid secretion resumes only after parietal cells synthesize new proton pump proteins over 24–72 hours.' },
        { question: 'Why should omeprazole be taken 30–60 minutes before breakfast?', answer: 'Omeprazole only inhibits actively secreting proton pumps inserted into the acidic canaliculus. Timing the dose before a meal aligns its plasma peak with meal-triggered pump activation and peak acidity.' },
      ],
      fiveMark: [
        { question: 'Explain the mechanism of action and ion trapping of omeprazole, and why it should not be combined with clopidogrel.', answer: 'Omeprazole is an enteric-coated weak-base prodrug absorbed in the duodenum. It diffuses from blood into gastric parietal cells and accumulates inside the highly acidic secretory canaliculus (pH ~1), where protonation traps it (ion trapping) and rearranges it into an active cyclic sulfenamide. This forms an irreversible covalent disulfide bond with Cys813 on H⁺/K⁺-ATPase, blocking the final step of HCl secretion. Because omeprazole strongly inhibits CYP2C19, it prevents bioactivation of the antiplatelet prodrug clopidogrel into its active thiol metabolite, increasing thrombotic risk (pantoprazole has far weaker CYP2C19 inhibition).', keyPoints: ['Enteric coating prevents early breakdown', 'Canalicular ion trapping at pH ~1', 'Cys813 disulfide bond', 'CYP2C19 inhibition blocks clopidogrel activation'] },
      ],
      tenMark: [
        { question: 'Discuss proton pump inhibitors using omeprazole as prototype: MOA, why enteric coating and pre-meal dosing matter, PK, uses, long-term ADRs, and interactions.', answer: '1. MOA: Weak-base substituted benzimidazole prodrug → enteric-protected duodenal absorption → bloodstream → parietal cell canaliculus (pH ~1) → ion trapping + acid activation to sulfenamide → irreversible covalent disulfide bond with Cys813 of H⁺/K⁺-ATPase.\n2. Formulation & Timing: Enteric coating prevents premature activation in stomach lumen; pre-meal dosing (30–60 min) targets active pumps.\n3. PK: Plasma t½ 0.5–1 hr, effect 24–72 hr (new pump synthesis), 95% protein bound, CYP2C19/CYP3A4 metabolism.\n4. Uses: GERD, erosive esophagitis, peptic ulcer, H. pylori triple/quadruple therapy, NSAID gastroprotection, Zollinger–Ellison syndrome.\n5. ADRs & Interactions: Hypomagnesemia, ↓ B₁₂/Ca²⁺ absorption, C. difficile infection, rebound hypersecretion, rare AIN. Key interaction: inhibits CYP2C19 → avoids clopidogrel.' },
      ],
      mnemonics: [
        { title: 'Why Pre-Meal?', acronym: 'Pumps Wake to Eat', breakdown: 'Take PPI 30–60 min before breakfast so active drug is waiting in the canaliculus when food wakes the proton pumps.' },
      ],
      flashcards: [
        { id: 'fc-ome-1', topic: 'MOA', front: 'What is the active metabolite of omeprazole formed inside the acidic canaliculus?', back: 'A cyclic sulfenamide, which covalently binds Cys813 on H⁺/K⁺-ATPase via a disulfide bond.' },
        { id: 'fc-ome-2', topic: 'Interaction', front: 'Which PPI interaction impairs clopidogrel activation?', back: 'Omeprazole inhibits CYP2C19; pantoprazole is typically preferred with clopidogrel.' },
      ],
      mcqs: [
        { id: 'mcq-ome-1', difficulty: 'Exam', question: 'Why is omeprazole formulated as enteric-coated granules?', options: ['To improve taste', 'To prevent premature acid destruction in the stomach lumen', 'To block CYP2C19', 'To bind H₂ receptors first'], correctIndex: 1, explanation: 'Omeprazole is acid-labile and must reach the duodenum intact to be absorbed into blood and delivered to parietal canaliculi.' },
      ],
      viva: [
        { question: 'Which PPI is preferred with clopidogrel and why?', answer: 'Pantoprazole, because it causes minimal inhibition of CYP2C19 compared to omeprazole.' },
      ],
    },
    references: [
      { title: 'FDA Prescribing Information — Prilosec (Omeprazole)', source: 'U.S. FDA / Drugs@FDA', type: 'FDA / Label', url: 'https://www.accessdata.fda.gov/scripts/cder/daf/' },
      { title: 'StatPearls: Omeprazole', source: 'NCBI Bookshelf / PubMed', type: 'PubMed / Literature', url: 'https://www.ncbi.nlm.nih.gov/books/NBK539786/' },
    ],
    uncertaintyFlags: ['Several long-term observational associations (e.g., dementia) are unproven; focus on established hypochlorhydria and CYP2C19 risks.'],
    disclaimer: MEDICAL_DISCLAIMER,
  },
  storyboardData: {
    threeD: {
      architecture: 'pump_atpase',
      targetLabel: 'H⁺/K⁺-ATPase (Proton Pump)',
      ligandLabel: 'Omeprazole Sulfenamide',
      bindingSiteLabel: 'Luminal Cys813 Residue',
      membranePresent: true,
      ionLabels: ['H⁺', 'K⁺'],
      primaryHex: '#2563EB',
      ligandHex: '#06B6D4',
      offTargetNote: 'Prolonged hypochlorhydria lowers dietary B₁₂/Ca²⁺/Mg²⁺ liberation in the GI lumen.',
    },
    scenes: [
      {
        id: 'ome-s1', sceneNumber: 1, key: 'normal_physiology', shortLabel: 'Normal', title: 'Normal Gastric Acid Secretion', location: 'Gastric Parietal Cell', stageTemplate: 'gastric_parietal',
        compartments: { topLabel: 'Secretory Canaliculus (pH ~1.0)', middleLabel: 'Apical Membrane (H⁺/K⁺-ATPase)', bottomLabel: 'Parietal Cytosol' },
        durationSec: 6, subtitle: 'Histamine (H₂), gastrin (CCK₂), and ACh (M₃) all converge on one final enzyme: H⁺/K⁺-ATPase.',
        narration: { simple: 'Three signals—histamine, gastrin, and acetylcholine—all feed into one final pump that sends acid (H⁺) into your stomach to digest food.', bpharm: 'Stimulation of basolateral H₂, M₃, and CCK₂ receptors activates apical H⁺/K⁺-ATPase, which exchanges intracellular H⁺ for luminal K⁺ using ATP.', advanced: 'All three secretagogue pathways fuse intracellular tubulovesicles containing H⁺/K⁺-ATPase into the apical canalicular membrane.' },
        keySteps: ['Histamine, gastrin & ACh activate parietal cell', 'H⁺/K⁺-ATPase inserts into apical membrane', 'Pumps H⁺ out into lumen, K⁺ in (ATP-driven)', 'Cl⁻ exits to form gastric HCl'],
        evidenceNote: 'Established gastric physiology.', ligandDocked: false, receptorState3d: 'resting',
        nodes: [
          { id: 'sig', label: 'H₂ · M₃ · Gastrin', sublabel: '3 stimuli', kind: 'messenger', x: 26, y: 78, state: 'normal', colorHint: 'amber', role: 'Secretagogues', mechanismDetail: 'Converge on final proton pump.' },
          { id: 'pump', label: 'H⁺/K⁺-ATPase', sublabel: 'Active pump', kind: 'transporter', x: 52, y: 50, state: 'normal', colorHint: 'cobalt', role: 'Proton pump', mechanismDetail: 'Final common step of HCl secretion.' },
          { id: 'hcl', label: 'HCl (H⁺ + Cl⁻)', sublabel: 'pH ~1.5', kind: 'ion', x: 64, y: 20, state: 'normal', colorHint: 'cyan', role: 'Gastric acid', mechanismDetail: 'Digests proteins and kills microbes.' },
        ],
        edges: [
          { id: 'e1', from: 'sig', to: 'pump', kind: 'activate', active: true, intensity: 'medium', stepIndex: 0 },
          { id: 'e2', from: 'pump', to: 'hcl', kind: 'transport', label: 'H⁺ out / K⁺ in', active: true, intensity: 'medium', stepIndex: 2 },
        ],
      },
      {
        id: 'ome-s2', sceneNumber: 2, key: 'pathophysiology', shortLabel: 'Disease', title: 'Excess Acid, GERD & Peptic Ulcer', location: 'Esophagus / Stomach / Duodenum', stageTemplate: 'gastric_parietal',
        compartments: { topLabel: 'Hyperacidic Lumen (Mucosal Injury)', middleLabel: 'Overactive Parietal Pump', bottomLabel: 'H. pylori / NSAID / High Gastrin' },
        durationSec: 6, subtitle: 'Excess acid or weakened mucosal defense allows H⁺ to burn esophageal or gastric lining.',
        narration: { simple: 'When too much acid is made—or it splashes up into the esophagus—it burns the lining and causes heartburn, esophagitis, or painful ulcers.', bpharm: 'Acid hypersecretion (or impaired defense from H. pylori / NSAIDs / weak LES) allows H⁺ and pepsin to digest mucosal epithelium.', advanced: 'Reflux or ulcerogenesis occurs when luminal aggressive factors (HCl, pepsin) overwhelm mucosal bicarbonate, mucus, and prostaglandin defenses.' },
        keySteps: ['Sustained H⁺/K⁺-ATPase acid pumping', 'pH stays strongly acidic (<2)', 'HCl & pepsin erode epithelium', 'Results in GERD or peptic ulcer'],
        evidenceNote: 'Established acid-peptic pathophysiology.', ligandDocked: false, receptorState3d: 'hyperactive',
        nodes: [
          { id: 'pump', label: 'H⁺/K⁺-ATPase', sublabel: 'Hyperactive', kind: 'transporter', x: 40, y: 50, state: 'hyperactive', colorHint: 'rose', role: 'Overdriven pump', mechanismDetail: 'Sustained acid production.' },
          { id: 'hcl', label: 'Excess HCl', sublabel: 'pH < 2', kind: 'ion', x: 56, y: 20, state: 'elevated', colorHint: 'rose', role: 'Aggressive factor', mechanismDetail: 'Activates pepsinogen to pepsin.' },
          { id: 'ulcer', label: 'Ulcer / GERD', sublabel: 'Mucosal burn', kind: 'effect_meter', x: 80, y: 28, state: 'damaged', colorHint: 'rose', role: 'Tissue injury', mechanismDetail: 'Heartburn, pain, bleeding risk.', valueText: '▲ Injury' },
        ],
        edges: [
          { id: 'e1', from: 'pump', to: 'hcl', kind: 'transport', active: true, intensity: 'high', stepIndex: 0 },
          { id: 'e2', from: 'hcl', to: 'ulcer', kind: 'activate', label: 'Erosion', active: true, intensity: 'high', stepIndex: 2 },
        ],
      },
      {
        id: 'ome-s3', sceneNumber: 3, key: 'drug_administration', shortLabel: 'Delivery', title: 'Enteric Coating & Blood-to-Canaliculus Delivery', location: 'Duodenum → Blood → Parietal Cell', stageTemplate: 'gastric_parietal',
        compartments: { topLabel: 'Acidic Canaliculus (Ion Trap)', middleLabel: 'Parietal Cell (From Blood Side!)', bottomLabel: 'Duodenal Absorption → Bloodstream' },
        durationSec: 6, subtitle: 'Enteric coating bypasses the stomach; omeprazole absorbs in the intestine and reaches parietal cells via blood.',
        narration: { simple: 'Surprising fact: omeprazole doesn’t work straight from the stomach! Its enteric coat protects it until the intestine, where it enters the blood and sneaks into parietal cells from underneath.', bpharm: 'Delayed-release granules prevent premature acid inactivation in the gastric lumen. Absorbed in the duodenum, neutral weak-base omeprazole enters parietal cells from blood and gets ion-trapped inside the acidic canaliculus.', advanced: 'Concentrating >1,000-fold inside the pH ~1 canaliculus grants exquisite tissue selectivity.' },
        keySteps: ['Enteric coat bypasses gastric lumen', 'Absorbed in small intestine into blood', 'Diffuses into parietal cell as un-ionized base', 'Protonated & trapped in pH ~1 canaliculus'],
        evidenceNote: 'Established prodrug pharmacokinetics.', ligandDocked: false, receptorState3d: 'resting',
        nodes: [
          { id: 'prodrug', label: 'Omeprazole (Inactive)', sublabel: 'From blood', kind: 'drug', x: 24, y: 80, state: 'entering', colorHint: 'cyan', role: 'Weak-base prodrug', mechanismDetail: 'Absorbed via duodenum.' },
          { id: 'trap', label: 'Acid Activation', sublabel: 'pH ~1 ion trap', kind: 'mediator', x: 52, y: 20, state: 'activated', colorHint: 'amber', role: 'Bioactivation', mechanismDetail: 'Rearranges into active cyclic sulfenamide.' },
          { id: 'pump', label: 'H⁺/K⁺-ATPase', sublabel: 'Active (pre-meal)', kind: 'transporter', x: 76, y: 50, state: 'hyperactive', colorHint: 'cobalt', role: 'Waiting target', mechanismDetail: 'Exposed by meal stimulation.' },
        ],
        edges: [
          { id: 'e1', from: 'prodrug', to: 'trap', kind: 'transport', label: 'Ion trapping', active: true, intensity: 'high', stepIndex: 2 },
          { id: 'e2', from: 'trap', to: 'pump', kind: 'convert', label: 'Sulfenamide', active: true, intensity: 'high', stepIndex: 3 },
        ],
      },
      {
        id: 'ome-s4', sceneNumber: 4, key: 'drug_target_interaction', shortLabel: 'Binding', title: 'Irreversible Covalent Disulfide Bond (Cys813)', location: 'Apical Canalicular Membrane', stageTemplate: 'gastric_parietal',
        compartments: { topLabel: 'Active Sulfenamide (Trapped)', middleLabel: 'H⁺/K⁺-ATPase (Cys813 Locked)', bottomLabel: 'Parietal Cytosol' },
        durationSec: 6.5, subtitle: 'Active sulfenamide covalently bonds Cys813, permanently shutting the proton pump.',
        narration: { simple: 'Once switched on by acid, omeprazole forms a permanent chemical weld with the proton pump so it can never pump acid again.', bpharm: 'The active cyclic sulfenamide reacts covalently with thiol groups of cysteine residues (primarily Cys813) on the luminal surface of H⁺/K⁺-ATPase, creating an irreversible disulfide bridge.', advanced: 'Covalent disulfide linkage explains the long duration (24–72 hr) despite a 0.5–1 hr plasma half-life.' },
        keySteps: ['Sulfenamide binds luminal face of pump', 'Covalent disulfide bond forms at Cys813', 'H⁺/K⁺-ATPase locks irreversibly', 'H⁺ pumping halts completely'],
        evidenceNote: 'Established covalent disulfide inhibition.', ligandDocked: true, receptorState3d: 'inhibited',
        nodes: [
          { id: 'sulf', label: 'Sulfenamide', sublabel: 'Active form', kind: 'drug', x: 46, y: 20, state: 'activated', colorHint: 'cyan', role: 'Covalent modifier', mechanismDetail: 'Formed locally from omeprazole.' },
          { id: 'pump', label: 'H⁺/K⁺-ATPase', sublabel: 'Cys813–S–S–Drug', kind: 'transporter', x: 50, y: 52, state: 'inhibited', colorHint: 'rose', role: 'Locked pump', mechanismDetail: 'Irreversibly inactivated.', valueText: 'Covalent Lock' },
          { id: 'h', label: 'H⁺ Export', sublabel: 'Halted', kind: 'ion', x: 80, y: 24, state: 'reduced', colorHint: 'emerald', role: 'Blocked output', mechanismDetail: 'Acid stays inside cell.' },
        ],
        edges: [
          { id: 'e1', from: 'sulf', to: 'pump', kind: 'bind', label: 'S–S covalent bond', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e2', from: 'pump', to: 'h', kind: 'inhibit', label: 'Halted', active: false, intensity: 'low', stepIndex: 3 },
        ],
      },
      {
        id: 'ome-s5', sceneNumber: 5, key: 'molecular_mechanism', shortLabel: 'Mechanism', title: 'All Three Acid Pathways Silenced', location: 'Parietal Cell', stageTemplate: 'gastric_parietal',
        compartments: { topLabel: 'Gastric Lumen (pH Rising > 4)', middleLabel: 'Blocked Final Bottleneck', bottomLabel: 'Blocked H₂, M₃ & Gastrin Output' },
        durationSec: 6, subtitle: 'Even if histamine, gastrin, or ACh fire, blocking the final pump suppresses ~90–95% of acid after 3–5 days.',
        narration: { simple: 'Because omeprazole locks the single exit door, none of the three acid-triggering signals can push acid out. The stomach can only recover by building brand-new pumps.', bpharm: 'Unlike H₂ blockers (which only inhibit one receptor), PPIs block the final common enzyme, inhibiting both basal and stimulated acid secretion by >90% at steady state (3–5 days).', advanced: 'De novo ATP4A synthesis restores acid capacity gradually over 24–72 hours.' },
        keySteps: ['H₂, M₃, and gastrin signals still arrive', 'Locked pump prevents H⁺ release', '3–5 daily doses silence ~90–95% of pumps', 'Recovery requires new pump synthesis'],
        evidenceNote: 'Explains superior potency over H₂ receptor antagonists.', ligandDocked: true, receptorState3d: 'inhibited',
        nodes: [
          { id: 'sig', label: 'H₂ · M₃ · Gastrin', sublabel: 'Bypassed', kind: 'messenger', x: 24, y: 78, state: 'normal', colorHint: 'slate', role: 'Upstream signals', mechanismDetail: 'Cannot exit through blocked pump.' },
          { id: 'pump', label: 'H⁺/K⁺-ATPase', sublabel: '90–95% locked', kind: 'transporter', x: 52, y: 50, state: 'inhibited', colorHint: 'rose', role: 'Blocked bottleneck', mechanismDetail: 'Needs new synthesis to recover.' },
          { id: 'ph', label: 'Gastric pH', sublabel: 'Raised > 4.0', kind: 'effect_meter', x: 78, y: 22, state: 'restored', colorHint: 'emerald', role: 'Buffered lumen', mechanismDetail: 'Inactivates pepsin.', valueText: 'pH > 4.0' },
        ],
        edges: [
          { id: 'e1', from: 'sig', to: 'pump', kind: 'inhibit', label: 'Blocked at exit', active: true, intensity: 'medium', stepIndex: 1 },
          { id: 'e2', from: 'pump', to: 'ph', kind: 'activate', label: '↓↓ HCl', active: true, intensity: 'high', stepIndex: 2 },
        ],
      },
      {
        id: 'ome-s6', sceneNumber: 6, key: 'pharmacological_effect', shortLabel: 'Effect', title: 'Sustained Mucosal Healing', location: 'Esophagus, Stomach & Duodenum', stageTemplate: 'gastric_parietal',
        compartments: { topLabel: 'Protected GI Mucosa', middleLabel: '24+ Hour Acid Control', bottomLabel: 'Clinical Outcomes' },
        durationSec: 5.5, subtitle: 'Profound 24-hour acid suppression lets ulcers and esophagitis heal rapidly.',
        narration: { simple: 'With harsh acid quieted all day and night, esophageal burns and stomach ulcers get the calm environment they need to heal.', bpharm: 'Maintaining intragastric pH > 4 accelerates healing of erosive esophagitis, peptic ulcers, NSAID-related injury, and enhances H. pylori antibiotic eradication.', advanced: 'Sustained pH elevation also impairs pepsin-mediated clot lysis in bleeding peptic ulcers.' },
        keySteps: ['24+ hr acid suppression', 'Esophagitis & ulcers heal', 'Pepsin stays largely inactive', 'Enhances H. pylori therapy'],
        evidenceNote: 'Established clinical efficacy.', ligandDocked: true, receptorState3d: 'inhibited',
        nodes: [
          { id: 'core', label: 'Pump Inhibition', sublabel: '24–72 hr', kind: 'drug', x: 26, y: 50, state: 'activated', colorHint: 'cyan', role: 'Sustained effect', mechanismDetail: 'Despite 1 hr plasma t½.' },
          { id: 'heal', label: 'Mucosa Heals', sublabel: 'GERD / Ulcer', kind: 'effect_meter', x: 76, y: 50, state: 'restored', colorHint: 'emerald', role: 'Outcome', mechanismDetail: 'Relieves pain & restores barrier.', valueText: 'Healed' },
        ],
        edges: [{ id: 'e1', from: 'core', to: 'heal', kind: 'activate', label: '↓↓ Acid', active: true, intensity: 'high', stepIndex: 0 }],
      },
      {
        id: 'ome-s7', sceneNumber: 7, key: 'adr_overview', shortLabel: 'ADRs', title: 'Long-Term Hypochlorhydria & CYP2C19 Risks', location: 'GI Tract & Liver', stageTemplate: 'gastric_parietal',
        compartments: { topLabel: 'Chronic High Gastric pH / CYP2C19', middleLabel: 'Mechanisms', bottomLabel: 'Adverse Effects' },
        durationSec: 6, subtitle: 'Prolonged low acid lowers B₁₂/Mg²⁺/Ca²⁺ uptake, raises C. difficile risk, and causes rebound acid if stopped suddenly.',
        narration: { simple: 'Keeping stomach acid very low for years reduces B₁₂, magnesium, and calcium absorption, weakens defense against gut infections like C. difficile, and can block clopidogrel activation in the liver.', bpharm: 'Chronic PPI use is linked to hypomagnesemia, B₁₂ deficiency, fracture risk, C. difficile infection, rebound acid hypersecretion (hypergastrinemia), rare AIN, and CYP2C19 interaction with clopidogrel.', advanced: 'Select the Hypochlorhydria ADR sub-animation below.' },
        keySteps: ['↓ B₁₂, Mg²⁺, Ca²⁺ absorption', '↑ C. difficile & enteric infections', 'Rebound hypersecretion on abrupt stop', 'CYP2C19 block reduces clopidogrel'],
        evidenceNote: 'Use lowest effective dose for shortest necessary duration.', ligandDocked: true, receptorState3d: 'off_target',
        nodes: [
          { id: 'core', label: 'Chronic PPI', sublabel: 'Low acid + CYP2C19', kind: 'drug', x: 50, y: 18, state: 'activated', colorHint: 'cyan', role: 'Trigger', mechanismDetail: 'Sustained hypochlorhydria.' },
          { id: 'nut', label: '↓ B₁₂ / Mg²⁺ / Ca²⁺', sublabel: 'Malabsorption', kind: 'effect_meter', x: 20, y: 74, state: 'reduced', colorHint: 'amber', role: 'Nutrient ADR', mechanismDetail: 'Monitor Mg²⁺/B₁₂ chronically.', valueText: '◆ Moderate' },
          { id: 'inf', label: 'C. difficile Risk', sublabel: 'Lost acid barrier', kind: 'organelle', x: 50, y: 74, state: 'damaged', colorHint: 'rose', role: 'Infection risk', mechanismDetail: 'Higher pathogen survival.', valueText: '▲ High Alert' },
          { id: 'clop', label: '↓ Clopidogrel', sublabel: 'CYP2C19 block', kind: 'enzyme', x: 80, y: 74, state: 'inhibited', colorHint: 'rose', role: 'Interaction', mechanismDetail: 'Use pantoprazole instead.', valueText: '▲ Major' },
        ],
        edges: [
          { id: 'e1', from: 'core', to: 'nut', kind: 'adr_branch', active: true, intensity: 'medium', stepIndex: 0 },
          { id: 'e2', from: 'core', to: 'inf', kind: 'adr_branch', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e3', from: 'core', to: 'clop', kind: 'adr_branch', active: true, intensity: 'high', stepIndex: 3 },
        ],
      },
    ],
    adrScenes: [
      {
        id: 'ome-adr-malabs-scene', sceneNumber: 8, key: 'adr_detail', shortLabel: 'ADR: ↓ Mg²⁺ / B₁₂', title: 'ADR Animation: Hypochlorhydria & Nutrient Deficits', location: 'Stomach & Small Intestine', stageTemplate: 'gastric_parietal',
        compartments: { topLabel: 'High-pH Lumen (pH > 4)', middleLabel: 'Intestinal Epithelium (TRPM6/7)', bottomLabel: 'Systemic Blood Stores' },
        durationSec: 5.5, relatedAdrId: 'ome-adr-malabs', subtitle: 'Chronic low acid impairs dietary B₁₂ release, calcium carbonate dissolution, and active Mg²⁺ absorption.',
        narration: { simple: 'Without enough stomach acid over months or years, vitamin B₁₂ stays trapped in food protein, calcium salts dissolve poorly, and the gut absorbs less magnesium.', bpharm: 'Prolonged hypochlorhydria reduces acid/pepsin cleavage of protein-bound B₁₂, lowers calcium carbonate solubility, and reduces intestinal TRPM6/7-mediated Mg²⁺ uptake.', advanced: 'Also drives compensatory gastrin elevation and ECL hyperplasia causing rebound acid hypersecretion when stopped abruptly.' },
        keySteps: ['Sustained pH > 4 reduces pepsin activity', 'B₁₂ fails to detach from food protein', 'Calcium & Mg²⁺ uptake decline', 'Risk of hypomagnesemia & fracture'],
        evidenceNote: 'Established long-term PPI monitoring consideration (FDA safety label).', ligandDocked: true, receptorState3d: 'off_target',
        nodes: [
          { id: 'ph', label: 'Chronically High pH', sublabel: '> 4.0', kind: 'mediator', x: 26, y: 20, state: 'elevated', colorHint: 'amber', role: 'Hypochlorhydria', mechanismDetail: 'Months–years of continuous PPI.' },
          { id: 'gut', label: 'Intestinal Uptake', sublabel: 'TRPM6/7 & B₁₂', kind: 'transporter', x: 52, y: 50, state: 'reduced', colorHint: 'amber', role: 'Impaired transport', mechanismDetail: 'Lower Mg²⁺, B₁₂, Ca²⁺ entry.' },
          { id: 'low', label: '↓ Mg²⁺ / ↓ B₁₂', sublabel: 'Monitor chronically', kind: 'effect_meter', x: 80, y: 78, state: 'damaged', colorHint: 'rose', role: 'Deficiency', mechanismDetail: 'Arrhythmia/fracture/anemia risk.', valueText: '↓ Deficient' },
        ],
        edges: [
          { id: 'e1', from: 'ph', to: 'gut', kind: 'inhibit', label: 'Less cleavage/solubility', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e2', from: 'gut', to: 'low', kind: 'adr_branch', label: 'Reduced absorption', active: true, intensity: 'high', stepIndex: 2 },
        ],
      },
    ],
  },
};
