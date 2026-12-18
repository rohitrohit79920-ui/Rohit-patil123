import type { DrugRecord } from '../../types/pharmacology.ts';
import { MEDICAL_DISCLAIMER } from '../../lib/url.ts';

export const ATORVASTATIN_SEED: DrugRecord = {
  slug: 'atorvastatin',
  genericName: 'Atorvastatin',
  brandNames: ['Lipitor', 'Atorva', 'Storvas'],
  synonyms: ['Atorvastatin calcium'],
  drugClass: 'Statin (HMG-CoA Reductase Inhibitor)',
  category: 'Cardiovascular',
  pharmacologicalClassification: 'High-intensity competitive HMG-CoA reductase inhibitor',
  chemicalClass: 'Synthetic pyrrole-heptanoic acid derivative',
  primaryTarget: 'HMG-CoA Reductase',
  targetOrgan: 'Liver (Hepatocytes)',
  actionType: 'enzyme_inhibitor',
  stageTemplate: 'hepatic_metabolic',
  evidenceStatus: 'established',
  summary:
    'Competitively inhibits hepatic HMG-CoA reductase, activating SREBP-2 to upregulate surface LDL receptors and powerfully clear atherogenic LDL cholesterol from the bloodstream.',
  isFeatured: false,
  isSeeded: true,
  profileData: {
    moaSummary: {
      simple:
        'Atorvastatin blocks the liver’s main cholesterol-making enzyme (HMG-CoA reductase). Feeling short on cholesterol, liver cells put extra LDL "catchers" (receptors) on their surface to pull bad LDL cholesterol out of your blood.',
      bpharm:
        'Atorvastatin is a reversible, competitive inhibitor of HMG-CoA reductase, the rate-limiting enzyme converting HMG-CoA to mevalonate in hepatic cholesterol biosynthesis. Lower intrahepatic cholesterol triggers SREBP-2 cleavage and nuclear translocation, upregulating transcription of LDL receptor (LDLR) genes. Increased hepatocyte surface LDL receptors dramatically accelerate receptor-mediated endocytosis and clearance of circulating LDL-C (reducing LDL by ~35–55%+).',
      advanced:
        'The hepatoselective dihydroxyheptanoic acid pharmacophore mimics the tetrahedral HMG-CoA intermediate. Mevalonate depletion also reduces downstream isoprenoids (farnesyl/geranylgeranyl pyrophosphate), conferring pleiotropic endothelial effects (↑ eNOS/NO, plaque stabilization, ↓ hs-CRP) and modestly depleting coenzyme Q10/ubiquinone in skeletal myocytes.',
    },
    molecularTargetDetail: 'Hepatic ER-membrane HMG-CoA reductase (rate-limiting mevalonate pathway enzyme).',
    bindingType: 'Reversible competitive inhibition (high affinity, nanomolar Ki)',
    physiologicalChanges: [
      'Inhibits conversion of HMG-CoA to mevalonate (rate-limiting step)',
      'Activates SREBP-2 transcription factor inside hepatocytes',
      'Upregulates surface LDL receptors (LDLR) on hepatocytes',
      'Markedly lowers plasma LDL-C (~35–55%+), moderately lowers triglycerides, modestly raises HDL-C',
      'Stabilizes atherosclerotic plaques and improves endothelial function (pleiotropic effects)',
    ],
    finalTherapeuticEffect: 'Substantial reduction in circulating LDL-C and lower risk of myocardial infarction, ischemic stroke, and cardiovascular death.',
    establishedVsProposed: {
      established: [
        'Competitive inhibition of HMG-CoA reductase → SREBP-2 → LDLR upregulation clears plasma LDL-C.',
        'Long half-life (~14 hr; active metabolites 20–30 hr) allows dosing at any time of day.',
      ],
      proposedOrUncertain: [
        'Exact mechanism of statin-associated muscle symptoms (CoQ10 depletion, prenylation loss, SLCO1B1 uptake, vs. nocebo effect) remains actively investigated.',
      ],
    },
    flowchart: [
      { id: 'at1', stage: 'input', title: 'Hepatic Uptake', detail: 'Enters hepatocytes (OATP1B1 / SLCO1B1).', sceneNumber: 3, nextIds: ['at2'] },
      { id: 'at2', stage: 'target', title: 'Inhibits HMG-CoA Reductase', detail: 'Blocks rate-limiting HMG-CoA → mevalonate step.', sceneNumber: 4, nextIds: ['at3', 'at5'] },
      { id: 'at3', stage: 'signaling', title: '↓ Liver Cholesterol → ↑ SREBP-2', detail: 'Upregulates hepatocyte surface LDL receptors.', sceneNumber: 5, nextIds: ['at4'] },
      { id: 'at4', stage: 'effect', title: '↓↓ Plasma LDL-C & Plaque Stability', detail: 'Cuts MI and stroke risk by ~25–35%.', sceneNumber: 6, nextIds: [] },
      { id: 'at5', stage: 'adr', title: '↓ Mevalonate / CoQ10 (Muscle)', detail: 'Myalgia, rare myopathy / rhabdomyolysis.', sceneNumber: 7, nextIds: [] },
    ],
    therapeuticUses: [
      { indication: 'Hyperlipidemia / Elevated LDL-C', status: 'First-Line', mechanismLink: 'Upregulates hepatic LDL receptors to clear circulating LDL.', clinicalOutcome: '35–55%+ reduction in LDL-C (dose-dependent).' },
      { indication: 'Primary & Secondary ASCVD Prevention (MI / Stroke)', status: 'First-Line', mechanismLink: 'Lowers atherogenic ApoB particles and stabilizes vulnerable arterial plaques.', clinicalOutcome: 'Substantial reduction in major adverse cardiovascular events.' },
    ],
    adverseReactions: [
      { id: 'ato-adr-myop', name: 'Myalgia / Myopathy / Rare Rhabdomyolysis', severity: 'High Alert', frequency: 'Myalgia ~5–10% · Rhabdomyolysis rare', organSystem: 'Musculoskeletal', whyItOccurs: 'Blocking mevalonate in muscle reduces downstream ubiquinone (CoQ10) and prenylated proteins needed for myocyte integrity.', mechanism: 'ATP/mitochondrial stress and isoprenoid depletion; rises sharply with CYP3A4 inhibitors, gemfibrozil, or hypothyroidism.', warning: 'Evaluate severe unexplained muscle pain, weakness, or dark (tea-colored) urine promptly (check CK).', hasDedicatedAnimation: true },
      { id: 'ato-adr-lft', name: 'Elevated Hepatic Transaminases (AST/ALT)', severity: 'Moderate', organSystem: 'Hepatic', whyItOccurs: 'Mild asymptomatic enzyme rise (rare serious liver injury).', mechanism: 'Hepatocellular lipid/metabolic adaptation.', warning: 'Check baseline LFTs and repeat if symptoms of hepatotoxicity occur.' },
      { id: 'ato-adr-dm', name: 'Modest New-Onset Diabetes Risk', severity: 'Common', organSystem: 'Endocrine', whyItOccurs: 'Slight reduction in insulin sensitivity or β-cell secretion.', mechanism: 'Cardiovascular benefit far outweighs modest glycemic risk in eligible patients.', warning: 'Monitor HbA1c/glucose as clinically appropriate.' },
    ],
    contraindications: ['Active acute liver disease or unexplained persistent transaminase elevations', 'Pregnancy and breastfeeding (cholesterol is essential for fetal development)', 'Hypersensitivity to atorvastatin'],
    precautions: ['Check baseline LFTs; screen for hypothyroidism or heavy alcohol use if muscle symptoms arise.', 'Avoid large quantities of grapefruit juice (>1.2 L/day; inhibits intestinal CYP3A4).'],
    interactions: [
      { interactingDrug: 'Strong CYP3A4 Inhibitors (Clarithromycin, Itraconazole, Ritonavir)', severity: 'Major', mechanism: 'Block hepatic CYP3A4 metabolism of atorvastatin.', effect: 'Markedly increased plasma exposure and myopathy/rhabdomyolysis risk.', management: 'Avoid or limit atorvastatin dose per labeling; consider non-CYP3A4 statin (rosuvastatin/pravastatin).' },
      { interactingDrug: 'Gemfibrozil / Cyclosporine', severity: 'Major', mechanism: 'Inhibit OATP1B1 hepatic uptake and glucuronidation.', effect: 'High systemic exposure and severe myopathy risk.', management: 'Avoid gemfibrozil with statins (fenofibrate is safer if fibrate needed).' },
    ],
    monitoring: ['Fasting lipid panel at baseline and 4–12 weeks after start/change', 'Baseline LFTs (repeat only if clinically indicated)', 'Muscle symptoms (check CK if severe myalgia/weakness)'],
    pharmacokinetics: {
      routes: ['Oral (PO) — any time of day, with or without food'],
      absorption: 'Rapid absorption; extensive first-pass metabolism in gut wall and liver.',
      bioavailability: '~14% (parent drug; ~30% for HMG-CoA inhibitory activity)',
      onset: 'LDL reduction starts within 1–2 weeks; maximal by 4–6 weeks',
      peak: '1–2 hr',
      distribution: 'Lipophilic; taken up avidly by hepatocytes via OATP1B1.',
      proteinBinding: '≥ 98%',
      metabolism: 'Hepatic via CYP3A4 to active ortho- and para-hydroxylated metabolites.',
      excretion: 'Primarily biliary/fecal (<2% renal — safe without renal dose cut in CKD).',
      halfLife: '~14 hr (active inhibitory metabolites: 20–30 hr)',
      duration: '24+ hr (any-time dosing)',
      curveShape: { tPeakRatio: 0.14, tHalfRatio: 0.62, mecRatio: 0.25, mtcRatio: 0.85, peakRatio: 0.64, labelXMax: '24 hr' },
    },
    examKit: {
      highYieldPoints: [
        'Inhibits HMG-CoA reductase (rate-limiting enzyme of cholesterol synthesis).',
        'Actual cause of plasma LDL drop: compensatory upregulation of hepatic LDL receptors via SREBP-2.',
        'Long half-life (~14 hr; active metabolites 20–30 hr) → can be taken ANY time of day (unlike simvastatin/lovastatin at bedtime).',
        'Metabolized by CYP3A4; mainly biliary excretion (<2% renal).',
        'Contraindicated in pregnancy and active liver disease.',
      ],
      twoMark: [
        { question: 'Why can atorvastatin be taken at any time of day, unlike simvastatin?', answer: 'Cholesterol synthesis peaks at night, so short-acting statins (simvastatin, t½ ~2–3 hr) are taken at bedtime. Atorvastatin has a long half-life (~14 hr; active metabolites 20–30 hr), covering the entire 24-hour cycle.' },
      ],
      fiveMark: [
        { question: 'Explain how inhibiting an enzyme inside the liver lowers LDL cholesterol circulating in the blood.', answer: 'Atorvastatin competitively blocks HMG-CoA reductase inside hepatocytes, halting conversion of HMG-CoA to mevalonate and depleting intracellular free cholesterol. This low-cholesterol state activates SREBP-2, which translocates to the nucleus and increases transcription of the LDL receptor (LDLR) gene. Dense newly inserted LDL receptors on the hepatocyte surface then pull circulating LDL particles out of the blood by receptor-mediated endocytosis, lowering plasma LDL-C by 35–55%+.', keyPoints: ['HMG-CoA → mevalonate blocked', '↓ Intrahepatic cholesterol', 'SREBP-2 → ↑ LDLR transcription', 'Endocytosis clears plasma LDL-C'] },
      ],
      tenMark: [
        { question: 'Discuss statins using atorvastatin as prototype: MOA, pleiotropic effects, PK, clinical uses, ADRs, and drug interactions.', answer: '1. MOA: Competitive inhibition of hepatic HMG-CoA reductase → ↓ mevalonate → ↓ hepatic cholesterol → SREBP-2 activation → ↑ surface LDL receptors → enhanced plasma LDL clearance.\n2. Pleiotropic Effects: ↓ isoprenoids (FPP/GGPP) → improved endothelial NO, reduced inflammation, plaque stabilization.\n3. PK: Long t½ (14 hr; active metabolites 20–30 hr) → any-time dosing; CYP3A4 metabolism; biliary excretion (<2% renal); ≥98% protein bound.\n4. Uses: Hyperlipidemia, primary & secondary ASCVD prevention.\n5. ADRs & Interactions: Myalgia/myopathy/rare rhabdomyolysis, AST/ALT rise, slight diabetes risk. Avoid pregnancy & active liver disease. Major interactions: CYP3A4 inhibitors (clarithromycin, azoles), gemfibrozil, cyclosporine.' },
      ],
      mnemonics: [
        { title: 'Long-Acting "Anytime" Statins', acronym: 'A-R-P', breakdown: 'Atorvastatin, Rosuvastatin, Pitavastatin — long half-lives, take morning or night.' },
      ],
      flashcards: [
        { id: 'fc-ato-1', topic: 'MOA', front: 'Which transcription factor drives LDL receptor upregulation during statin therapy?', back: 'SREBP-2 (sterol regulatory element-binding protein 2).' },
        { id: 'fc-ato-2', topic: 'Excretion', front: 'Does atorvastatin require dose reduction in chronic kidney disease?', back: 'No — <2% is excreted renally (eliminated primarily via bile).' },
      ],
      mcqs: [
        { id: 'mcq-ato-1', difficulty: 'Exam', question: 'Which drug is safe to pair with atorvastatin only by avoiding strong CYP3A4 inhibition (and carries high rhabdomyolysis risk if combined)?', options: ['Clarithromycin', 'Azithromycin', 'Lisinopril', 'Metformin'], correctIndex: 0, explanation: 'Clarithromycin is a strong CYP3A4 inhibitor that spikes atorvastatin levels and rhabdomyolysis risk.' },
      ],
      viva: [
        { question: 'Why is atorvastatin contraindicated in pregnancy?', answer: 'Cholesterol and mevalonate-pathway products are essential for fetal cell membranes, steroid hormones, and embryonic development.' },
      ],
    },
    references: [
      { title: 'FDA Prescribing Information — Lipitor (Atorvastatin Calcium)', source: 'U.S. FDA / Drugs@FDA', type: 'FDA / Label', url: 'https://www.accessdata.fda.gov/scripts/cder/daf/' },
      { title: 'StatPearls: Atorvastatin', source: 'NCBI Bookshelf / PubMed', type: 'PubMed / Literature', url: 'https://www.ncbi.nlm.nih.gov/books/NBK430779/' },
    ],
    uncertaintyFlags: ['Relative role of CoQ10 depletion vs. other mevalonate-pathway effects in mild statin myalgia remains under study.'],
    disclaimer: MEDICAL_DISCLAIMER,
  },
  storyboardData: {
    threeD: {
      architecture: 'enzyme_dimer',
      targetLabel: 'HMG-CoA Reductase',
      ligandLabel: 'Atorvastatin',
      bindingSiteLabel: 'Catalytic HMG-Binding Pocket',
      membranePresent: true,
      ionLabels: ['LDL', 'CoQ10'],
      primaryHex: '#1D4ED8',
      ligandHex: '#06B6D4',
      offTargetNote: 'Inhibition of skeletal muscle HMG-CoA reductase lowers mevalonate-derived CoQ10 and isoprenoids.',
    },
    scenes: [
      {
        id: 'ato-s1', sceneNumber: 1, key: 'normal_physiology', shortLabel: 'Normal', title: 'Normal Hepatic Cholesterol Synthesis', location: 'Hepatocyte ER Membrane', stageTemplate: 'hepatic_metabolic',
        compartments: { topLabel: 'Bloodstream (LDL Particles)', middleLabel: 'Hepatocyte Membrane (LDLR)', bottomLabel: 'ER: Mevalonate Pathway' },
        durationSec: 6, subtitle: 'HMG-CoA reductase converts HMG-CoA to mevalonate—the rate-limiting step of cholesterol synthesis.',
        narration: { simple: 'Your liver makes most of the body’s cholesterol using an enzyme called HMG-CoA reductase, while also pulling extra LDL out of the blood using LDL receptors.', bpharm: 'In hepatocytes, HMG-CoA reductase catalyzes conversion of HMG-CoA to mevalonate. When intracellular cholesterol is sufficient, SREBP-2 remains inactive and LDLR expression stays moderate.', advanced: 'Negative feedback via INSIG/SCAP retains SREBP-2 in the ER when sterols are abundant.' },
        keySteps: ['HMG-CoA → mevalonate via HMG-CoA reductase', 'Mevalonate yields cholesterol & CoQ10', 'Baseline LDL receptors sit on surface', 'Balanced blood LDL levels'],
        evidenceNote: 'Established lipid biochemistry.', ligandDocked: false, receptorState3d: 'resting',
        nodes: [
          { id: 'ldl', label: 'Blood LDL', sublabel: 'Normal level', kind: 'mediator', x: 26, y: 20, state: 'normal', colorHint: 'amber', role: 'Lipoprotein', mechanismDetail: 'Carries cholesterol.' },
          { id: 'ldlr', label: 'LDL Receptor', sublabel: 'Baseline', kind: 'receptor_gpcr', x: 42, y: 48, state: 'normal', colorHint: 'cobalt', role: 'Clearance receptor', mechanismDetail: 'Internalizes LDL.' },
          { id: 'hmg', label: 'HMG-CoA Reductase', sublabel: 'Rate-limiting', kind: 'enzyme', x: 56, y: 78, state: 'normal', colorHint: 'cyan', role: 'Key enzyme', mechanismDetail: 'HMG-CoA → mevalonate → cholesterol.' },
        ],
        edges: [
          { id: 'e1', from: 'ldl', to: 'ldlr', kind: 'transport', active: true, intensity: 'low', stepIndex: 2 },
          { id: 'e2', from: 'hmg', to: 'ldlr', kind: 'feedback', label: 'Sterol balance', active: true, intensity: 'low', stepIndex: 1 },
        ],
      },
      {
        id: 'ato-s2', sceneNumber: 2, key: 'pathophysiology', shortLabel: 'Disease', title: 'Hypercholesterolemia & Plaque Buildup', location: 'Arterial Wall & Bloodstream', stageTemplate: 'hepatic_metabolic',
        compartments: { topLabel: 'Excess Circulating LDL-C', middleLabel: 'Few Surface LDL Receptors', bottomLabel: 'Arterial Intima (Atherosclerosis)' },
        durationSec: 6, subtitle: 'Excess LDL lingers in blood, oxidizes inside artery walls, and drives atherosclerotic plaques.',
        narration: { simple: 'When the liver keeps making cholesterol and too few LDL catchers stay on its surface, excess LDL builds up inside artery walls, forming plaques that risk heart attack or stroke.', bpharm: 'Elevated plasma LDL-C infiltrates the arterial intima, undergoes oxidation, and fuels macrophage foam-cell formation and atherosclerotic plaque progression.', advanced: 'Plaque rupture exposes tissue factor and triggers acute arterial thrombosis.' },
        keySteps: ['Excess LDL accumulates in plasma', 'Insufficient hepatic LDLR clearance', 'LDL enters arterial wall & oxidizes', 'Atherosclerotic plaque narrows vessel'],
        evidenceNote: 'Established atherogenesis.', ligandDocked: false, receptorState3d: 'hyperactive',
        nodes: [
          { id: 'ldl', label: '↑↑ Plasma LDL-C', sublabel: 'Excess', kind: 'effect_meter', x: 30, y: 22, state: 'elevated', colorHint: 'rose', role: 'Atherogenic particle', mechanismDetail: 'Drives plaque growth.', valueText: '▲ High LDL' },
          { id: 'plaque', label: 'Arterial Plaque', sublabel: 'Rupture risk', kind: 'organelle', x: 76, y: 66, state: 'damaged', colorHint: 'rose', role: 'ASCVD', mechanismDetail: 'Risk of MI and stroke.', valueText: '▲ Risk' },
        ],
        edges: [{ id: 'e1', from: 'ldl', to: 'plaque', kind: 'activate', label: 'Oxidation / foam cells', active: true, intensity: 'high', stepIndex: 2 }],
      },
      {
        id: 'ato-s3', sceneNumber: 3, key: 'drug_administration', shortLabel: 'Delivery', title: 'First-Pass Hepatocyte Uptake', location: 'Gut → Portal Vein → OATP1B1', stageTemplate: 'hepatic_metabolic',
        compartments: { topLabel: 'Portal Circulation', middleLabel: 'Hepatocyte OATP1B1 Transporter', bottomLabel: 'Liver Cytosol / ER' },
        durationSec: 5.5, subtitle: 'Atorvastatin enters the liver directly via OATP1B1 (SLCO1B1), giving high hepatoselectivity.',
        narration: { simple: 'After oral dosing, atorvastatin goes straight to the liver through the portal vein and enters liver cells via OATP1B1 transporters.', bpharm: 'Active hepatic uptake via OATP1B1 concentrates atorvastatin at its primary site of action while extensive first-pass extraction limits systemic exposure (parent F ≈ 14%).', advanced: 'Active hydroxylated CYP3A4 metabolites extend effective inhibition to 20–30 hours.' },
        keySteps: ['Absorbed rapidly (any time of day)', 'OATP1B1 pulls drug into hepatocytes', 'High liver-to-muscle selectivity', 'Long active metabolite t½ (20–30 hr)'],
        evidenceNote: 'Established hepatic targeting.', ligandDocked: false, receptorState3d: 'resting',
        nodes: [
          { id: 'drug', label: 'Atorvastatin', sublabel: 'PO (anytime)', kind: 'drug', x: 24, y: 20, state: 'entering', colorHint: 'cyan', role: 'Statin', mechanismDetail: '≥98% protein bound.' },
          { id: 'oatp', label: 'OATP1B1', sublabel: 'Liver uptake', kind: 'transporter', x: 48, y: 50, state: 'activated', colorHint: 'cobalt', role: 'Uptake carrier', mechanismDetail: 'Concentrates drug in liver.' },
          { id: 'hmg', label: 'HMG-CoA Reductase', sublabel: 'ER target', kind: 'enzyme', x: 74, y: 78, state: 'normal', colorHint: 'amber', role: 'Target enzyme', mechanismDetail: 'Located on hepatocyte ER.' },
        ],
        edges: [
          { id: 'e1', from: 'drug', to: 'oatp', kind: 'transport', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e2', from: 'oatp', to: 'hmg', kind: 'diffusion', active: true, intensity: 'high', stepIndex: 1 },
        ],
      },
      {
        id: 'ato-s4', sceneNumber: 4, key: 'drug_target_interaction', shortLabel: 'Binding', title: 'Competitive Block of HMG-CoA Reductase', location: 'ER Catalytic Pocket', stageTemplate: 'hepatic_metabolic',
        compartments: { topLabel: 'HMG-CoA Displaced', middleLabel: 'HMG-CoA Reductase', bottomLabel: 'Mevalonate Synthesis Halted' },
        durationSec: 6, subtitle: 'Atorvastatin mimics HMG-CoA and binds the enzyme pocket ~10,000× tighter than the natural substrate.',
        narration: { simple: 'Atorvastatin locks into the HMG-CoA reductase enzyme far more tightly than natural HMG-CoA, pausing mevalonate and cholesterol production.', bpharm: 'Reversible competitive inhibition of HMG-CoA reductase blocks the rate-limiting step (HMG-CoA → mevalonate) in endogenous cholesterol synthesis.', advanced: 'The dihydroxyheptanoic acid tail sits in the active pocket while the hydrophobic pyrrole ring exploits an adjacent induced-fit groove.' },
        keySteps: ['Atorvastatin docks in active site', 'Outcompetes natural HMG-CoA', 'Mevalonate production drops', 'Intrahepatic cholesterol falls'],
        evidenceNote: 'Established structural mechanism.', ligandDocked: true, receptorState3d: 'inhibited',
        nodes: [
          { id: 'drug', label: 'Atorvastatin', sublabel: 'High affinity', kind: 'drug', x: 42, y: 22, state: 'activated', colorHint: 'cyan', role: 'Competitive inhibitor', mechanismDetail: 'Mimics HMG-CoA.' },
          { id: 'hmg', label: 'HMG-CoA Reductase', sublabel: 'INHIBITED', kind: 'enzyme', x: 50, y: 52, state: 'inhibited', colorHint: 'rose', role: 'Blocked enzyme', mechanismDetail: 'Rate-limiting step halted.', valueText: 'Blocked' },
          { id: 'mev', label: 'Mevalonate', sublabel: '↓ Reduced', kind: 'messenger', x: 78, y: 80, state: 'reduced', colorHint: 'emerald', role: 'Downstream product', mechanismDetail: 'Less cholesterol synthesized.' },
        ],
        edges: [
          { id: 'e1', from: 'drug', to: 'hmg', kind: 'bind', label: 'Competitive', active: true, intensity: 'high', stepIndex: 0 },
          { id: 'e2', from: 'hmg', to: 'mev', kind: 'inhibit', label: '↓ Mevalonate', active: false, intensity: 'low', stepIndex: 2 },
        ],
      },
      {
        id: 'ato-s5', sceneNumber: 5, key: 'molecular_mechanism', shortLabel: 'Mechanism', title: 'SREBP-2 Activation & LDL Receptor Surge', location: 'Hepatocyte Nucleus & Membrane', stageTemplate: 'hepatic_metabolic',
        compartments: { topLabel: 'Bloodstream (LDL Pulled In!)', middleLabel: 'Dense New LDL Receptors', bottomLabel: 'Nucleus: SREBP-2 → ↑ LDLR Gene' },
        durationSec: 6.5, subtitle: 'Low hepatic cholesterol activates SREBP-2, putting dense new LDL receptors on the surface to pull LDL out of blood.',
        narration: { simple: 'Here’s the clever part: sensing low cholesterol, the liver activates SREBP-2, telling its DNA to build far more LDL receptors. Those new receptors vacuum LDL straight out of the bloodstream.', bpharm: 'Depleted intrahepatic cholesterol activates SREBP-2 transcription factor, upregulating LDLR gene expression. More surface LDL receptors dramatically increase clearance of circulating LDL particles.', advanced: 'Note: PCSK9 inhibitors synergize with statins because they prevent lysosomal degradation of these newly synthesized LDL receptors.' },
        keySteps: ['↓ Hepatic cholesterol sensed', 'SREBP-2 moves to nucleus', 'LDLR gene transcription increases', 'Extra LDL receptors pull LDL from blood'],
        evidenceNote: 'Nobel-prize-winning Brown & Goldstein pathway.', ligandDocked: true, receptorState3d: 'inhibited',
        nodes: [
          { id: 'srebp', label: 'SREBP-2', sublabel: 'Activated', kind: 'dna_rna', x: 32, y: 78, state: 'activated', colorHint: 'cyan', role: 'Transcription factor', mechanismDetail: 'Turns on LDLR gene.' },
          { id: 'ldlr', label: '↑↑ LDL Receptors', sublabel: 'Upregulated', kind: 'receptor_gpcr', x: 56, y: 48, state: 'activated', colorHint: 'emerald', role: 'Clearance receptors', mechanismDetail: 'Endocytose plasma LDL.', valueText: '↑↑ LDLR' },
          { id: 'ldl', label: 'Plasma LDL', sublabel: 'Cleared rapidly', kind: 'mediator', x: 64, y: 20, state: 'reduced', colorHint: 'emerald', role: 'Cleared cholesterol', mechanismDetail: 'Drops 35–55%+.', valueText: '↓ 45%' },
        ],
        edges: [
          { id: 'e1', from: 'srebp', to: 'ldlr', kind: 'activate', label: '↑ LDLR synthesis', active: true, intensity: 'high', stepIndex: 2 },
          { id: 'e2', from: 'ldl', to: 'ldlr', kind: 'transport', label: 'Endocytosis', active: true, intensity: 'high', stepIndex: 3 },
        ],
      },
      {
        id: 'ato-s6', sceneNumber: 6, key: 'pharmacological_effect', shortLabel: 'Effect', title: 'Lower LDL-C & Stabilized Arterial Plaques', location: 'Systemic & Coronary Arteries', stageTemplate: 'hepatic_metabolic',
        compartments: { topLabel: 'Lipid Profile Improved', middleLabel: 'Vascular Endothelium', bottomLabel: 'Cardiovascular Protection' },
        durationSec: 5.5, subtitle: 'LDL-C drops markedly, plaques stabilize, and heart attack and stroke risks fall.',
        narration: { simple: 'Blood LDL drops dramatically within 4 to 6 weeks, and existing arterial plaques become calmer and less likely to rupture.', bpharm: 'Atorvastatin cuts LDL-C by 35–55%+, lowers triglycerides, mildly raises HDL-C, stabilizes plaques (pleiotropic anti-inflammatory & ↑ eNOS effects), and lowers MI/stroke incidence.', advanced: 'Every 1 mmol/L (~39 mg/dL) LDL-C reduction lowers major vascular events by ~22%.' },
        keySteps: ['LDL-C ↓ 35–55%+', 'Plaques stabilize', '↑ Endothelial nitric oxide', '↓ MI & stroke risk'],
        evidenceNote: 'Established large-scale RCT evidence.', ligandDocked: true, receptorState3d: 'inhibited',
        nodes: [
          { id: 'core', label: '↑ LDLR Clearance', sublabel: 'Plus pleiotropy', kind: 'drug', x: 26, y: 50, state: 'activated', colorHint: 'cyan', role: 'Mechanism hub', mechanismDetail: 'Lipid + endothelial benefit.' },
          { id: 'out', label: '↓ MI & Stroke', sublabel: 'Plaque stability', kind: 'effect_meter', x: 76, y: 50, state: 'restored', colorHint: 'emerald', role: 'Outcome', mechanismDetail: 'Proven cardiovascular risk reduction.', valueText: 'Protected' },
        ],
        edges: [{ id: 'e1', from: 'core', to: 'out', kind: 'activate', label: '↓↓ LDL-C', active: true, intensity: 'high', stepIndex: 0 }],
      },
      {
        id: 'ato-s7', sceneNumber: 7, key: 'adr_overview', shortLabel: 'ADRs', title: 'Muscle Myopathy, LFTs & CYP3A4 Interactions', location: 'Skeletal Muscle & Liver', stageTemplate: 'hepatic_metabolic',
        compartments: { topLabel: 'Elevated Systemic Statin (e.g. + CYP3A4 Block)', middleLabel: 'Pathways', bottomLabel: 'Adverse Reactions' },
        durationSec: 6, subtitle: 'Muscle aches (myalgia), rare rhabdomyolysis, and mild liver enzyme elevations are the key monitored ADRs.',
        narration: { simple: 'Most people tolerate atorvastatin well, though muscle aches can occur—especially if another drug blocks CYP3A4 and spikes statin levels in the blood.', bpharm: 'Key ADRs include statin-associated muscle symptoms (myalgia, rare rhabdomyolysis), mild AST/ALT elevations, and slight new-onset diabetes risk. Strictly avoid in pregnancy.', advanced: 'Select the Myopathy ADR animation below.' },
        keySteps: ['Muscle ↓ CoQ10 / isoprenoids → myalgia', 'Rare rhabdomyolysis (check CK)', 'Mild AST/ALT elevation', 'CYP3A4 inhibitors spike risk'],
        evidenceNote: 'Select ADR: Myopathy below for dedicated animation.', ligandDocked: true, receptorState3d: 'off_target',
        nodes: [
          { id: 'core', label: 'High Statin Level', sublabel: '± CYP3A4 block', kind: 'drug', x: 50, y: 18, state: 'activated', colorHint: 'cyan', role: 'Trigger', mechanismDetail: 'Increases muscle exposure.' },
          { id: 'myo', label: 'Myopathy', sublabel: 'Rare rhabdo', kind: 'organelle', x: 24, y: 74, state: 'damaged', colorHint: 'rose', role: 'High-alert ADR', mechanismDetail: 'Muscle pain, ↑ CK.', valueText: '▲ High Alert' },
          { id: 'lft', label: '↑ AST / ALT', sublabel: 'Mild / monitor', kind: 'effect_meter', x: 54, y: 74, state: 'elevated', colorHint: 'amber', role: 'Hepatic ADR', mechanismDetail: 'Baseline LFTs.', valueText: '◆ Moderate' },
          { id: 'preg', label: 'Pregnancy Risk', sublabel: 'Contraindicated', kind: 'mediator', x: 82, y: 74, state: 'damaged', colorHint: 'rose', role: 'Teratogenic concern', mechanismDetail: 'Fetus needs cholesterol.', valueText: '▲ Avoid' },
        ],
        edges: [
          { id: 'e1', from: 'core', to: 'myo', kind: 'adr_branch', active: true, intensity: 'high', stepIndex: 0 },
          { id: 'e2', from: 'core', to: 'lft', kind: 'adr_branch', active: true, intensity: 'medium', stepIndex: 2 },
          { id: 'e3', from: 'core', to: 'preg', kind: 'adr_branch', active: true, intensity: 'medium', stepIndex: 3 },
        ],
      },
    ],
    adrScenes: [
      {
        id: 'ato-adr-myop-scene', sceneNumber: 8, key: 'adr_detail', shortLabel: 'ADR: Myopathy', title: 'ADR Animation: Statin-Associated Myopathy', location: 'Skeletal Myocyte Mitochondria', stageTemplate: 'generic_membrane',
        compartments: { topLabel: 'Elevated Blood Atorvastatin (e.g. + Clarithromycin)', middleLabel: 'Muscle Mevalonate Pathway', bottomLabel: 'Mitochondria & Muscle Fiber' },
        durationSec: 6, relatedAdrId: 'ato-adr-myop', subtitle: 'Blocking mevalonate in muscle reduces CoQ10 and isoprenoids, stressing mitochondria and muscle fibers.',
        narration: { simple: 'Because the mevalonate pathway also builds coenzyme Q10 for muscle energy, excess atorvastatin entering muscle cells can cause soreness or, rarely, muscle breakdown.', bpharm: 'Inhibiting skeletal muscle HMG-CoA reductase decreases mevalonate-derived CoQ10 (ubiquinone) and prenylated proteins. Risk spikes when CYP3A4 inhibitors (clarithromycin) or gemfibrozil raise systemic drug levels.', advanced: 'Note: Routine CoQ10 supplementation shows mixed trial evidence; management focuses on checking CK, ruling out hypothyroidism/interactions, and adjusting dose or switching statins.' },
        keySteps: ['CYP3A4 inhibitor raises systemic atorvastatin', 'Enters skeletal muscle & blocks mevalonate', '↓ CoQ10 & isoprenoids stress mitochondria', 'Myalgia → rare ↑ CK / rhabdomyolysis'],
        evidenceNote: 'Proposed mechanistic pathway; risk clearly rises with CYP3A4/OATP1B1 inhibitors.', ligandDocked: true, receptorState3d: 'off_target',
        nodes: [
          { id: 'drug', label: 'High Atorvastatin', sublabel: '+ Clarithromycin', kind: 'drug', x: 24, y: 20, state: 'elevated', colorHint: 'cyan', role: 'Over-exposure', mechanismDetail: 'Blocked CYP3A4 clearance.' },
          { id: 'coq', label: '↓ CoQ10 & Isoprenoids', sublabel: 'Proposed pathway', kind: 'messenger', x: 50, y: 50, state: 'reduced', colorHint: 'amber', role: 'Downstream loss', mechanismDetail: 'Affects mitochondrial ATP.' },
          { id: 'ck', label: 'Muscle Injury / ↑ CK', sublabel: 'Dark urine warning', kind: 'effect_meter', x: 80, y: 78, state: 'damaged', colorHint: 'rose', role: 'Myopathy', mechanismDetail: 'Rare rhabdomyolysis.', valueText: '▲ ↑ CK' },
        ],
        edges: [
          { id: 'e1', from: 'drug', to: 'coq', kind: 'inhibit', active: true, intensity: 'high', stepIndex: 1 },
          { id: 'e2', from: 'coq', to: 'ck', kind: 'adr_branch', label: 'Myocyte stress', active: true, intensity: 'high', stepIndex: 2 },
        ],
      },
    ],
  },
};
