// Client-side asset paths and quick reference pharmacology catalog.
// Never import this file from server.ts.

export const HERO_IMAGE_URL = '/src/assets/images/hero_molecular_receptor_1797596388832.jpg';

export const FEATURED_DRUG_IMAGES: Record<string, string> = {
  furosemide: '/src/assets/images/featured_furosemide_nephron_1797596389792.jpg',
  metoprolol: '/src/assets/images/featured_metoprolol_cardiac_1797596390246.jpg',
  aspirin: '/src/assets/images/featured_aspirin_cox_1797596390172.jpg',
  salbutamol: '/src/assets/images/featured_salbutamol_bronchial_1797596388478.jpg',
};

export interface CategoryMeta {
  name: string;
  description: string;
  exampleQuery: string;
  keyClasses: string[];
}

export const PHARMACOLOGY_CATEGORIES: CategoryMeta[] = [
  {
    name: 'Cardiovascular',
    description: 'Beta blockers, ACE inhibitors, ARBs, CCBs, statins, and antiarrhythmics.',
    exampleQuery: 'Hypertension',
    keyClasses: ['Beta blockers', 'ACE inhibitors', 'Statins', 'Calcium channel blockers'],
  },
  {
    name: 'Renal',
    description: 'Loop, thiazide, potassium-sparing, osmotic, and carbonic anhydrase diuretics.',
    exampleQuery: 'Loop diuretics',
    keyClasses: ['Loop diuretics', 'Thiazide diuretics', 'Aldosterone antagonists'],
  },
  {
    name: 'Analgesics & NSAIDs',
    description: 'COX-1/COX-2 inhibitors, selective coxibs, acetaminophen, and opioid agonists.',
    exampleQuery: 'COX-1',
    keyClasses: ['NSAIDs', 'COX-2 inhibitors', 'Opioid analgesics'],
  },
  {
    name: 'Respiratory',
    description: 'Beta-2 agonists, antimuscarinic bronchodilators, inhaled corticosteroids, and LTRAs.',
    exampleQuery: 'Asthma',
    keyClasses: ['Beta-2 agonists', 'Anticholinergics', 'Leukotriene modifiers'],
  },
  {
    name: 'Gastrointestinal',
    description: 'Proton pump inhibitors, H2 receptor antagonists, antiemetics, and prokinetics.',
    exampleQuery: 'Peptic ulcer disease',
    keyClasses: ['Proton pump inhibitors', 'H2 blockers', '5-HT3 antagonists'],
  },
  {
    name: 'CNS & Autonomic',
    description: 'Cholinergics, antimuscarinics, SSRIs, benzodiazepines, and antiepileptics.',
    exampleQuery: 'Muscarinic receptor',
    keyClasses: ['Antimuscarinics', 'SSRIs', 'Benzodiazepines'],
  },
  {
    name: 'Endocrine',
    description: 'Insulin, biguanides, SGLT2 inhibitors, GLP-1 agonists, and thyroid hormones.',
    exampleQuery: 'Type 2 diabetes mellitus',
    keyClasses: ['Biguanides', 'SGLT2 inhibitors', 'GLP-1 receptor agonists'],
  },
  {
    name: 'Antimicrobials',
    description: 'Beta-lactams, glycopeptides, macrolides, fluoroquinolones, and antifungals.',
    exampleQuery: 'Bacterial cell wall synthesis inhibition',
    keyClasses: ['Penicillins', 'Fluoroquinolones', 'Macrolides'],
  },
];

export const POPULAR_DRUG_CLASSES = [
  'Loop diuretics',
  'Beta blockers',
  'NSAIDs',
  'ACE inhibitors',
  'Proton pump inhibitors',
  'Statins',
  'Beta-2 agonists',
  'Calcium channel blockers',
  'SGLT2 inhibitors',
  'SSRIs',
  'Benzodiazepines',
  'Antimuscarinics',
];

export const HERO_SAMPLE_QUERIES: Array<{ label: string; kind: string }> = [
  { label: 'Furosemide', kind: 'Drug' },
  { label: 'Aspirin', kind: 'Drug' },
  { label: 'Atropine', kind: 'Drug' },
  { label: 'Loop diuretics', kind: 'Class' },
  { label: 'Beta-1 receptor', kind: 'Target' },
  { label: 'Hypertension', kind: 'Disease' },
];

export interface QuickCatalogEntry {
  term: string;
  subtitle: string;
  kind: 'Drug' | 'Class' | 'Target' | 'Disease' | 'Mechanism';
  aliases?: string[];
  slug?: string;
}

export const QUICK_CATALOG: QuickCatalogEntry[] = [
  { term: 'Furosemide', subtitle: 'Loop diuretic · NKCC2 inhibitor', kind: 'Drug', aliases: ['Lasix', 'Frusemide'], slug: 'furosemide' },
  { term: 'Metoprolol', subtitle: 'Cardioselective β1-blocker', kind: 'Drug', aliases: ['Lopressor', 'Toprol-XL', 'Betaloc'], slug: 'metoprolol' },
  { term: 'Aspirin', subtitle: 'NSAID / Antiplatelet · COX-1/2 inhibitor', kind: 'Drug', aliases: ['Acetylsalicylic acid', 'ASA', 'Ecosprin', 'Disprin'], slug: 'aspirin' },
  { term: 'Salbutamol', subtitle: 'SABA · β2-adrenergic agonist', kind: 'Drug', aliases: ['Albuterol', 'Ventolin', 'Asthalin'], slug: 'salbutamol' },
  { term: 'Omeprazole', subtitle: 'Proton pump inhibitor · H+/K+-ATPase', kind: 'Drug', aliases: ['Prilosec', 'Omez', 'Losec'], slug: 'omeprazole' },
  { term: 'Atorvastatin', subtitle: 'Statin · HMG-CoA reductase inhibitor', kind: 'Drug', aliases: ['Lipitor', 'Atorva'], slug: 'atorvastatin' },
  { term: 'Atropine', subtitle: 'Antimuscarinic · Competitive M1–M5 blocker', kind: 'Drug', aliases: ['Atropine sulfate'] },
  { term: 'Paracetamol', subtitle: 'Analgesic / Antipyretic · Central COX inhibition', kind: 'Drug', aliases: ['Acetaminophen', 'Tylenol', 'Panadol', 'Dolo'] },
  { term: 'Ibuprofen', subtitle: 'Non-selective reversible NSAID', kind: 'Drug', aliases: ['Advil', 'Motrin', 'Brufen'] },
  { term: 'Propranolol', subtitle: 'Non-selective β1/β2-blocker', kind: 'Drug', aliases: ['Inderal'] },
  { term: 'Enalapril', subtitle: 'ACE inhibitor · RAAS blocker', kind: 'Drug', aliases: ['Vasotec'] },
  { term: 'Lisinopril', subtitle: 'ACE inhibitor · Antihypertensive', kind: 'Drug', aliases: ['Prinivil', 'Zestril'] },
  { term: 'Losartan', subtitle: 'ARB · AT1 receptor antagonist', kind: 'Drug', aliases: ['Cozaar'] },
  { term: 'Amlodipine', subtitle: 'Dihydropyridine CCB · L-type Ca2+ channel', kind: 'Drug', aliases: ['Norvasc'] },
  { term: 'Hydrochlorothiazide', subtitle: 'Thiazide diuretic · NCC inhibitor', kind: 'Drug', aliases: ['HCTZ'] },
  { term: 'Spironolactone', subtitle: 'Potassium-sparing diuretic · MR antagonist', kind: 'Drug', aliases: ['Aldactone'] },
  { term: 'Digoxin', subtitle: 'Cardiac glycoside · Na+/K+-ATPase inhibitor', kind: 'Drug', aliases: ['Lanoxin'] },
  { term: 'Morphine', subtitle: 'Full μ-opioid receptor agonist', kind: 'Drug', aliases: ['MS Contin'] },
  { term: 'Diazepam', subtitle: 'Benzodiazepine · GABAA positive modulator', kind: 'Drug', aliases: ['Valium'] },
  { term: 'Fluoxetine', subtitle: 'SSRI · SERT inhibitor', kind: 'Drug', aliases: ['Prozac'] },
  { term: 'Metformin', subtitle: 'Biguanide · AMPK / hepatic gluconeogenesis', kind: 'Drug', aliases: ['Glucophage'] },
  { term: 'Empagliflozin', subtitle: 'SGLT2 inhibitor · Renal glucose excretion', kind: 'Drug', aliases: ['Jardiance'] },
  { term: 'Semaglutide', subtitle: 'GLP-1 receptor agonist · Incretin mimetic', kind: 'Drug', aliases: ['Ozempic', 'Wegovy'] },
  { term: 'Insulin', subtitle: 'Peptide hormone · Tyrosine kinase receptor', kind: 'Drug', aliases: ['Human insulin', 'Glargine'] },
  { term: 'Amoxicillin', subtitle: 'Aminopenicillin · PBP / cell wall inhibitor', kind: 'Drug', aliases: ['Amoxil'] },
  { term: 'Ciprofloxacin', subtitle: 'Fluoroquinolone · DNA gyrase inhibitor', kind: 'Drug', aliases: ['Cipro'] },
  { term: 'Azithromycin', subtitle: 'Macrolide · 50S ribosomal subunit', kind: 'Drug', aliases: ['Zithromax', 'Azee'] },
  { term: 'Vancomycin', subtitle: 'Glycopeptide · D-Ala-D-Ala binding', kind: 'Drug' },
  { term: 'Warfarin', subtitle: 'Vitamin K antagonist · VKORC1 inhibitor', kind: 'Drug', aliases: ['Coumadin'] },
  { term: 'Heparin', subtitle: 'Parenteral anticoagulant · Antithrombin III', kind: 'Drug', aliases: ['UFH'] },
  { term: 'Clopidogrel', subtitle: 'Antiplatelet · P2Y12 receptor inhibitor', kind: 'Drug', aliases: ['Plavix'] },
  { term: 'Ondansetron', subtitle: 'Antiemetic · 5-HT3 receptor antagonist', kind: 'Drug', aliases: ['Zofran'] },
  { term: 'Ranitidine / Famotidine', subtitle: 'H2 receptor antagonist', kind: 'Drug', aliases: ['Famotidine', 'Pepcid'] },
  { term: 'Montelukast', subtitle: 'Leukotriene CysLT1 receptor antagonist', kind: 'Drug', aliases: ['Singulair'] },
  { term: 'Ipratropium', subtitle: 'SAMA · Bronchial M3 antagonist', kind: 'Drug', aliases: ['Atrovent'] },
  { term: 'Prednisolone', subtitle: 'Corticosteroid · Glucocorticoid receptor', kind: 'Drug' },
  { term: 'Phenytoin', subtitle: 'Antiepileptic · Voltage-gated Na+ channel', kind: 'Drug', aliases: ['Dilantin'] },
  { term: 'Levodopa', subtitle: 'Dopamine precursor · Parkinson disease', kind: 'Drug', aliases: ['L-DOPA'] },
  { term: 'Sildenafil', subtitle: 'PDE5 inhibitor · cGMP-mediated vasodilation', kind: 'Drug', aliases: ['Viagra'] },
  { term: 'Nitroglycerin', subtitle: 'Organic nitrate · NO donor / cGMP', kind: 'Drug', aliases: ['GTN', 'Glyceryl trinitrate'] },
  { term: 'Naloxone', subtitle: 'Competitive μ-opioid antagonist', kind: 'Drug', aliases: ['Narcan'] },
  { term: 'Neostigmine', subtitle: 'Reversible acetylcholinesterase inhibitor', kind: 'Drug' },
  { term: 'Loop diuretics', subtitle: 'High-ceiling diuretics acting on TAL', kind: 'Class' },
  { term: 'Beta blockers', subtitle: 'β-adrenergic receptor antagonists', kind: 'Class' },
  { term: 'ACE inhibitors', subtitle: 'Angiotensin-converting enzyme inhibitors', kind: 'Class' },
  { term: 'Proton pump inhibitors', subtitle: 'Irreversible gastric H+/K+-ATPase blockers', kind: 'Class' },
  { term: 'COX-1', subtitle: 'Constitutive cyclooxygenase enzyme', kind: 'Target', aliases: ['Cyclooxygenase-1'] },
  { term: 'Beta-1 receptor', subtitle: 'Cardiac Gs-coupled adrenergic receptor', kind: 'Target', aliases: ['ADRB1'] },
  { term: 'NKCC2', subtitle: 'Na+/K+/2Cl- cotransporter (SLC12A1)', kind: 'Target', aliases: ['Na+/K+/2Cl- cotransporter'] },
  { term: 'HMG-CoA reductase', subtitle: 'Rate-limiting cholesterol synthesis enzyme', kind: 'Target' },
  { term: 'Hypertension', subtitle: 'Drugs lowering systemic arterial pressure', kind: 'Disease', aliases: ['High blood pressure'] },
  { term: 'Asthma', subtitle: 'Bronchodilators and airway anti-inflammatories', kind: 'Disease', aliases: ['Bronchospasm'] },
  { term: 'Heart failure', subtitle: 'Diuretics, RAAS inhibitors, beta blockers', kind: 'Disease', aliases: ['CHF', 'Edema'] },
  { term: 'Inhibition of Na+/K+/2Cl- cotransporter', subtitle: 'Mechanism of loop diuretics in TAL', kind: 'Mechanism' },
  { term: 'Irreversible COX acetylation', subtitle: 'Mechanism of aspirin on Ser529/Ser530', kind: 'Mechanism' },
];

export const COMPARE_PRESETS: Array<{ a: string; b: string; label: string }> = [
  { a: 'Furosemide', b: 'Hydrochlorothiazide', label: 'Furosemide vs HCTZ' },
  { a: 'Metoprolol', b: 'Propranolol', label: 'Metoprolol vs Propranolol' },
  { a: 'Aspirin', b: 'Ibuprofen', label: 'Aspirin vs Ibuprofen' },
  { a: 'Salbutamol', b: 'Ipratropium', label: 'Salbutamol vs Ipratropium' },
  { a: 'Omeprazole', b: 'Famotidine', label: 'Omeprazole vs Famotidine' },
  { a: 'Atorvastatin', b: 'Rosuvastatin', label: 'Atorvastatin vs Rosuvastatin' },
];
