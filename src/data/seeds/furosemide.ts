import type { DrugRecord } from '../../types/pharmacology.ts';
import { MEDICAL_DISCLAIMER } from '../../lib/url.ts';

export const FUROSEMIDE_SEED: DrugRecord = {
  slug: 'furosemide',
  genericName: 'Furosemide',
  brandNames: ['Lasix', 'Frusemide', 'Frusol'],
  synonyms: ['Frusemide', '4-chloro-N-furfuryl-5-sulfamoylanthranilic acid'],
  drugClass: 'Loop Diuretic',
  category: 'Renal',
  pharmacologicalClassification: 'High-ceiling (loop) diuretic — Sulfonamide derivative',
  chemicalClass: 'Anthranilic acid / sulfonamide derivative',
  primaryTarget: 'Na⁺/K⁺/2Cl⁻ cotransporter (NKCC2 / SLC12A1)',
  targetOrgan: 'Kidney (Thick Ascending Limb of Loop of Henle)',
  actionType: 'transporter_inhibitor',
  stageTemplate: 'nephron',
  evidenceStatus: 'established',
  summary:
    'Reversibly inhibits the apical NKCC2 cotransporter in the thick ascending limb of the loop of Henle, producing rapid, potent natriuresis and diuresis while relieving edema and congestion.',
  isFeatured: true,
  isSeeded: true,
  profileData: {
    moaSummary: {
      simple:
        'Furosemide travels into the kidney tubule and blocks a salt-reabsorbing pump called NKCC2. Because sodium and chloride stay trapped in the urine instead of returning to the blood, extra water follows them out, lowering fluid overload and swelling.',
      bpharm:
        'Furosemide is actively secreted into the proximal convoluted tubule lumen via organic anion transporters (OAT1/OAT3). Upon reaching the thick ascending limb (TAL) of the loop of Henle, it reversibly inhibits the luminal Na⁺/K⁺/2Cl⁻ cotransporter (NKCC2) by competing at the chloride-binding site. Since the TAL reabsorbs ~20–25% of filtered Na⁺, blocking NKCC2 abolishes the lumen-positive transepithelial potential, disrupts the corticomedullary osmotic gradient, and markedly increases excretion of Na⁺, Cl⁻, K⁺, Ca²⁺, Mg²⁺, and water.',
      advanced:
        'Encoded by SLC12A1, apical NKCC2 mediates electroneutral 1 Na⁺:1 K⁺:2 Cl⁻ symport driven by the basolateral Na⁺/K⁺-ATPase electrochemical gradient. Normally, recycled K⁺ exiting via apical ROMK channels generates a +8 to +10 mV lumen-positive potential driving paracellular Ca²⁺ and Mg²⁺ reabsorption (via claudin-16/19). Furosemide binds competitively to the Cl⁻ binding pocket of NKCC2, collapsing single-effect countercurrent multiplication and eliminating the lumen-positive driving force. It also stimulates renal COX-2-derived PGE₂ synthesis, augmenting renal cortical blood flow and causing acute venodilation prior to peak diuresis, while blocking macula densa NKCC2 stimulates renin release and blunts tubuloglomerular feedback.',
    },
    molecularTargetDetail: 'Apical Na⁺/K⁺/2Cl⁻ cotransporter type 2 (NKCC2, encoded by SLC12A1) at its Cl⁻-binding site.',
    bindingType: 'Reversible competitive inhibition at the chloride-binding pocket (luminal face)',
    physiologicalChanges: [
      'Blocks reabsorption of ~20–25% of filtered Na⁺ and Cl⁻ in the thick ascending limb',
      'Reduces K⁺ back-diffusion via ROMK, eliminating the lumen-positive transepithelial potential',
      'Decreases paracellular Ca²⁺ and Mg²⁺ reabsorption (calciuria and magnesiuria)',
      'Dissipates the hypertonic medullary interstitial gradient, impairing water concentration in collecting ducts',
      'Increases Na⁺ and fluid delivery to distal convoluted tubule and collecting duct (raising K⁺/H⁺ loss)',
      'Transiently stimulates renal PGE₂-mediated venodilation, reducing left ventricular preload quickly',
    ],
    finalTherapeuticEffect:
      'Marked increase in urine volume and electrolyte excretion, reducing extracellular fluid volume, pulmonary congestion, peripheral edema, cardiac preload, and systemic arterial blood pressure.',
    establishedVsProposed: {
      established: [
        'Competitive inhibition of luminal NKCC2 at the Cl⁻-binding site in the TAL (FDA label, Goodman & Gilman).',
        'Active proximal tubular secretion via OAT1/OAT3 is required for access to the luminal site of action.',
        'Increased distal Na⁺ delivery combined with secondary hyperaldosteronism drives hypokalemia and metabolic alkalosis.',
      ],
      proposedOrUncertain: [
        'Relative magnitude of direct vascular smooth muscle venodilation vs. renal prostaglandin-dependent preload reduction remains partially debated in acute pulmonary edema.',
      ],
    },
    flowchart: [
      {
        id: 'fc1',
        stage: 'input',
        title: 'Furosemide Secreted into Lumen',
        detail: 'OAT1/OAT3 active secretion in proximal tubule (98% plasma-protein bound, minimal glomerular filtration).',
        sceneNumber: 3,
        nextIds: ['fc2'],
        edgeLabels: { fc2: 'Reaches TAL' },
      },
      {
        id: 'fc2',
        stage: 'target',
        title: 'Inhibits Apical NKCC2',
        detail: 'Reversible competitive block at the Cl⁻ binding site of Na⁺/K⁺/2Cl⁻ cotransporter.',
        sceneNumber: 4,
        nextIds: ['fc3', 'fc4'],
        edgeLabels: { fc3: '↓ Salt uptake', fc4: '↓ K⁺ recycling' },
      },
      {
        id: 'fc3',
        stage: 'signaling',
        title: 'Loss of Medullary Gradient',
        detail: 'Na⁺ and Cl⁻ remain in tubular fluid; countercurrent multiplier weakens.',
        sceneNumber: 5,
        nextIds: ['fc5', 'fc6'],
        edgeLabels: { fc5: 'Water follows', fc6: 'High distal Na⁺' },
      },
      {
        id: 'fc4',
        stage: 'physiology',
        title: 'Loss of Lumen-Positive Charge',
        detail: 'Reduced ROMK back-diffusion lowers paracellular Ca²⁺ and Mg²⁺ reabsorption.',
        sceneNumber: 5,
        nextIds: ['fc5'],
      },
      {
        id: 'fc5',
        stage: 'effect',
        title: 'Potent Diuresis & ↓ Preload',
        detail: 'Rapid clearance of pulmonary edema, peripheral swelling, and fluid overload.',
        sceneNumber: 6,
        nextIds: [],
      },
      {
        id: 'fc6',
        stage: 'adr',
        title: 'Distal K⁺ & H⁺ Secretion',
        detail: 'ENaC reabsorbs excess Na⁺ → lumen-negative charge → hypokalemia & alkalosis.',
        sceneNumber: 7,
        nextIds: [],
      },
    ],
    therapeuticUses: [
      {
        indication: 'Acute Pulmonary Edema & Heart Failure Congestion',
        status: 'First-Line',
        mechanismLink:
          'Rapid natriuresis reduces intravascular volume while PGE₂-mediated venodilation quickly lowers venous return and left ventricular filling pressure.',
        clinicalOutcome: 'Prompt relief of dyspnea, orthopnea, and alveolar fluid congestion.',
      },
      {
        indication: 'Edema in Hepatic Cirrhosis & Nephrotic Syndrome',
        status: 'Approved',
        mechanismLink:
          'High-ceiling inhibition of TAL salt reabsorption overcomes avid secondary sodium retention to mobilize interstitial and ascitic fluid.',
        clinicalOutcome: 'Progressive reduction in peripheral edema and ascites.',
      },
      {
        indication: 'Hypertension (especially with CKD or fluid overload)',
        status: 'Approved',
        mechanismLink:
          'Reduces plasma volume initially and remains effective even at lower GFR (<30 mL/min) where thiazides lose potency.',
        clinicalOutcome: 'Lowered systemic blood pressure; thiazides remain preferred in uncomplicated hypertension.',
      },
      {
        indication: 'Severe Hypercalcemia (adjunct with IV saline)',
        status: 'Adjunct',
        mechanismLink:
          'Eliminating the TAL lumen-positive potential inhibits paracellular Ca²⁺ reabsorption, promoting urinary calcium excretion after volume restoration.',
        clinicalOutcome: 'Modest acceleration of calcium clearance (only after adequate hydration).',
      },
      {
        indication: 'Acute or Chronic Renal Impairment / Oliguria',
        status: 'Clinical Use',
        mechanismLink:
          'High-dose loop diuretics maintain urinary output and manage volume overload when nephron reserve declines.',
        clinicalOutcome: 'Facilitates fluid and potassium balance; does not reverse underlying renal injury.',
      },
    ],
    adverseReactions: [
      {
        id: 'adr-hypokalemia',
        name: 'Hypokalemia',
        severity: 'High Alert',
        frequency: 'Common (dose-dependent)',
        organSystem: 'Renal / Cardiovascular',
        whyItOccurs:
          'Unreabsorbed Na⁺ floods the downstream collecting duct, where principal cells trade Na⁺ uptake for K⁺ secretion.',
        mechanism:
          'Increased distal Na⁺ delivery + volume-depletion-induced aldosterone upregulates ENaC and Na⁺/K⁺-ATPase, creating a strongly lumen-negative potential that pulls K⁺ into urine via ROMK.',
        warning:
          'Increases risk of fatal ventricular arrhythmias and potentiates digoxin toxicity. Monitor serum K⁺ closely.',
        hasDedicatedAnimation: true,
      },
      {
        id: 'adr-ototoxicity',
        name: 'Ototoxicity (Tinnitus / Hearing Loss)',
        severity: 'High Alert',
        frequency: 'Rare (high IV doses / renal failure)',
        organSystem: 'Auditory (Inner Ear)',
        whyItOccurs:
          'The stria vascularis of the cochlea expresses NKCC1, a closely related isoform required to maintain endolymph electrolyte balance.',
        mechanism:
          'High plasma concentrations inhibit cochlear NKCC1, altering K⁺/Na⁺/Cl⁻ composition of endolymph and causing reversible (or rarely permanent) edema and hair-cell dysfunction.',
        warning:
          'Avoid rapid high-dose IV bolus infusion and co-administration with aminoglycosides or cisplatin.',
        hasDedicatedAnimation: true,
      },
      {
        id: 'adr-alkalosis',
        name: 'Contraction Metabolic Alkalosis',
        severity: 'Moderate',
        frequency: 'Common',
        organSystem: 'Renal / Acid-Base',
        whyItOccurs:
          'Extracellular fluid shrinks around a fixed pool of bicarbonate while aldosterone drives distal H⁺ excretion.',
        mechanism:
          'Volume contraction activates RAAS; α-intercalated cells secrete excess H⁺ via H⁺-ATPase, and Cl⁻ loss raises plasma HCO₃⁻.',
        warning: 'Monitor serum bicarbonate, chloride, and volume status.',
      },
      {
        id: 'adr-hyperuricemia',
        name: 'Hyperuricemia & Gout',
        severity: 'Moderate',
        frequency: 'Common',
        organSystem: 'Metabolic / Musculoskeletal',
        whyItOccurs:
          'Furosemide competes with uric acid for proximal tubular secretion and increases urate reabsorption during volume depletion.',
        mechanism:
          'Competition for OAT1/OAT3 transporters plus enhanced proximal Na⁺-coupled urate uptake.',
        warning: 'Use cautiously in patients with gout history.',
      },
      {
        id: 'adr-electrolytes',
        name: 'Hypomagnesemia, Hypocalcemia & Hyponatremia',
        severity: 'Moderate',
        frequency: 'Common',
        organSystem: 'Endocrine / Neuromuscular',
        whyItOccurs: 'Loss of lumen-positive potential wastes Mg²⁺ and Ca²⁺ alongside free-water and sodium shifts.',
        mechanism: 'Impaired paracellular divalent cation reabsorption in TAL plus ADH release triggered by volume contraction.',
        warning: 'Hypomagnesemia impairs correction of concurrent hypokalemia.',
      },
      {
        id: 'adr-hypotension',
        name: 'Dehydration & Orthostatic Hypotension',
        severity: 'Common',
        frequency: 'Frequent at high doses',
        organSystem: 'Cardiovascular / Renal',
        whyItOccurs: 'Excessive rapid fluid loss reduces intravascular volume and renal perfusion (prerenal azotemia).',
        mechanism: 'Profuse natriuresis and diuresis deplete effective arterial blood volume, lowering venous return and cardiac output.',
        warning: 'Monitor blood pressure, daily weight, BUN, and serum creatinine.',
      },
    ],
    contraindications: [
      'Anuria (complete absence of urine production unresponsive to test dose)',
      'Known severe hypersensitivity to furosemide (use caution with severe non-antibiotic sulfonamide allergy)',
      'Severe volume depletion, profound hypotension, or severe uncorrected hypokalemia/hyponatremia',
      'Hepatic coma or pre-coma states prior to correcting electrolyte imbalance',
    ],
    precautions: [
      'Hepatic cirrhosis: brisk diuresis or hypokalemia can precipitate hepatic encephalopathy.',
      'Chronic kidney disease: higher doses may be needed because reduced OAT secretion limits luminal delivery.',
      'Elderly patients: heightened susceptibility to falls, dehydration, and thromboembolism.',
      'Diabetes mellitus: modest hyperglycemia may occur (hypokalemia impairs insulin release).',
    ],
    interactions: [
      {
        interactingDrug: 'Digoxin',
        severity: 'Major',
        mechanism: 'Furosemide-induced hypokalemia and hypomagnesemia enhance digoxin binding to Na⁺/K⁺-ATPase.',
        effect: 'Markedly increases risk of digoxin-induced arrhythmias.',
        management: 'Monitor serum K⁺, Mg²⁺, ECG, and digoxin levels carefully.',
      },
      {
        interactingDrug: 'Aminoglycosides (e.g., Gentamicin)',
        severity: 'Major',
        mechanism: 'Additive toxicity on inner ear stria vascularis/hair cells and renal tubules.',
        effect: 'Increased risk of permanent ototoxicity and nephrotoxicity.',
        management: 'Avoid combination when alternatives exist; monitor hearing and renal function.',
      },
      {
        interactingDrug: 'NSAIDs (e.g., Ibuprofen, Indomethacin)',
        severity: 'Moderate',
        mechanism: 'Inhibit renal COX-mediated vasodilatory prostaglandin (PGE₂) synthesis and compete at OATs.',
        effect: 'Blunts diuretic and antihypertensive efficacy; increases acute kidney injury risk.',
        management: 'Minimize concurrent NSAID exposure; monitor weight, BP, and creatinine.',
      },
      {
        interactingDrug: 'Lithium',
        severity: 'Major',
        mechanism: 'Volume depletion triggers compensatory proximal tubular reabsorption of Na⁺ and Li⁺.',
        effect: 'Elevated serum lithium and toxicity risk.',
        management: 'Avoid if possible or closely monitor serum lithium.',
      },
    ],
    monitoring: [
      'Serum electrolytes (Na⁺, K⁺, Cl⁻, Mg²⁺, Ca²⁺) and bicarbonate at baseline and periodically',
      'Renal function tests (serum creatinine, BUN) and urine output / daily body weight',
      'Blood pressure (including orthostatic readings) and volume status',
      'Serum uric acid and blood glucose in at-risk individuals',
      'Auditory symptoms (tinnitus, muffled hearing) during high-dose parenteral therapy',
    ],
    pharmacokinetics: {
      routes: ['Oral (PO)', 'Intravenous (IV)', 'Intramuscular (IM)'],
      absorption: 'Rapid but variable oral absorption from the GI tract; food slightly delays peak.',
      bioavailability: '40–65% (wide inter-individual range: ~10–90%)',
      onset: 'PO: 30–60 min · IV: ~5 min',
      peak: 'PO: 1–2 hr · IV: ~30 min',
      distribution: 'Confined largely to vascular space (Vd ≈ 0.1–0.2 L/kg); crosses placenta and enters breast milk in small amounts.',
      proteinBinding: '91–99% (predominantly albumin)',
      metabolism: 'Minimal hepatic/renal glucuronidation (~10–20%); mostly excreted unchanged.',
      excretion: 'Primarily renal via active proximal tubular secretion (OAT1/OAT3, ~50–80% after IV); remainder biliary/fecal.',
      halfLife: '0.5–2.0 hr (prolonged to 9–24 hr in severe renal failure)',
      duration: 'PO: 6–8 hr · IV: ~2 hr',
      clinicalNote:
        'Because furosemide is >95% bound to albumin, hypoalbuminemia (e.g., nephrotic syndrome) and accumulated organic acids in CKD reduce luminal delivery to NKCC2.',
      curveShape: {
        tPeakRatio: 0.22,
        tHalfRatio: 0.36,
        mecRatio: 0.24,
        mtcRatio: 0.82,
        peakRatio: 0.68,
        labelXMax: '12 hr',
      },
    },
    examKit: {
      highYieldPoints: [
        'Site of action: Thick ascending limb (TAL) of the loop of Henle (luminal face).',
        'Must enter tubular lumen via OAT1/OAT3 secretion — not simple glomerular filtration.',
        'NSAIDs blunt furosemide efficacy by blocking renal PGE₂ synthesis.',
        'Causes hypocalcemia ("Loops Lose Calcium"), contrasting with thiazides which retain Ca²⁺.',
        'Mnemonic for classic adverse effects: OH DANG! (Ototoxicity, Hypokalemia, Dehydration, Allergy, Nephritis, Gout).',
      ],
      twoMark: [
        {
          question: 'Why are loop diuretics called "high-ceiling" diuretics?',
          answer:
            'They produce a steep dose-response curve with a very high maximal natriuretic effect, inhibiting reabsorption of up to 20–25% of filtered sodium in the thick ascending limb—far more than thiazide (5–10%) or potassium-sparing (1–3%) diuretics.',
        },
        {
          question: 'How does furosemide cause hypocalcemia?',
          answer:
            'By inhibiting NKCC2, furosemide stops intracellular K⁺ entry and subsequent K⁺ back-diffusion through ROMK channels. This abolishes the lumen-positive transepithelial electrical potential normally needed to drive paracellular Ca²⁺ (and Mg²⁺) reabsorption.',
        },
        {
          question: 'Why is IV furosemide effective immediately in acute pulmonary edema before urine output peaks?',
          answer:
            'IV furosemide rapidly stimulates renal prostaglandin (PGE₂) synthesis, causing systemic venodilation within minutes. This increases venous capacitance and decreases left ventricular preload before peak diuresis occurs at ~30 minutes.',
        },
      ],
      fiveMark: [
        {
          question: 'Explain the mechanism of furosemide-induced hypokalemia and metabolic alkalosis.',
          answer:
            'Inhibition of NKCC2 in the TAL dramatically increases delivery of Na⁺ and water to the distal convoluted tubule and cortical collecting duct. Concurrently, extracellular volume loss triggers the RAAS cascade, raising plasma aldosterone. In collecting duct principal cells, excess luminal Na⁺ is reabsorbed via ENaC channels without equivalent Cl⁻, generating a strongly lumen-negative electrical potential. This negative charge plus aldosterone-stimulated basolateral Na⁺/K⁺-ATPase pulls intracellular K⁺ into the lumen via ROMK channels (hypokalemia). In neighboring α-intercalated cells, aldosterone stimulates apical H⁺-ATPase to secrete H⁺ into urine while returning HCO₃⁻ to blood, which—combined with contraction of ECF volume around existing HCO₃⁻—causes contraction metabolic alkalosis.',
          keyPoints: [
            'High distal Na⁺ delivery + aldosterone activation',
            'ENaC uptake generates lumen-negative potential',
            'ROMK-mediated K⁺ secretion → hypokalemia',
            'α-intercalated cell H⁺-ATPase secretion + volume contraction → metabolic alkalosis',
          ],
        },
      ],
      tenMark: [
        {
          question: 'Classify diuretics. Discuss the mechanism of action, pharmacokinetics, therapeutic uses, adverse effects, and drug interactions of furosemide.',
          answer:
            '1. Classification of Diuretics: (a) High-ceiling/Loop diuretics (furosemide, bumetanide, torsemide, ethacrynic acid); (b) Thiazides & thiazide-like (hydrochlorothiazide, chlorthalidone, indapamide); (c) Potassium-sparing diuretics (spironolactone, eplerenone, amiloride, triamterene); (d) Carbonic anhydrase inhibitors (acetazolamide); (e) Osmotic diuretics (mannitol).\n\n2. Mechanism of Action: Furosemide reaches the proximal tubule bound to albumin and is actively secreted into the lumen by OAT1/OAT3. In the thick ascending limb (TAL), it reversibly binds the Cl⁻ site of the apical Na⁺/K⁺/2Cl⁻ cotransporter (NKCC2). Blocking NKCC2 retains ~20–25% of filtered Na⁺ in the lumen, abolishes the corticomedullary osmotic gradient (reducing collecting duct water reabsorption), and eliminates K⁺ recycling via ROMK—collapsing the lumen-positive potential and promoting Ca²⁺/Mg²⁺ excretion. It also boosts renal PGE₂ synthesis, producing early venodilation and blunting tubuloglomerular feedback at the macula densa.\n\n3. Pharmacokinetics: Oral bioavailability ~40–65% (variable), onset 30–60 min PO / 5 min IV, 91–99% albumin-bound, minimal glucuronidation, renal OAT secretion, t½ 0.5–2 hr (prolonged in renal failure), duration 6–8 hr PO / 2 hr IV.\n\n4. Therapeutic Uses: Acute pulmonary edema, CHF congestion, cirrhotic ascites, nephrotic edema, hypertension in CKD/fluid overload, acute hypercalcemia (with IV saline).\n\n5. Adverse Effects & Interactions: Hypokalemia, metabolic alkalosis, hyponatremia, hypomagnesemia, hypocalcemia, dehydration/hypotension, hyperuricemia/gout, ototoxicity (NKCC1 block), interstitial nephritis. Key interactions: digoxin (arrhythmias via ↓K⁺), aminoglycosides (↑ototoxicity), NSAIDs (↓PGE₂ blunts effect), lithium (↑toxicity).',
        },
      ],
      mnemonics: [
        {
          title: 'Classic Loop Diuretic ADRs',
          acronym: 'OH DANG!',
          breakdown:
            'O – Ototoxicity · H – Hypokalemia · D – Dehydration · A – Allergy (sulfonamide) · N – Nephritis (interstitial) · G – Gout (hyperuricemia)',
        },
        {
          title: 'Calcium Handling Rule',
          acronym: 'Loops Lose Ca²⁺',
          breakdown:
            'Loop diuretics increase urinary Ca²⁺ excretion (unlike thiazides, which promote Ca²⁺ reabsorption).',
        },
      ],
      flashcards: [
        {
          id: 'fc-fur-1',
          topic: 'Target',
          front: 'What exact transporter and binding site does furosemide inhibit?',
          back: 'The apical Na⁺/K⁺/2Cl⁻ cotransporter (NKCC2 / SLC12A1) in the thick ascending limb, competitively at its chloride-binding site.',
        },
        {
          id: 'fc-fur-2',
          topic: 'Delivery',
          front: 'How does furosemide reach its luminal site of action despite >95% albumin binding?',
          back: 'Active secretion by proximal tubular organic anion transporters (OAT1 and OAT3), not primarily by glomerular filtration.',
        },
        {
          id: 'fc-fur-3',
          topic: 'Electrolytes',
          front: 'How do loop diuretics affect urinary Ca²⁺ and Mg²⁺ excretion?',
          back: 'They increase excretion of both Ca²⁺ and Mg²⁺ by abolishing the lumen-positive transepithelial potential needed for paracellular reabsorption.',
        },
        {
          id: 'fc-fur-4',
          topic: 'ADR Mechanism',
          front: 'Which inner-ear transporter explains furosemide-induced ototoxicity?',
          back: 'NKCC1 in the cochlear stria vascularis, altering endolymph K⁺/Na⁺/Cl⁻ composition and causing hair-cell dysfunction.',
        },
        {
          id: 'fc-fur-5',
          topic: 'Interaction',
          front: 'Why do NSAIDs reduce the diuretic response to furosemide?',
          back: 'NSAIDs inhibit renal COX-mediated synthesis of vasodilatory prostaglandins (PGE₂) that enhance renal blood flow and also compete at OAT transporters.',
        },
      ],
      mcqs: [
        {
          id: 'mcq-fur-1',
          difficulty: 'Recall',
          question: 'Which nephron segment is the primary site of action of furosemide?',
          options: [
            'Proximal convoluted tubule',
            'Thick ascending limb of the loop of Henle',
            'Early distal convoluted tubule',
            'Inner medullary collecting duct',
          ],
          correctIndex: 1,
          explanation:
            'Furosemide acts primarily on the luminal (apical) membrane of the thick ascending limb (TAL) of the loop of Henle by inhibiting NKCC2.',
        },
        {
          id: 'mcq-fur-2',
          difficulty: 'Application',
          question: 'A patient taking digoxin and furosemide develops ventricular arrhythmias. Which electrolyte disturbance most directly predisposes to this?',
          options: ['Hyperkalemia', 'Hypercalcemia', 'Hypokalemia', 'Hypermagnesemia'],
          correctIndex: 2,
          explanation:
            'Loop diuretics promote distal K⁺ loss. Low extracellular K⁺ increases digoxin binding affinity to myocardial Na⁺/K⁺-ATPase, precipitously raising arrhythmia risk.',
        },
        {
          id: 'mcq-fur-3',
          difficulty: 'Exam',
          question: 'Which drug co-administration most strongly increases the risk of irreversible ototoxicity with high-dose IV furosemide?',
          options: ['Lisinopril', 'Gentamicin', 'Omeprazole', 'Metformin'],
          correctIndex: 1,
          explanation:
            'Aminoglycosides like gentamicin have synergistic ototoxicity with loop diuretics due to combined injury to the cochlear stria vascularis and hair cells.',
        },
      ],
      viva: [
        {
          question: 'Why does furosemide fail to work well when a patient starts taking high-dose indomethacin?',
          answer:
            'Indomethacin inhibits COX-mediated renal PGE₂ production, reducing renal cortical blood flow, and also competes with furosemide for proximal tubular OAT secretion.',
        },
        {
          question: 'Name one loop diuretic that can be used in a patient with severe sulfonamide allergy.',
          answer: 'Ethacrynic acid, which is a phenoxyacetic acid derivative rather than a sulfonamide (note it carries a higher ototoxicity risk).',
        },
      ],
    },
    references: [
      {
        title: 'FDA Prescribing Information — Lasix (Furosemide) Tablets & Injection',
        source: 'U.S. Food and Drug Administration (DailyMed / Drugs@FDA)',
        type: 'FDA / Label',
        url: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=016273',
      },
      {
        title: 'Goodman & Gilman’s The Pharmacological Basis of Therapeutics — Regulation of Renal Excretory Function',
        source: 'McGraw Hill Education',
        type: 'Textbook / Monograph',
      },
      {
        title: 'WHO Model List of Essential Medicines — Furosemide',
        source: 'World Health Organization',
        type: 'WHO',
        url: 'https://list.essentialmeds.org/',
      },
      {
        title: 'StatPearls: Furosemide Pharmacology & Clinical Review',
        source: 'NCBI Bookshelf / PubMed',
        type: 'PubMed / Literature',
        url: 'https://www.ncbi.nlm.nih.gov/books/NBK499921/',
      },
    ],
    uncertaintyFlags: [
      'Exact oral bioavailability varies widely between individuals (10–90%, commonly cited as ~50%), so clinical references emphasize individual titration.',
      'Pharmacokinetic concentration-time curve in the dashboard is an illustrative schematic profile, not a patient dosing predictor.',
    ],
    disclaimer: MEDICAL_DISCLAIMER,
  },
  storyboardData: {
    threeD: {
      architecture: 'transporter_pore',
      targetLabel: 'NKCC2 Cotransporter (SLC12A1)',
      ligandLabel: 'Furosemide',
      bindingSiteLabel: 'Luminal Cl⁻ Binding Pocket',
      membranePresent: true,
      ionLabels: ['Na⁺', 'K⁺', 'Cl⁻'],
      primaryHex: '#3B82F6',
      ligandHex: '#06B6D4',
      offTargetNote: 'Cochlear NKCC1 isoform shares the homologous Cl⁻ pocket, explaining high-dose ototoxicity.',
    },
    scenes: [
      {
        id: 'fur-s1',
        sceneNumber: 1,
        key: 'normal_physiology',
        shortLabel: 'Normal',
        title: 'Normal Sodium Reabsorption in the TAL',
        location: 'Thick Ascending Limb of Loop of Henle',
        stageTemplate: 'nephron',
        compartments: {
          topLabel: 'Tubular Lumen (Urine · +8 mV)',
          middleLabel: 'TAL Epithelial Cell (Apical Membrane)',
          bottomLabel: 'Medullary Interstitium & Blood (Hypertonic)',
        },
        durationSec: 7,
        subtitle: 'NKCC2 steadily pulls 1 Na⁺, 1 K⁺, and 2 Cl⁻ from the urine lumen back into the kidney cell.',
        narration: {
          simple:
            'Normally, inside the kidney loop of Henle, the NKCC2 transporter pulls sodium, potassium, and chloride out of the forming urine and back into the cell. This keeps the surrounding kidney tissue salty so water can be conserved.',
          bpharm:
            'In the thick ascending limb (TAL), the luminal NKCC2 symporter normally reabsorbs 1 Na⁺, 1 K⁺, and 2 Cl⁻ (~25% of filtered Na⁺), powered by basolateral Na⁺/K⁺-ATPase. Potassium recycles back through ROMK channels, generating a +8 mV lumen-positive charge that pushes Ca²⁺ and Mg²⁺ between cells into blood.',
          advanced:
            'Driven by the low intracellular [Na⁺] maintained by basolateral Na⁺/K⁺-ATPase, apical NKCC2 (SLC12A1) executes electroneutral 1 Na⁺:1 K⁺:2 Cl⁻ cotransport across the water-impermeable TAL. Apical ROMK (Kir1.1) K⁺ efflux creates the lumen-positive transepithelial potential driving claudin-16/19 paracellular Ca²⁺/Mg²⁺ reabsorption and establishing the single effect of countercurrent multiplication.',
        },
        keySteps: [
          'Tubular filtrate delivers Na⁺, K⁺, and Cl⁻ into the water-impermeable TAL',
          'NKCC2 cotransports 1 Na⁺ : 1 K⁺ : 2 Cl⁻ across the apical membrane',
          'K⁺ recycles via ROMK creating a +8 mV lumen-positive charge',
          'Basolateral Na⁺/K⁺-ATPase pumps Na⁺ into blood, concentrating the medulla',
        ],
        evidenceNote: 'Established renal physiology (Goodman & Gilman; Guyton & Hall).',
        ligandDocked: false,
        receptorState3d: 'resting',
        nodes: [
          { id: 'na', label: 'Na⁺', sublabel: '1 ion', kind: 'ion', x: 30, y: 20, state: 'normal', colorHint: 'cyan', compartment: 'Lumen', role: 'Filtered sodium', mechanismDetail: 'Provides the electrochemical gradient powering NKCC2.' },
          { id: 'cl', label: '2 Cl⁻', sublabel: '2 ions', kind: 'ion', x: 46, y: 17, state: 'normal', colorHint: 'slate', compartment: 'Lumen', role: 'Filtered chloride', mechanismDetail: 'Binds the Cl⁻ pocket on NKCC2 required for symport cycling.' },
          { id: 'k', label: 'K⁺', sublabel: '1 ion', kind: 'ion', x: 60, y: 21, state: 'normal', colorHint: 'amber', compartment: 'Lumen', role: 'Filtered potassium', mechanismDetail: 'Cotransported in and partially recycled via ROMK.' },
          { id: 'nkcc2', label: 'NKCC2', sublabel: 'Na⁺/K⁺/2Cl⁻', kind: 'transporter', x: 44, y: 47, state: 'normal', colorHint: 'cobalt', compartment: 'Apical membrane', role: 'Primary TAL symporter', mechanismDetail: 'Reabsorbs ~20–25% of filtered NaCl electroneutrally.' },
          { id: 'romk', label: 'ROMK', sublabel: 'K⁺ channel', kind: 'receptor_ion', x: 70, y: 47, state: 'normal', colorHint: 'amber', compartment: 'Apical membrane', role: 'K⁺ recycling pore', mechanismDetail: 'Back-diffuses K⁺ into lumen to create a +8 mV positive charge.' },
          { id: 'ca', label: 'Ca²⁺ / Mg²⁺', sublabel: 'Paracellular', kind: 'ion', x: 86, y: 30, state: 'normal', colorHint: 'emerald', compartment: 'Tight junction', role: 'Divalent cations', mechanismDetail: 'Repelled through paracellular tight junctions by lumen-positive voltage.' },
          { id: 'atpase', label: 'Na⁺/K⁺-ATPase', sublabel: 'Basolateral pump', kind: 'enzyme', x: 34, y: 80, state: 'normal', colorHint: 'cobalt', compartment: 'Basolateral membrane', role: 'Primary gradient engine', mechanismDetail: 'Pumps 3 Na⁺ out to blood for 2 K⁺ in, consuming ATP.' },
          { id: 'medulla', label: 'Medullary Gradient', sublabel: 'Hypertonic', kind: 'effect_meter', x: 72, y: 81, state: 'normal', colorHint: 'emerald', compartment: 'Interstitium', role: 'Osmotic driver', mechanismDetail: 'Draws water out of the collecting duct to concentrate urine.', valueText: '1200 mOsm/L' },
        ],
        edges: [
          { id: 'e1', from: 'na', to: 'nkcc2', kind: 'transport', active: true, intensity: 'medium', stepIndex: 0 },
          { id: 'e2', from: 'cl', to: 'nkcc2', kind: 'transport', active: true, intensity: 'medium', stepIndex: 0 },
          { id: 'e3', from: 'k', to: 'nkcc2', kind: 'transport', active: true, intensity: 'medium', stepIndex: 0 },
          { id: 'e4', from: 'nkcc2', to: 'atpase', kind: 'transport', label: 'Na⁺ efflux', active: true, intensity: 'medium', stepIndex: 1 },
          { id: 'e5', from: 'nkcc2', to: 'romk', kind: 'transport', label: 'K⁺ recycle', active: true, intensity: 'medium', stepIndex: 2 },
          { id: 'e6', from: 'romk', to: 'k', kind: 'release', label: '+8 mV', active: true, intensity: 'medium', curve: 0.25, stepIndex: 2 },
          { id: 'e7', from: 'ca', to: 'medulla', kind: 'diffusion', label: 'Reabsorbed', active: true, intensity: 'low', curve: 0.2, stepIndex: 2 },
          { id: 'e8', from: 'atpase', to: 'medulla', kind: 'activate', label: '↑ NaCl', active: true, intensity: 'medium', stepIndex: 3 },
        ],
      },
      {
        id: 'fur-s2',
        sceneNumber: 2,
        key: 'pathophysiology',
        shortLabel: 'Disease',
        title: 'Excessive Salt & Fluid Retention (Edema / HF)',
        location: 'Heart Failure / Volume-Overloaded Nephron',
        stageTemplate: 'nephron',
        compartments: {
          topLabel: 'Tubular Lumen (Avid Salt Uptake)',
          middleLabel: 'Hyperactive TAL Epithelial Cell',
          bottomLabel: 'Congested Interstitium & Blood',
        },
        durationSec: 7,
        subtitle: 'In heart failure or cirrhosis, activated RAAS drives excessive NaCl reabsorption and fluid buildup.',
        narration: {
          simple:
            'In heart failure or kidney disease, the body senses poor blood flow and tells the kidney to hold onto extra salt and water. Fluid piles up in the lungs and ankles, causing swelling and shortness of breath.',
          bpharm:
            'Reduced effective arterial blood volume activates the sympathetic system and RAAS (angiotensin II, aldosterone). Avid sodium and water reabsorption expands extracellular fluid volume, elevating central venous pressure, capillary hydrostatic pressure, and causing pulmonary or peripheral edema.',
          advanced:
            'Neurohormonal overdrive (↑ Ang II, norepinephrine, aldosterone, AVP) upregulates tubular Na⁺ transporter expression and activity—including NKCC2 phosphorylation—driving positive sodium balance. Rising intravascular hydrostatic pressure exceeds oncotic pressure (Starling imbalance), driving interstitial transudation into pulmonary alveoli and dependent tissues.',
        },
        keySteps: [
          'Reduced effective perfusion triggers RAAS and aldosterone release',
          'NKCC2 and basolateral Na⁺/K⁺-ATPase avidly reabsorb NaCl',
          'Water retention expands intravascular and venous volume',
          'Hydrostatic congestion produces pulmonary and peripheral edema',
        ],
        evidenceNote: 'Established pathophysiology of edematous states (HF, cirrhosis, nephrotic syndrome).',
        ligandDocked: false,
        receptorState3d: 'hyperactive',
        nodes: [
          { id: 'raas', label: 'RAAS / Ang II', sublabel: 'Overactive', kind: 'mediator', x: 16, y: 24, state: 'hyperactive', colorHint: 'rose', compartment: 'Systemic / Peritubular', role: 'Neurohormonal signal', mechanismDetail: 'Activated by reduced renal perfusion or low effective arterial blood volume.' },
          { id: 'na', label: 'Excess Na⁺/Cl⁻', sublabel: 'Retained', kind: 'ion', x: 46, y: 20, state: 'elevated', colorHint: 'amber', compartment: 'Lumen', role: 'Filtered sodium load', mechanismDetail: 'Rapidly pulled back into the circulation instead of excreted.' },
          { id: 'nkcc2', label: 'NKCC2', sublabel: 'Upregulated', kind: 'transporter', x: 46, y: 47, state: 'hyperactive', colorHint: 'rose', compartment: 'Apical membrane', role: 'Overdriven symporter', mechanismDetail: 'Reabsorbs excessive Na⁺, K⁺, and Cl⁻ during neurohormonal activation.' },
          { id: 'atpase', label: 'Na⁺/K⁺-ATPase', sublabel: 'High flux', kind: 'enzyme', x: 46, y: 78, state: 'hyperactive', colorHint: 'amber', compartment: 'Basolateral membrane', role: 'Sodium pump', mechanismDetail: 'Moves excess Na⁺ into the bloodstream.' },
          { id: 'vol', label: 'ECF Volume', sublabel: 'Expanded', kind: 'effect_meter', x: 78, y: 72, state: 'elevated', colorHint: 'rose', compartment: 'Circulation', role: 'Blood volume', mechanismDetail: 'Water follows retained Na⁺, raising venous pressure and preload.', valueText: '▲ High' },
          { id: 'edema', label: 'Pulmonary Edema', sublabel: 'Congestion', kind: 'organelle', x: 80, y: 34, state: 'damaged', colorHint: 'rose', compartment: 'Lungs / Tissues', role: 'Clinical consequence', mechanismDetail: 'Excess fluid leaks into alveoli and interstitial spaces.' },
        ],
        edges: [
          { id: 'e1', from: 'raas', to: 'nkcc2', kind: 'activate', label: '↑ Stimulation', active: true, intensity: 'high', stepIndex: 0 },
          { id: 'e2', from: 'na', to: 'nkcc2', kind: 'transport', label: 'Avid uptake', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e3', from: 'nkcc2', to: 'atpase', kind: 'transport', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e4', from: 'atpase', to: 'vol', kind: 'activate', label: '↑ Na⁺ + H₂O', active: true, intensity: 'high', stepIndex: 2 },
          { id: 'e5', from: 'vol', to: 'edema', kind: 'activate', label: '↑ Preload / Pressure', active: true, intensity: 'high', stepIndex: 3 },
        ],
      },
      {
        id: 'fur-s3',
        sceneNumber: 3,
        key: 'drug_administration',
        shortLabel: 'Delivery',
        title: 'Active Tubular Secretion to the Luminal Target',
        location: 'Peritubular Capillary → Proximal Tubule → TAL',
        stageTemplate: 'nephron',
        compartments: {
          topLabel: 'Tubular Lumen (Active Delivery Route)',
          middleLabel: 'Proximal Tubule / TAL Epithelium',
          bottomLabel: 'Peritubular Capillary (Blood)',
        },
        durationSec: 6.5,
        subtitle: 'Bound tightly to albumin, furosemide enters the urine via OAT1/OAT3 pumps to reach NKCC2.',
        narration: {
          simple:
            'After oral or IV dosing, furosemide rides in the blood attached to albumin protein. Because it is too large to filter freely, special OAT1/OAT3 pumps in the kidney actively push furosemide directly into the urine tube so it can float down to its target.',
          bpharm:
            'Furosemide is 91–99% bound to plasma albumin, so very little undergoes glomerular filtration. Instead, it is actively secreted across proximal convoluted tubule cells by basolateral organic anion transporters (OAT1/OAT3) into the tubular lumen, then flows downstream to reach the luminal face of NKCC2 in the TAL.',
          advanced:
            'Following absorption (PO F ≈ 50%) or IV injection, albumin-bound furosemide dissociates briefly at the proximal tubular peritubular membrane for uptake via OAT1/OAT3 and apical efflux via MRP2/MRP4 into tubular fluid. Consequently, hypoalbuminemia or competing organic anions (NSAIDs, probenecid, uremic toxins) reduce luminal drug delivery and shift the dose-response curve rightward.',
        },
        keySteps: [
          'Furosemide circulates in blood bound 91–99% to albumin',
          'Minimal drug passes through the glomerulus by filtration',
          'OAT1/OAT3 actively secretes furosemide into the proximal lumen',
          'Drug flows in tubular fluid to the luminal side of the TAL',
        ],
        evidenceNote: 'Established pharmacokinetic delivery route explaining CKD/NSAID resistance.',
        ligandDocked: false,
        receptorState3d: 'resting',
        nodes: [
          { id: 'blood-drug', label: 'Furosemide + Albumin', sublabel: '95% bound', kind: 'drug', x: 18, y: 78, state: 'entering', colorHint: 'cyan', compartment: 'Blood', role: 'Administered drug', mechanismDetail: 'Weak organic acid circulating bound to plasma albumin.' },
          { id: 'oat', label: 'OAT1 / OAT3', sublabel: 'Secretion pump', kind: 'transporter', x: 40, y: 49, state: 'activated', colorHint: 'cobalt', compartment: 'Proximal tubule', role: 'Organic anion transporter', mechanismDetail: 'Actively transfers furosemide from blood into the tubular lumen.' },
          { id: 'free-drug', label: 'Free Furosemide', sublabel: 'In filtrate', kind: 'drug', x: 56, y: 20, state: 'entering', colorHint: 'cyan', compartment: 'Tubular lumen', role: 'Unbound luminal drug', mechanismDetail: 'Now able to reach the extracellular/luminal binding pocket of NKCC2.' },
          { id: 'nkcc2', label: 'NKCC2', sublabel: 'Downstream target', kind: 'transporter', x: 78, y: 49, state: 'hyperactive', colorHint: 'amber', compartment: 'TAL apical membrane', role: 'Molecular target', mechanismDetail: 'Awaiting luminal interaction at its Cl⁻-binding site.' },
          { id: 'pge2', label: 'Renal PGE₂', sublabel: 'Early surge', kind: 'mediator', x: 78, y: 80, state: 'activated', colorHint: 'emerald', compartment: 'Vasculature', role: 'Vasodilatory prostaglandin', mechanismDetail: 'Causes rapid venodilation and preload drop within minutes of IV dosing.' },
        ],
        edges: [
          { id: 'e1', from: 'blood-drug', to: 'oat', kind: 'transport', label: 'Active secretion', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e2', from: 'oat', to: 'free-drug', kind: 'release', label: 'Into lumen', active: true, intensity: 'high', stepIndex: 2 },
          { id: 'e3', from: 'free-drug', to: 'nkcc2', kind: 'diffusion', label: 'Flows to TAL', active: true, intensity: 'high', stepIndex: 3 },
          { id: 'e4', from: 'blood-drug', to: 'pge2', kind: 'activate', label: '↑ COX-2 PGE₂', active: true, intensity: 'low', curve: -0.15, stepIndex: 3 },
        ],
      },
      {
        id: 'fur-s4',
        sceneNumber: 4,
        key: 'drug_target_interaction',
        shortLabel: 'Binding',
        title: 'Competitive Blockade at the NKCC2 Cl⁻ Site',
        location: 'TAL Apical Membrane',
        stageTemplate: 'nephron',
        compartments: {
          topLabel: 'Tubular Lumen (Ions Blocked Outside)',
          middleLabel: 'NKCC2 Binding Pocket (Occluded)',
          bottomLabel: 'TAL Cytosol',
        },
        durationSec: 7,
        subtitle: 'Furosemide docks inside the Cl⁻-binding pocket of NKCC2, locking the cotransporter.',
        narration: {
          simple:
            'Furosemide slips straight into the exact spot on the NKCC2 transporter where chloride normally lands. Like putting a wedge in a revolving door, it stops sodium, potassium, and chloride from crossing.',
          bpharm:
            'At the apical membrane of the TAL, furosemide reversibly and competitively occupies the chloride-binding site of NKCC2. Because all four ions must bind to trigger the conformational shift, blocking Cl⁻ halts the entire Na⁺/K⁺/2Cl⁻ transport cycle.',
          advanced:
            'Cryo-EM and mutagenesis studies place the furosemide sulfamoyl-carboxylate scaffold within the outward-open ion-translocation vestibule of NKCC2, overlapping the secondary Cl⁻ coordination site. This competitively locks NKCC2 in an outward-facing, translocation-incompetent state with reversible binding kinetics.',
        },
        keySteps: [
          'Furosemide approaches the outward-open luminal vestibule of NKCC2',
          'Reversibly competes with Cl⁻ for the chloride-binding pocket',
          'NKCC2 locks in an inactive outward-facing conformation',
          'Na⁺, K⁺, and 2 Cl⁻ remain trapped inside the tubular lumen',
        ],
        evidenceNote: 'Established reversible competitive mechanism (FDA label; SLC12A1 structural biology).',
        ligandDocked: true,
        receptorState3d: 'blocked',
        nodes: [
          { id: 'na', label: 'Na⁺', sublabel: 'Blocked', kind: 'ion', x: 24, y: 20, state: 'elevated', colorHint: 'cyan', compartment: 'Lumen', role: 'Trapped sodium', mechanismDetail: 'Cannot enter without coupled Cl⁻ binding.' },
          { id: 'cl', label: '2 Cl⁻', sublabel: 'Displaced', kind: 'ion', x: 39, y: 17, state: 'elevated', colorHint: 'slate', compartment: 'Lumen', role: 'Displaced chloride', mechanismDetail: 'Outcompeted at the Cl⁻ pocket by furosemide.' },
          { id: 'drug', label: 'Furosemide', sublabel: 'Cl⁻-site blocker', kind: 'drug', x: 54, y: 31, state: 'activated', colorHint: 'cyan', compartment: 'Binding cleft', role: 'Competitive inhibitor', mechanismDetail: 'Reversibly occupies the chloride-binding pocket of NKCC2.' },
          { id: 'nkcc2', label: 'NKCC2', sublabel: 'LOCKED', kind: 'transporter', x: 52, y: 55, state: 'blocked', colorHint: 'rose', compartment: 'Apical membrane', role: 'Inhibited transporter', mechanismDetail: 'Locked in outward-facing state; symport ceases.', valueText: 'Blocked' },
          { id: 'k', label: 'K⁺', sublabel: 'Blocked', kind: 'ion', x: 74, y: 22, state: 'elevated', colorHint: 'amber', compartment: 'Lumen', role: 'Trapped potassium', mechanismDetail: 'Stays in tubular urine; intracellular K⁺ recycling drops.' },
          { id: 'cell', label: 'TAL Cytosol', sublabel: '↓ NaCl influx', kind: 'cell', x: 52, y: 83, state: 'reduced', colorHint: 'slate', compartment: 'Intracellular', role: 'Cytosolic pool', mechanismDetail: 'Reduced luminal ion entry lowers transcellular salt flux.' },
        ],
        edges: [
          { id: 'e1', from: 'drug', to: 'nkcc2', kind: 'bind', label: 'Competitive bind', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e2', from: 'cl', to: 'nkcc2', kind: 'inhibit', label: 'Displaced', active: true, intensity: 'medium', stepIndex: 1 },
          { id: 'e3', from: 'na', to: 'nkcc2', kind: 'inhibit', label: 'Blocked', active: true, intensity: 'low', stepIndex: 2 },
          { id: 'e4', from: 'k', to: 'nkcc2', kind: 'inhibit', label: 'Blocked', active: true, intensity: 'low', stepIndex: 2 },
          { id: 'e5', from: 'nkcc2', to: 'cell', kind: 'inhibit', label: 'Halted symport', active: false, intensity: 'low', stepIndex: 3 },
        ],
      },
      {
        id: 'fur-s5',
        sceneNumber: 5,
        key: 'molecular_mechanism',
        shortLabel: 'Mechanism',
        title: 'Gradient Washout & Loss of Positive Potential',
        location: 'TAL & Renal Medulla',
        stageTemplate: 'nephron',
        compartments: {
          topLabel: 'Tubular Lumen (High NaCl · Potential Drops to ~0 mV)',
          middleLabel: 'TAL Epithelial Barrier',
          bottomLabel: 'Diluted Medullary Interstitium',
        },
        durationSec: 7.5,
        subtitle: 'Stopping NKCC2 weakens the salty medulla and stops Ca²⁺/Mg²⁺ paracellular reabsorption.',
        narration: {
          simple:
            'With the pump blocked, the salt gradient in the kidney tissue washes out, so the collecting duct cannot pull water back into the body. At the same time, losing potassium recycling lets calcium and magnesium stay in the urine too.',
          bpharm:
            'Two cascading effects occur: first, halting NaCl delivery to the medulla dissipates the hypertonic osmotic gradient, markedly impairing ADH-driven water reabsorption downstream. Second, reduced K⁺ entry lowers ROMK back-diffusion, eliminating the lumen-positive charge and inhibiting paracellular reabsorption of Ca²⁺ and Mg²⁺.',
          advanced:
            'Collapse of transcellular NaCl efflux abolishes the single effect of countercurrent multiplication and washes out medullary tonicity (osmolality falls from ~1200 toward ~400 mOsm/L), blunting free-water clearance regardless of circulating AVP. Simultaneously, abolition of the lumen-positive voltage eliminates the driving force across claudin-16/19 channels, producing marked calciuria and magnesiuria, while macula densa NKCC2 inhibition disables tubuloglomerular feedback and stimulates juxtaglomerular renin release.',
        },
        keySteps: [
          'NKCC2 inhibition retains Na⁺, Cl⁻, and K⁺ in the luminal stream',
          'ROMK K⁺ recycling falls → lumen-positive voltage collapses',
          'Paracellular Ca²⁺ & Mg²⁺ reabsorption drops (excreted in urine)',
          'Medullary hypertonicity washes out → collecting duct retains water',
        ],
        evidenceNote: 'Established downstream tubular physiology of loop diuretics.',
        ligandDocked: true,
        receptorState3d: 'blocked',
        nodes: [
          { id: 'nkcc2', label: 'NKCC2', sublabel: 'Inhibited', kind: 'transporter', x: 24, y: 48, state: 'blocked', colorHint: 'rose', compartment: 'Apical membrane', role: 'Blocked symporter', mechanismDetail: 'Furosemide bound at Cl⁻ site.' },
          { id: 'lumen-ions', label: 'Na⁺ · Cl⁻ · K⁺', sublabel: '↑ Luminal load', kind: 'ion', x: 48, y: 20, state: 'elevated', colorHint: 'cyan', compartment: 'Lumen', role: 'Excreted electrolytes', mechanismDetail: 'Up to 20–25% of filtered Na⁺ stays in urine.' },
          { id: 'romk', label: 'ROMK', sublabel: '↓ K⁺ efflux', kind: 'receptor_ion', x: 52, y: 48, state: 'reduced', colorHint: 'amber', compartment: 'Apical membrane', role: 'Reduced recycling', mechanismDetail: 'Lumen-positive potential drops from +8 mV toward 0 mV.' },
          { id: 'camg', label: 'Ca²⁺ & Mg²⁺', sublabel: 'Stay in urine', kind: 'ion', x: 78, y: 20, state: 'elevated', colorHint: 'amber', compartment: 'Lumen', role: 'Unreabsorbed cations', mechanismDetail: 'Without positive repulsion, Ca²⁺ and Mg²⁺ are excreted.' },
          { id: 'medulla', label: 'Medullary Gradient', sublabel: 'Washed out', kind: 'effect_meter', x: 34, y: 80, state: 'reduced', colorHint: 'cyan', compartment: 'Interstitium', role: 'Weakened osmotic pull', mechanismDetail: 'Osmolality drops sharply, blocking collecting-duct water retrieval.', valueText: '↓ 450 mOsm/L' },
          { id: 'h2o', label: 'H₂O Retained', sublabel: '↓ Reabsorption', kind: 'mediator', x: 76, y: 78, state: 'elevated', colorHint: 'cobalt', compartment: 'Collecting duct', role: 'Osmotic diuresis', mechanismDetail: 'Water remains in tubular fluid and exits as dilute, abundant urine.' },
        ],
        edges: [
          { id: 'e1', from: 'nkcc2', to: 'lumen-ions', kind: 'activate', label: 'Trapped in lumen', active: true, intensity: 'high', stepIndex: 0 },
          { id: 'e2', from: 'nkcc2', to: 'romk', kind: 'inhibit', label: '↓ K⁺ supply', active: true, intensity: 'medium', stepIndex: 1 },
          { id: 'e3', from: 'romk', to: 'camg', kind: 'inhibit', label: 'Loss of +8 mV', active: true, intensity: 'medium', stepIndex: 2 },
          { id: 'e4', from: 'nkcc2', to: 'medulla', kind: 'inhibit', label: '↓ Medullary NaCl', active: true, intensity: 'high', stepIndex: 3 },
          { id: 'e5', from: 'medulla', to: 'h2o', kind: 'activate', label: 'Less water reclaimed', active: true, intensity: 'high', stepIndex: 3 },
          { id: 'e6', from: 'lumen-ions', to: 'camg', kind: 'transport', label: 'Downstream flow', active: true, intensity: 'high', stepIndex: 3 },
        ],
      },
      {
        id: 'fur-s6',
        sceneNumber: 6,
        key: 'pharmacological_effect',
        shortLabel: 'Effect',
        title: 'Potent Diuresis & Relief of Congestion',
        location: 'Renal Outflow, Vasculature & Lungs',
        stageTemplate: 'nephron',
        compartments: {
          topLabel: 'Urine Output (Markedly Increased)',
          middleLabel: 'Hemodynamic & Volume Shift',
          bottomLabel: 'Target Organ Outcomes',
        },
        durationSec: 6.5,
        subtitle: 'Abundant salt and water excretion plus early venodilation rapidly clear pulmonary and peripheral edema.',
        narration: {
          simple:
            'Extra salt and water leave the body as increased urine output. Blood vessels relax slightly, fluid pressure in the lungs drops, and swelling fades so breathing becomes easier.',
          bpharm:
            'The combined result of high-ceiling natriuresis and PGE₂-mediated venodilation is a rapid fall in extracellular fluid volume, cardiac preload, and pulmonary capillary wedge pressure—relieving acute pulmonary edema, peripheral edema, ascites, and volume-dependent hypertension.',
          advanced:
            'Fractional excretion of sodium (FENa) rises up to 20–25%. Combined with acute venodilation (↑ venous capacitance), decreased left ventricular end-diastolic pressure shifts failing hearts leftward along the Frank–Starling curve, lowering alveolar transudation and systemic arterial pressure.',
        },
        keySteps: [
          'Urine volume and Na⁺/Cl⁻/Ca²⁺/Mg²⁺ excretion surge',
          'Intravascular & interstitial fluid volume decline',
          'PGE₂ venodilation + ↓ volume rapidly lower cardiac preload',
          'Pulmonary congestion, edema, and blood pressure decrease',
        ],
        evidenceNote: 'Established clinical pharmacodynamics across FDA-approved indications.',
        ligandDocked: true,
        receptorState3d: 'blocked',
        nodes: [
          { id: 'urine', label: 'Urine Output', sublabel: 'Natriuresis + Diuresis', kind: 'effect_meter', x: 24, y: 24, state: 'elevated', colorHint: 'cyan', compartment: 'Excretion', role: 'Primary renal output', mechanismDetail: 'Excretes up to 20–25% of filtered Na⁺ plus water.', valueText: '▲ 4–6×' },
          { id: 'ecf', label: 'ECF Volume', sublabel: 'Decongested', kind: 'effect_meter', x: 54, y: 46, state: 'restored', colorHint: 'emerald', compartment: 'Systemic', role: 'Plasma volume', mechanismDetail: 'Returns toward euvolemia; lowers hydrostatic pressure.', valueText: '↓ Normalized' },
          { id: 'veno', label: 'Venodilation', sublabel: 'PGE₂-mediated', kind: 'cell', x: 22, y: 74, state: 'activated', colorHint: 'cobalt', compartment: 'Capacitance veins', role: 'Rapid vascular effect', mechanismDetail: 'Increases venous pooling, dropping preload within minutes.' },
          { id: 'lungs', label: 'Clearer Lungs', sublabel: '↓ Wedge pressure', kind: 'organelle', x: 80, y: 28, state: 'restored', colorHint: 'emerald', compartment: 'Pulmonary', role: 'Therapeutic outcome', mechanismDetail: 'Alveolar edema resolves and oxygenation improves.', valueText: '↓ Preload' },
          { id: 'bp', label: 'Blood Pressure', sublabel: 'Reduced', kind: 'effect_meter', x: 80, y: 74, state: 'restored', colorHint: 'emerald', compartment: 'Systemic arteries', role: 'Hemodynamic outcome', mechanismDetail: 'Decreased plasma volume and cardiac filling pressure lower BP.', valueText: '↓ BP' },
        ],
        edges: [
          { id: 'e1', from: 'urine', to: 'ecf', kind: 'activate', label: 'Fluid cleared', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e2', from: 'veno', to: 'ecf', kind: 'activate', label: '↓ Venous return', active: true, intensity: 'medium', stepIndex: 2 },
          { id: 'e3', from: 'ecf', to: 'lungs', kind: 'activate', label: 'Relieves edema', active: true, intensity: 'high', stepIndex: 3 },
          { id: 'e4', from: 'ecf', to: 'bp', kind: 'activate', label: '↓ Pressure', active: true, intensity: 'medium', stepIndex: 3 },
        ],
      },
      {
        id: 'fur-s7',
        sceneNumber: 7,
        key: 'adr_overview',
        shortLabel: 'ADRs',
        title: 'Why Adverse Reactions Occur (Multi-Organ Map)',
        location: 'Collecting Duct, Inner Ear & Proximal Tubule',
        stageTemplate: 'nephron',
        compartments: {
          topLabel: 'Primary Action: NKCC2 Block & Volume Loss',
          middleLabel: 'Secondary Physiological Pathways',
          bottomLabel: 'Resulting Adverse Drug Reactions',
        },
        durationSec: 7.5,
        subtitle: 'Most ADRs are extensions of furosemide’s own mechanism: distal K⁺/H⁺ loss, OAT competition, and NKCC1 block.',
        narration: {
          simple:
            'Furosemide’s side effects come directly from how powerfully it works: extra sodium reaching the end of the kidney wastes potassium, competition at kidney pumps raises uric acid, and high doses can hit a twin pump in the inner ear.',
          bpharm:
            'Most furosemide ADRs are mechanism-based (Type A). Excess distal Na⁺ delivery + aldosterone causes hypokalemia and metabolic alkalosis; rapid ECF loss causes hypotension and hyperuricemia; and high plasma levels inhibit homologous cochlear NKCC1, causing ototoxicity. Select an ADR animation below to explore it closely.',
          advanced:
            'On-target renal consequences (hypokalemia, contraction alkalosis, hypomagnesemia, prerenal azotemia, urate retention) pair with isoform cross-reactivity against inner-ear NKCC1 (SLC12A2) in the stria vascularis. Inspect the dedicated Hypokalemia and Ototoxicity sub-animations for step-by-step pathophysiology.',
        },
        keySteps: [
          'Distal Na⁺ overload + aldosterone → Hypokalemia & metabolic alkalosis',
          'High IV exposure inhibits cochlear NKCC1 → Ototoxicity',
          'OAT competition + volume depletion → Hyperuricemia / gout',
          'Excessive diuresis → Dehydration & hypotension',
        ],
        evidenceNote: 'Select "ADR: Hypokalemia" or "ADR: Ototoxicity" below for dedicated mechanism animations.',
        ligandDocked: true,
        receptorState3d: 'off_target',
        nodes: [
          { id: 'core', label: 'Furosemide Action', sublabel: 'NKCC2 block', kind: 'drug', x: 50, y: 18, state: 'activated', colorHint: 'cyan', compartment: 'Origin', role: 'Trigger', mechanismDetail: 'Drives both therapeutic diuresis and predictable Type A ADRs.' },
          { id: 'hypok', label: 'Hypokalemia & Alkalosis', sublabel: 'Distal K⁺/H⁺ loss', kind: 'effect_meter', x: 18, y: 74, state: 'damaged', colorHint: 'rose', compartment: 'Collecting duct', role: 'High-alert ADR', mechanismDetail: 'Increases arrhythmia and digoxin toxicity risk.', valueText: '▲ High Alert' },
          { id: 'oto', label: 'Ototoxicity', sublabel: 'Cochlear NKCC1', kind: 'organelle', x: 42, y: 74, state: 'damaged', colorHint: 'rose', compartment: 'Inner ear', role: 'Off-target isoform ADR', mechanismDetail: 'Tinnitus or hearing loss after rapid/high IV dosing.', valueText: '▲ High Alert' },
          { id: 'gout', label: 'Hyperuricemia', sublabel: 'Gout flare', kind: 'mediator', x: 64, y: 74, state: 'elevated', colorHint: 'amber', compartment: 'Proximal tubule', role: 'OAT competition ADR', mechanismDetail: 'Competes with urate secretion and boosts proximal reabsorption.', valueText: '◆ Moderate' },
          { id: 'dehyd', label: 'Hypotension', sublabel: 'Volume loss', kind: 'effect_meter', x: 86, y: 74, state: 'reduced', colorHint: 'amber', compartment: 'Vasculature', role: 'Hemodynamic ADR', mechanismDetail: 'Excessive fluid loss causes dizziness and prerenal azotemia.', valueText: '◆ Moderate' },
        ],
        edges: [
          { id: 'e1', from: 'core', to: 'hypok', kind: 'adr_branch', label: '↑ Distal Na⁺ + Aldo', active: true, intensity: 'high', stepIndex: 0 },
          { id: 'e2', from: 'core', to: 'oto', kind: 'adr_branch', label: 'High IV dose', active: true, intensity: 'medium', stepIndex: 1 },
          { id: 'e3', from: 'core', to: 'gout', kind: 'adr_branch', label: 'OAT competition', active: true, intensity: 'medium', stepIndex: 2 },
          { id: 'e4', from: 'core', to: 'dehyd', kind: 'adr_branch', label: 'Excess fluid loss', active: true, intensity: 'medium', stepIndex: 3 },
        ],
      },
    ],
    adrScenes: [
      {
        id: 'fur-adr-hypok',
        sceneNumber: 8,
        key: 'adr_detail',
        shortLabel: 'ADR: Hypokalemia',
        title: 'ADR Animation: Loop Diuretic-Induced Hypokalemia',
        location: 'Cortical Collecting Duct (Principal Cell)',
        stageTemplate: 'nephron',
        compartments: {
          topLabel: 'Collecting Duct Lumen (Strongly Negative: −40 mV)',
          middleLabel: 'Principal Cell (ENaC & ROMK)',
          bottomLabel: 'Bloodstream (Serum K⁺ Falling)',
        },
        durationSec: 7.5,
        relatedAdrId: 'adr-hypokalemia',
        subtitle: 'Extra Na⁺ entering principal cells via ENaC turns the lumen negative, pulling K⁺ out into urine.',
        narration: {
          simple:
            'Because furosemide blocked sodium upstream, a wave of sodium hits the collecting duct. Principal cells pull positive sodium ions in through ENaC, leaving the urine negatively charged. That negative pull drags potassium straight out of the blood and into the urine.',
          bpharm:
            'Increased luminal Na⁺ delivery plus volume-contraction-induced aldosterone accelerates Na⁺ reabsorption through apical ENaC channels in collecting duct principal cells. Because Cl⁻ lags behind, the lumen becomes strongly electronegative, pulling K⁺ out through ROMK channels into urine—causing hypokalemia.',
          advanced:
            'Aldosterone binds cytosolic mineralocorticoid receptors, inducing SGK1 and upregulating apical ENaC, ROMK, and basolateral Na⁺/K⁺-ATPase. Electrogenic Na⁺ influx via ENaC coupled with high luminal tubular flow (activating flow-sensitive BK/Maxi-K channels and maintaining a steep K⁺ concentration gradient) drives substantial kaliuresis.',
        },
        keySteps: [
          'Unreabsorbed Na⁺ rushes downstream from the blocked TAL',
          'Volume loss raises aldosterone, boosting ENaC & Na⁺/K⁺-ATPase',
          'ENaC pulls Na⁺ into principal cells → lumen turns −40 mV negative',
          'K⁺ exits via ROMK/BK channels into urine → serum K⁺ falls',
        ],
        evidenceNote: 'Established renal mechanism; monitor serum K⁺ and Mg²⁺, especially with digoxin.',
        ligandDocked: true,
        receptorState3d: 'off_target',
        nodes: [
          { id: 'na-wave', label: 'High Na⁺ Delivery', sublabel: 'From TAL', kind: 'ion', x: 20, y: 20, state: 'elevated', colorHint: 'cyan', compartment: 'Lumen', role: 'Upstream spillover', mechanismDetail: 'Unreabsorbed sodium floods the collecting duct.' },
          { id: 'enac', label: 'ENaC Channel', sublabel: 'Upregulated', kind: 'receptor_ion', x: 36, y: 49, state: 'hyperactive', colorHint: 'amber', compartment: 'Apical membrane', role: 'Electrogenic Na⁺ uptake', mechanismDetail: 'Reabsorbs positively charged Na⁺ without accompanying Cl⁻.' },
          { id: 'charge', label: 'Lumen-Negative', sublabel: '−40 mV pull', kind: 'mediator', x: 56, y: 20, state: 'damaged', colorHint: 'rose', compartment: 'Lumen', role: 'Electrical driving force', mechanismDetail: 'Strongly attracts intracellular positively charged K⁺ ions.' },
          { id: 'romk', label: 'ROMK / BK', sublabel: 'K⁺ efflux', kind: 'receptor_ion', x: 70, y: 49, state: 'hyperactive', colorHint: 'rose', compartment: 'Apical membrane', role: 'Potassium exit channels', mechanismDetail: 'High tubular flow further opens BK channels to waste K⁺.' },
          { id: 'k-loss', label: 'K⁺ Lost in Urine', sublabel: 'Kaliuresis', kind: 'ion', x: 84, y: 20, state: 'elevated', colorHint: 'rose', compartment: 'Lumen', role: 'Wasted potassium', mechanismDetail: 'Excreted permanently into urine.' },
          { id: 'aldo', label: 'Aldosterone', sublabel: '↑ RAAS', kind: 'messenger', x: 22, y: 80, state: 'elevated', colorHint: 'amber', compartment: 'Blood / Cytosol', role: 'Hormonal amplifier', mechanismDetail: 'Induced by diuretic volume depletion; amplifies ENaC and Na⁺/K⁺-ATPase.' },
          { id: 'serum-k', label: 'Serum K⁺', sublabel: '< 3.5 mEq/L', kind: 'effect_meter', x: 72, y: 81, state: 'damaged', colorHint: 'rose', compartment: 'Blood', role: 'Hypokalemia', mechanismDetail: 'Predisposes to muscle weakness, U waves, and arrhythmias.', valueText: '↓ < 3.5 mEq/L' },
        ],
        edges: [
          { id: 'e1', from: 'na-wave', to: 'enac', kind: 'transport', label: 'Excess Na⁺', active: true, intensity: 'high', stepIndex: 0 },
          { id: 'e2', from: 'aldo', to: 'enac', kind: 'activate', label: 'Upregulates', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e3', from: 'enac', to: 'charge', kind: 'adr_branch', label: 'Creates −40 mV', active: true, intensity: 'high', stepIndex: 2 },
          { id: 'e4', from: 'charge', to: 'romk', kind: 'activate', label: 'Pulls K⁺ out', active: true, intensity: 'high', stepIndex: 3 },
          { id: 'e5', from: 'serum-k', to: 'romk', kind: 'transport', label: 'Depletes blood K⁺', active: true, intensity: 'high', stepIndex: 3 },
          { id: 'e6', from: 'romk', to: 'k-loss', kind: 'release', label: 'Excreted', active: true, intensity: 'high', stepIndex: 3 },
        ],
      },
      {
        id: 'fur-adr-oto',
        sceneNumber: 9,
        key: 'adr_detail',
        shortLabel: 'ADR: Ototoxicity',
        title: 'ADR Animation: Cochlear NKCC1 Block & Ototoxicity',
        location: 'Inner Ear — Stria Vascularis of Cochlea',
        stageTemplate: 'generic_membrane',
        compartments: {
          topLabel: 'Cochlear Endolymph (High-K⁺ Fluid)',
          middleLabel: 'Stria Vascularis Marginal Cells',
          bottomLabel: 'Inner Ear Capillary (High IV Furosemide)',
        },
        durationSec: 6.5,
        relatedAdrId: 'adr-ototoxicity',
        subtitle: 'High plasma concentrations block cochlear NKCC1, disrupting K⁺-rich endolymph and hair-cell signaling.',
        narration: {
          simple:
            'The inner ear uses a nearly identical salt pump called NKCC1 to keep ear fluid rich in potassium for hearing. Very high IV doses of furosemide can block that ear pump too, causing ringing in the ears or temporary hearing loss.',
          bpharm:
            'The stria vascularis maintains the K⁺-rich endolymph and endocochlear potential using NKCC1 (a basolateral isoform of kidney NKCC2). Rapid or high-dose IV furosemide—especially in renal failure or with aminoglycosides—inhibits NKCC1, collapsing the endocochlear potential and causing tinnitus or deafness.',
          advanced:
            'SLC12A2 (NKCC1) expressed on marginal cells of the cochlear stria vascularis supplies K⁺ to the scala media endolymph (+80 mV endocochlear potential). High unbound furosemide exposure inhibits NKCC1, inducing reversible strial edema and lowering endocochlear potential; synergy with aminoglycosides increases irreversible outer hair-cell apoptosis.',
        },
        keySteps: [
          'Rapid high-dose IV furosemide reaches cochlear stria vascularis',
          'Cross-reacts with homologous NKCC1 (SLC12A2) transporter',
          'Endolymph K⁺ & +80 mV endocochlear potential collapse',
          'Hair-cell transduction drops → tinnitus / hearing loss',
        ],
        evidenceNote: 'Usually reversible if recognized early; risk rises sharply with aminoglycosides.',
        ligandDocked: true,
        receptorState3d: 'off_target',
        nodes: [
          { id: 'iv-drug', label: 'High-Dose Furosemide', sublabel: 'Rapid IV / CKD', kind: 'drug', x: 24, y: 78, state: 'elevated', colorHint: 'cyan', compartment: 'Capillary', role: 'High plasma peak', mechanismDetail: 'Excess peak concentration enters stria vascularis.' },
          { id: 'nkcc1', label: 'NKCC1 (SLC12A2)', sublabel: 'Ear isoform · BLOCKED', kind: 'transporter', x: 46, y: 50, state: 'blocked', colorHint: 'rose', compartment: 'Stria vascularis', role: 'Off-target isoform', mechanismDetail: 'Structurally homologous to renal NKCC2.' },
          { id: 'amino', label: 'Aminoglycoside', sublabel: 'Synergistic risk', kind: 'drug', x: 24, y: 24, state: 'elevated', colorHint: 'amber', compartment: 'Co-exposure', role: 'Risk amplifier', mechanismDetail: 'Compounds strial and hair-cell injury if given together.' },
          { id: 'endo', label: 'Endolymph K⁺', sublabel: 'Potential collapses', kind: 'effect_meter', x: 68, y: 22, state: 'reduced', colorHint: 'rose', compartment: 'Scala media', role: 'Hearing battery', mechanismDetail: 'Drops from +80 mV, impairing mechanotransduction.', valueText: '↓ Potential' },
          { id: 'hair', label: 'Hair-Cell Signaling', sublabel: 'Tinnitus / Hearing loss', kind: 'organelle', x: 82, y: 68, state: 'damaged', colorHint: 'rose', compartment: 'Organ of Corti', role: 'Clinical ADR', mechanismDetail: 'Manifests as ringing, vertigo, or reversible deafness.', valueText: '▲ Impaired' },
        ],
        edges: [
          { id: 'e1', from: 'iv-drug', to: 'nkcc1', kind: 'bind', label: 'Cross-inhibits', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e2', from: 'nkcc1', to: 'endo', kind: 'inhibit', label: '↓ K⁺ secretion', active: true, intensity: 'high', stepIndex: 2 },
          { id: 'e3', from: 'amino', to: 'endo', kind: 'adr_branch', label: 'Synergistic injury', active: true, intensity: 'medium', stepIndex: 2 },
          { id: 'e4', from: 'endo', to: 'hair', kind: 'adr_branch', label: 'Lost signal', active: true, intensity: 'high', stepIndex: 3 },
        ],
      },
    ],
  },
};
