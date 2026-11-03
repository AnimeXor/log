// Original practice questions written for this app from the supplied lecture (NOT official AAMC items).
export type Question =
  | {
      id: string;
      type: 'mcq';
      sectionId: string;
      prompt: string;
      options: { text: string; why: string }[];
      answer: number;
      explanation: string;
    }
  | {
      id: string;
      type: 'order';
      sectionId: string;
      prompt: string;
      /** Items in the CORRECT order. Shown shuffled. */
      items: string[];
      explanation: string;
    }
  | {
      id: string;
      type: 'numeric';
      sectionId: string;
      prompt: string;
      answer: number;
      tolerance: number;
      unit: string;
      explanation: string;
    };

export const QUESTIONS: Question[] = [
  {
    id: 'q01', type: 'mcq', sectionId: 'p1s01',
    prompt: 'Which statement about renal blood vessels is correct?',
    options: [
      { text: 'The renal arteries arise from the inferior vena cava.', why: 'The IVC is a vein; renal arteries come from the aorta.' },
      { text: 'The left renal vein is longer than the right because the IVC lies to the right of the midline.', why: 'Correct — it must cross in front of the aorta to reach the right-sided IVC.' },
      { text: 'Renal veins drain into the hepatic portal vein.', why: 'They drain directly into the IVC.' },
      { text: 'The right renal vein crosses anterior to the aorta.', why: 'It is the LEFT renal vein that crosses the aorta.' },
    ],
    answer: 1,
    explanation: 'Renal arteries: direct aortic branches. Renal veins: into the IVC, which is on the right, so the left renal vein is longer.',
  },
  {
    id: 'q02', type: 'mcq', sectionId: 'p1s02',
    prompt: 'Urine is best described as:',
    options: [
      { text: 'Whole blood minus red cells', why: 'Whole blood is never filtered as such; cells stay in vessels.' },
      { text: 'Plasma filtrate after tubular reabsorption and secretion have modified it', why: 'Correct (accuracy note A1).' },
      { text: 'Interstitial fluid of the renal medulla', why: 'The interstitium surrounds tubules; urine is inside them.' },
      { text: 'Unmodified glomerular filtrate', why: 'About 99% of filtrate volume is reabsorbed and its composition is heavily modified.' },
    ],
    answer: 1,
    explanation: 'A fraction of plasma becomes filtrate; the tubules then reabsorb and secrete to produce urine.',
  },
  {
    id: 'q03', type: 'order', sectionId: 'p1s02',
    prompt: 'Order the route of urine from where it is formed to where it is stored.',
    items: ['Collecting duct', 'Minor/major calyces', 'Renal pelvis', 'Ureter', 'Urinary bladder'],
    explanation: 'Collecting ducts open at papillae into calyces → renal pelvis → ureter → bladder (the lecture gives the simplified pelvis → ureter → bladder route).',
  },
  {
    id: 'q04', type: 'mcq', sectionId: 'p1s03',
    prompt: 'In compartment syndrome, why is a fasciotomy effective?',
    options: [
      { text: 'It removes the excess blood from the circulation.', why: 'It does not remove blood volume from circulation.' },
      { text: 'It opens the non-compliant fascia so added volume no longer raises pressure, restoring perfusion.', why: 'Correct — pressure falls once the wall can expand.' },
      { text: 'It cools the muscle, reducing metabolic demand.', why: 'Not the mechanism.' },
      { text: 'It increases arterial pressure into the compartment.', why: 'It lowers compartment pressure; arterial pressure is unchanged.' },
    ],
    answer: 1,
    explanation: 'Fascia barely stretches; volume added inside raises pressure, compressing veins and capillaries. Releasing the fascia relieves the pressure.',
  },
  {
    id: 'q05', type: 'mcq', sectionId: 'p1s04',
    prompt: 'A patient can voluntarily delay urination. Which structure and muscle type make this possible?',
    options: [
      { text: 'Internal urethral sphincter — smooth muscle', why: 'Internal = involuntary (autonomic).' },
      { text: 'External urethral sphincter — skeletal muscle', why: 'Correct — voluntary, somatic control.' },
      { text: 'Detrusor — skeletal muscle', why: 'Detrusor is smooth muscle and contracts to empty the bladder.' },
      { text: 'Ureter — smooth muscle', why: 'Ureters carry urine to the bladder by peristalsis; they do not hold urine in.' },
    ],
    answer: 1,
    explanation: 'Internal/involuntary/smooth vs external/voluntary/skeletal is the MCAT contrast Yusuf emphasized.',
  },
  {
    id: 'q06', type: 'mcq', sectionId: 'p1s04',
    prompt: 'Which region of the kidney contains the loops of Henle of juxtamedullary nephrons and the hypertonic interstitium?',
    options: [
      { text: 'Renal cortex', why: 'The cortex contains corpuscles and convoluted tubules; its interstitium is ~300 mOsm.' },
      { text: 'Renal medulla', why: 'Correct.' },
      { text: 'Renal pelvis', why: 'The pelvis is a collecting space for urine.' },
      { text: 'Renal capsule', why: 'The capsule is the outer covering.' },
    ],
    answer: 1,
    explanation: 'Loops dip into the medulla, whose interstitium becomes increasingly concentrated with depth.',
  },
  {
    id: 'q07', type: 'mcq', sectionId: 'p1s05',
    prompt: 'A person drinks a large volume of water quickly. Plasma osmolarity falls. What is the MOST direct renal response?',
    options: [
      { text: 'ADH rises, making concentrated urine', why: 'Low osmolarity suppresses ADH.' },
      { text: 'ADH falls; the collecting duct becomes less water-permeable; dilute urine is produced', why: 'Correct.' },
      { text: 'Aldosterone falls and K⁺ secretion increases', why: 'Aldosterone falling would decrease K⁺ secretion, and it is not the primary osmotic response.' },
      { text: 'GFR drops to near zero', why: 'Water loading does not stop filtration.' },
    ],
    answer: 1,
    explanation: 'Low osmolarity → less ADH → fewer aquaporins → water excreted. (Yusuf’s qualification: if volume is also dangerously low, ADH may still be released.)',
  },
  {
    id: 'q08', type: 'mcq', sectionId: 'p1s06',
    prompt: 'Blood leaving the glomerulus travels in the:',
    options: [
      { text: 'renal vein', why: 'The renal vein is reached only after a second capillary bed and venules.' },
      { text: 'efferent arteriole', why: 'Correct — efferent = exits.' },
      { text: 'afferent arteriole', why: 'Afferent = arrives.' },
      { text: 'vasa recta directly from Bowman’s capsule', why: 'Vasa recta come off efferent arterioles; Bowman’s capsule contains filtrate, not blood.' },
    ],
    answer: 1,
    explanation: 'The glomerular capillary bed sits between two arterioles; arterioles are defined by direction relative to the heart, not oxygen content.',
  },
  {
    id: 'q09', type: 'mcq', sectionId: 'p1s06',
    prompt: 'Which would normally NOT be found in glomerular filtrate?',
    options: [
      { text: 'Glucose', why: 'Small, freely filtered.' },
      { text: 'Urea', why: 'Small, freely filtered.' },
      { text: 'Albumin (in significant amounts)', why: 'Correct — large and negatively charged; held back by the barrier.' },
      { text: 'Na⁺', why: 'Freely filtered.' },
    ],
    answer: 2,
    explanation: 'The barrier (fenestrated endothelium, basement membrane, podocyte slits) passes water and small solutes but holds back cells and most protein.',
  },
  {
    id: 'q10', type: 'numeric', sectionId: 'p1s07',
    prompt: 'If filtrate equal to 5,000 mL forms every 40 minutes, what is the filtration rate in mL/min?',
    answer: 125, tolerance: 0.5, unit: 'mL/min',
    explanation: '5,000 mL ÷ 40 min = 125 mL/min (≈ 2.08 mL/s). This is GFR — not renal blood flow (A4).',
  },
  {
    id: 'q11', type: 'numeric', sectionId: 'p1s07',
    prompt: 'At a GFR of 125 mL/min, about how many liters of filtrate form per day? (1,440 min/day)',
    answer: 180, tolerance: 2, unit: 'L/day',
    explanation: '125 mL/min × 1,440 min = 180,000 mL = 180 L/day. With ~1.5 L of urine/day, ~99% is reabsorbed.',
  },
  {
    id: 'q12', type: 'mcq', sectionId: 'p1s08',
    prompt: 'H⁺ moves from a PCT cell into the tubular lumen. This is:',
    options: [
      { text: 'Reabsorption, because it uses ATP', why: 'Energy use does not define the process; direction does.' },
      { text: 'Secretion', why: 'Correct — into the lumen.' },
      { text: 'Filtration', why: 'Filtration occurs at the glomerulus.' },
      { text: 'Excretion', why: 'Excretion is leaving the body in urine.' },
    ],
    answer: 1,
    explanation: 'Secretion: blood/tubular cell → lumen. Reabsorption: lumen → blood (A6).',
  },
  {
    id: 'q13', type: 'mcq', sectionId: 'p1s08',
    prompt: 'A drug is filtered at 50 units/min, 0 units/min are reabsorbed, and 40 units/min are secreted. How much is excreted?',
    options: [
      { text: '10 units/min', why: 'That would be filtered minus secreted.' },
      { text: '50 units/min', why: 'Ignores secretion.' },
      { text: '90 units/min', why: 'Correct: 50 − 0 + 40.' },
      { text: '40 units/min', why: 'Ignores filtration.' },
    ],
    answer: 2,
    explanation: 'Excreted = filtered − reabsorbed + secreted.',
  },
  {
    id: 'q14', type: 'mcq', sectionId: 'p1s08',
    prompt: 'Which capillaries run straight alongside long loops of Henle in the medulla?',
    options: [
      { text: 'Peritubular capillaries', why: 'These surround cortical tubules (A7).' },
      { text: 'Vasa recta', why: 'Correct.' },
      { text: 'Glomerular capillaries', why: 'These are inside Bowman’s capsule.' },
      { text: 'Pulmonary capillaries', why: 'Wrong organ.' },
    ],
    answer: 1,
    explanation: 'Cortex → peritubular capillaries; medulla → vasa recta (which preserve the gradient by countercurrent exchange).',
  },
  {
    id: 'q15', type: 'order', sectionId: 'p1s09',
    prompt: 'Put the nephron segments in the order filtrate passes through them.',
    items: ['Bowman’s capsule', 'Proximal convoluted tubule', 'Descending limb', 'Ascending limb', 'Distal convoluted tubule', 'Collecting duct'],
    explanation: 'Proximal = near the start; distal = farther. The loop descends into the medulla before ascending.',
  },
  {
    id: 'q16', type: 'mcq', sectionId: 'p1s10',
    prompt: 'When Yusuf says the environment “outside” gets saltier deeper in the medulla, “outside” refers to:',
    options: [
      { text: 'The outer surface of the kidney', why: 'Misreading — the kidney surface is not saltier (A8).' },
      { text: 'The interstitial fluid outside the tubules', why: 'Correct.' },
      { text: 'The renal pelvis', why: 'The pelvis contains urine.' },
      { text: 'The blood in the renal vein', why: 'Not the gradient being described.' },
    ],
    answer: 1,
    explanation: 'The medullary interstitium rises from ~300 to ~1,200 mOsm with depth.',
  },
  {
    id: 'q17', type: 'mcq', sectionId: 'p1s11',
    prompt: 'Why does tubular fluid stay roughly isotonic (~300 mOsm) through the PCT even though most Na⁺ is reabsorbed there?',
    options: [
      { text: 'The PCT is impermeable to water.', why: 'It is highly water-permeable.' },
      { text: 'Water is reabsorbed in proportion to solute.', why: 'Correct — isosmotic reabsorption.' },
      { text: 'Na⁺ is replaced by secreted urea.', why: 'Not the explanation.' },
      { text: 'ADH acts on the PCT.', why: 'ADH acts on the collecting duct.' },
    ],
    answer: 1,
    explanation: 'Volume drops by ~2/3 while osmolarity stays ~300 because water follows solute.',
  },
  {
    id: 'q18', type: 'mcq', sectionId: 'p1s11',
    prompt: 'Which statement corrects Yusuf’s deliberately false shortcut about the PCT?',
    options: [
      { text: 'Nothing enters the PCT lumen except via hormones.', why: 'That IS the false shortcut (A9).' },
      { text: 'The PCT secretes H⁺ and organic ions/drugs without needing a hormone signal.', why: 'Correct.' },
      { text: 'The PCT only reabsorbs water.', why: 'It reabsorbs many solutes too.' },
      { text: 'Aldosterone is required for all PCT transport.', why: 'Aldosterone acts distally.' },
    ],
    answer: 1,
    explanation: 'Keep the inward arrows: PCT secretion (H⁺ via Na⁺/H⁺ exchange; organic anion/cation transporters) is constitutive.',
  },
  {
    id: 'q19', type: 'mcq', sectionId: 'p1s12',
    prompt: 'The thick ascending limb is impermeable to water and pumps out NaCl. The fluid leaving it is therefore:',
    options: [
      { text: 'Hypertonic (~1,200 mOsm)', why: 'That is at the hairpin, before salt is removed.' },
      { text: 'Isotonic (~300 mOsm)', why: 'Salt removal without water makes it dilute.' },
      { text: 'Hypotonic (~100 mOsm)', why: 'Correct.' },
      { text: 'Identical to plasma', why: 'It is more dilute than plasma.' },
    ],
    answer: 2,
    explanation: 'Descending: water out. Ascending: salt out, water can’t follow → dilute fluid enters the DCT.',
  },
  {
    id: 'q20', type: 'mcq', sectionId: 'p1s12',
    prompt: 'What CREATES the medullary osmotic gradient?',
    options: [
      { text: 'It is fixed from birth and never changes.', why: 'It is actively generated and varies with state (A10).' },
      { text: 'Countercurrent multiplication by the loop of Henle (NaCl pumped out of the ascending limb), maintained by urea recycling and vasa recta', why: 'Correct.' },
      { text: 'ADH pumping salt into the medulla', why: 'ADH changes water permeability; it does not pump salt.' },
      { text: 'The PCT secreting NaCl', why: 'The PCT is cortical and reabsorbs NaCl isosmotically.' },
    ],
    answer: 1,
    explanation: 'Correction A10: the loop creates the gradient; it is not merely a pre-existing feature.',
  },
  {
    id: 'q21', type: 'mcq', sectionId: 'p1s13',
    prompt: 'ADH is absent. The collecting duct passes through a 1,200 mOsm medulla. Urine will be:',
    options: [
      { text: 'Concentrated, because the medulla is salty', why: 'Without aquaporins, water cannot leave the duct.' },
      { text: 'Dilute and high-volume', why: 'Correct.' },
      { text: 'Free of Na⁺', why: 'Na⁺ is still present.' },
      { text: 'Equal to 1,200 mOsm', why: 'That needs maximal ADH.' },
    ],
    answer: 1,
    explanation: 'The gradient only pulls water out if ADH has inserted aquaporin-2 channels.',
  },
  {
    id: 'q22', type: 'mcq', sectionId: 'p1s13',
    prompt: 'Which statement about the DCT is most accurate?',
    options: [
      { text: 'DCT = PCT plus aldosterone', why: 'Yusuf’s shorthand — corrected (A11).' },
      { text: 'The PCT does bulk isosmotic recovery; the distal nephron fine-tunes ions, with aldosterone acting mainly in the late DCT/collecting duct.', why: 'Correct.' },
      { text: 'The DCT is the main site of glucose reabsorption.', why: 'Glucose is reabsorbed in the PCT.' },
      { text: 'The DCT is highly water-permeable without hormones.', why: 'The early DCT is relatively water-impermeable.' },
    ],
    answer: 1,
    explanation: 'Segment roles differ; don’t equate them.',
  },
  {
    id: 'q23', type: 'mcq', sectionId: 'p2s01',
    prompt: 'Using the tubular lumen as the reference compartment, reabsorption is movement:',
    options: [
      { text: 'into the lumen', why: 'That is secretion.' },
      { text: 'out of the lumen toward the blood', why: 'Correct — Yusuf’s explicit Part 2 correction.' },
      { text: 'from Bowman’s space into blood', why: 'That direction does not occur as a named process.' },
      { text: 'only by active transport', why: 'Direction defines it, not mechanism.' },
    ],
    answer: 1,
    explanation: 'Name the compartment; don’t memorize “in/out” without it.',
  },
  {
    id: 'q24', type: 'order', sectionId: 'p2s02',
    prompt: 'Order the RAAS events after renal perfusion pressure falls.',
    items: ['JG cells release renin', 'Renin cleaves angiotensinogen → angiotensin I', 'ACE (lungs) converts angiotensin I → angiotensin II', 'Angiotensin II stimulates the adrenal cortex', 'Aldosterone ↑ Na⁺ reabsorption in the distal nephron'],
    explanation: 'Kidney (renin) → plasma substrate from liver → lung ACE → adrenal cortex → distal nephron.',
  },
  {
    id: 'q25', type: 'mcq', sectionId: 'p2s02',
    prompt: 'Angiotensinogen is best described as:',
    options: [
      { text: 'A zymogen, because its name ends in “-ogen”', why: 'A zymogen is an inactive ENZYME precursor; angiotensinogen is not (A12).' },
      { text: 'A circulating protein made by the liver that renin cleaves to angiotensin I', why: 'Correct.' },
      { text: 'An enzyme released by JG cells', why: 'That is renin.' },
      { text: 'The active form of the hormone', why: 'Angiotensin II is active.' },
    ],
    answer: 1,
    explanation: 'Keep the standard zymogen definition (e.g., trypsinogen, pepsinogen).',
  },
  {
    id: 'q26', type: 'mcq', sectionId: 'p2s02',
    prompt: 'Which are the core actions of angiotensin II?',
    options: [
      { text: 'Vasodilation and decreased aldosterone', why: 'Opposite.' },
      { text: 'Vasoconstriction and stimulation of aldosterone release', why: 'Correct (A13).' },
      { text: 'Guaranteed increase in heart rate only', why: 'Not a reliable direct effect (A13).' },
      { text: 'Inhibition of ADH release', why: 'Ang II actually stimulates ADH and thirst.' },
    ],
    answer: 1,
    explanation: 'Resistance ↑ (vasoconstriction) and volume ↑ (aldosterone) both raise MAP.',
  },
  {
    id: 'q27', type: 'mcq', sectionId: 'p2s03',
    prompt: 'The Na⁺/K⁺-ATPase of a principal cell moves:',
    options: [
      { text: '3 Na⁺ from lumen to blood and 2 K⁺ from blood to lumen directly', why: 'The pump is basolateral; it moves ions between the cell and interstitium (A14).' },
      { text: '3 Na⁺ out of the cell (to the blood side) and 2 K⁺ into the cell', why: 'Correct.' },
      { text: '2 Na⁺ out and 3 K⁺ in', why: 'Ratio reversed.' },
      { text: 'Water into the lumen', why: 'Pumps move ions, not water.' },
    ],
    answer: 1,
    explanation: 'Apical ENaC (Na⁺ in from lumen) and ROMK (K⁺ out to lumen) complete transepithelial transport.',
  },
  {
    id: 'q28', type: 'mcq', sectionId: 'p2s03',
    prompt: 'A patient has excess aldosterone. Which pattern is expected?',
    options: [
      { text: 'Low blood pressure, high plasma K⁺', why: 'Opposite.' },
      { text: 'High blood pressure, low plasma K⁺', why: 'Correct — Na⁺/water retention, K⁺ loss in urine.' },
      { text: 'High plasma K⁺, low urine K⁺', why: 'Aldosterone increases K⁺ secretion.' },
      { text: 'No change in volume', why: 'Volume expands with Na⁺ retention.' },
    ],
    answer: 1,
    explanation: 'Aldosterone ↑ Na⁺ reabsorption (volume ↑) and ↑ K⁺ secretion (hypokalemia).',
  },
  {
    id: 'q29', type: 'numeric', sectionId: 'p2s03',
    prompt: 'HR = 70 beats/min, SV = 70 mL/beat, SVR = 19 mmHg·min/L. Estimate MAP (mmHg) using MAP ≈ CO × SVR.',
    answer: 93, tolerance: 1.5, unit: 'mmHg',
    explanation: 'CO = 70 × 0.070 L = 4.9 L/min; MAP ≈ 4.9 × 19 ≈ 93 mmHg.',
  },
  {
    id: 'q30', type: 'mcq', sectionId: 'p2s04',
    prompt: 'A patient taking enalapril develops a persistent dry cough. The mechanism is:',
    options: [
      { text: 'ACE is located in the lungs, so blocking it irritates the airway.', why: 'Location alone is not the mechanism (A15).' },
      { text: 'Reduced breakdown of bradykinin, which accumulates', why: 'Correct.' },
      { text: 'Increased angiotensin II in the lungs', why: 'ACE inhibitors lower Ang II.' },
      { text: 'AT₁ receptor blockade', why: 'That is ARBs (e.g., valsartan).' },
    ],
    answer: 1,
    explanation: 'ACE also degrades bradykinin; ARBs don’t inhibit ACE, so they rarely cause this cough.',
  },
  {
    id: 'q31', type: 'mcq', sectionId: 'p2s04',
    prompt: 'Valsartan lowers blood pressure by:',
    options: [
      { text: 'Inhibiting renin', why: 'Different class.' },
      { text: 'Inhibiting ACE', why: 'That is “-pril” drugs.' },
      { text: 'Blocking angiotensin II receptors', why: 'Correct — “-sartan” = ARB.' },
      { text: 'Blocking aquaporins', why: 'No.' },
    ],
    answer: 2,
    explanation: 'ARBs act downstream: Ang II forms but can’t act on AT₁.',
  },
  {
    id: 'q32', type: 'mcq', sectionId: 'p2s05',
    prompt: 'Why is ATP hydrolysis thermodynamically favorable?',
    options: [
      { text: 'Breaking the phosphoanhydride bond releases energy.', why: 'Breaking any bond requires energy (A29).' },
      { text: 'The products (ADP + Pᵢ) are lower in free energy overall (less charge repulsion, resonance, solvation).', why: 'Correct.' },
      { text: 'ATP is a carboxylic acid derivative.', why: 'ATP is a nucleotide.' },
      { text: 'It is endergonic.', why: 'ΔG < 0 (exergonic).' },
    ],
    answer: 1,
    explanation: 'ΔG°′ ≈ −30.5 kJ/mol because the products are more stable.',
  },
  {
    id: 'q33', type: 'mcq', sectionId: 'p2s05',
    prompt: 'Where is low renal perfusion sensed for renin release?',
    options: [
      { text: 'In the collecting duct', why: 'That is where aldosterone/ADH act.' },
      { text: 'At the juxtaglomerular apparatus, where the DCT contacts its own glomerulus’s arterioles', why: 'Correct.' },
      { text: 'In the renal pelvis', why: 'No.' },
      { text: 'In the adrenal medulla', why: 'No.' },
    ],
    answer: 1,
    explanation: 'The tubule folds back; JG cells (afferent arteriole) + macula densa (tubule) form the JGA.',
  },
  {
    id: 'q34', type: 'mcq', sectionId: 'p2s06',
    prompt: 'What is the hybridization of the nitrogen atoms in urea?',
    options: [
      { text: 'sp³, because N has three bonds and a lone pair', why: 'The majority class answer — but resonance changes it.' },
      { text: 'sp², because the lone pair is delocalized into the carbonyl π system', why: 'Correct.' },
      { text: 'sp', why: 'No.' },
      { text: 'Urea has no nitrogen', why: 'Urea is O=C(NH₂)₂.' },
    ],
    answer: 1,
    explanation: 'Delocalization needs an unhybridized p orbital → sp², trigonal planar.',
  },
  {
    id: 'q35', type: 'mcq', sectionId: 'p2s06',
    prompt: 'Which statement about resonance is correct?',
    options: [
      { text: 'The molecule rapidly flips between resonance structures.', why: 'Resonance structures are not real interconverting forms.' },
      { text: 'The real molecule is a single hybrid of the contributing structures.', why: 'Correct.' },
      { text: 'Atoms move position between resonance structures.', why: 'Only electrons are redrawn.' },
      { text: 'Only one contributor exists at a time.', why: 'No.' },
    ],
    answer: 1,
    explanation: 'Curved arrows track electrons on paper; the molecule is one delocalized structure.',
  },
  {
    id: 'q36', type: 'mcq', sectionId: 'p2s07',
    prompt: 'At blood pH 7.4, ammonia nitrogen (pKa of NH₄⁺ ≈ 9.25) is mostly present as:',
    options: [
      { text: 'NH₃', why: 'pH is below pKa → protonated form dominates.' },
      { text: 'NH₄⁺', why: 'Correct — about 70:1.' },
      { text: 'Urea', why: 'Urea is made in the liver; not an acid–base form of NH₃.' },
      { text: 'Equal amounts of each', why: 'Only at pH = pKa.' },
    ],
    answer: 1,
    explanation: '[NH₄⁺]/[NH₃] = 10^(9.25 − 7.4) ≈ 70.',
  },
  {
    id: 'q37', type: 'mcq', sectionId: 'p2s07',
    prompt: 'Where is urea synthesized?',
    options: [
      { text: 'In the nephron, by joining two NH₃', why: 'A18: not how urea is made.' },
      { text: 'In the liver, via the urea cycle', why: 'Correct.' },
      { text: 'In skeletal muscle', why: 'No.' },
      { text: 'In the lungs by ACE', why: 'No.' },
    ],
    answer: 1,
    explanation: 'The liver converts toxic ammonia nitrogen into urea, which the kidneys excrete.',
  },
  {
    id: 'q38', type: 'mcq', sectionId: 'p2s07',
    prompt: 'Acid X has pKa 3; acid Y has pKa 5. Which is true?',
    options: [
      { text: 'Y is 100 times stronger.', why: 'Higher pKa = weaker.' },
      { text: 'X is 100 times stronger (larger Ka).', why: 'Correct — 2 pKa units = 10².' },
      { text: 'X is 2 times stronger.', why: 'The scale is logarithmic.' },
      { text: 'They are equally strong.', why: 'No.' },
    ],
    answer: 1,
    explanation: 'Lower pKa → stronger acid; each unit is a factor of 10.',
  },
  {
    id: 'q39', type: 'numeric', sectionId: 'p2s08',
    prompt: 'The pKa of NH₄⁺ is 9.25. What is the pKb of NH₃ at 25 °C?',
    answer: 4.75, tolerance: 0.02, unit: '',
    explanation: 'pKa + pKb = 14.00 ⇒ pKb = 4.75 (from Ka × Kb = Kw).',
  },
  {
    id: 'q40', type: 'mcq', sectionId: 'p2s08',
    prompt: 'Which conjugate base is the WEAKEST base in water?',
    options: [
      { text: 'OH⁻', why: 'A strong base.' },
      { text: 'NH₃', why: 'A weak base (pKb ≈ 4.75).' },
      { text: 'CH₃COO⁻', why: 'Weak base (pKb ≈ 9.2).' },
      { text: 'Br⁻', why: 'Correct — conjugate of the strong acid HBr; negligible basicity.' },
    ],
    answer: 3,
    explanation: 'Stronger acid ↔ weaker conjugate base.',
  },
  {
    id: 'q41', type: 'order', sectionId: 'p2s09',
    prompt: 'Order the ADH response to high plasma osmolarity.',
    items: ['Hypothalamic osmoreceptors detect high osmolarity', 'Nerve signals travel down axons to the posterior pituitary', 'ADH is released into the blood', 'ADH binds V2 receptors in the collecting duct', 'Aquaporin-2 is inserted; water returns to the blood'],
    explanation: 'Neural link from hypothalamus to posterior pituitary; ADH made in hypothalamic neurons.',
  },
  {
    id: 'q42', type: 'mcq', sectionId: 'p2s09',
    prompt: 'Compared with aldosterone, ADH primarily changes:',
    options: [
      { text: 'Na⁺ reabsorption', why: 'That is aldosterone.' },
      { text: 'Water permeability of the collecting duct, lowering plasma osmolarity', why: 'Correct.' },
      { text: 'K⁺ secretion', why: 'Aldosterone.' },
      { text: 'GFR', why: 'Not its primary action.' },
    ],
    answer: 1,
    explanation: 'ADH returns free water (↓ osmolarity); aldosterone returns Na⁺ with water (volume ↑, osmolarity little changed).',
  },
  {
    id: 'q43', type: 'mcq', sectionId: 'p2s10',
    prompt: 'ADH increases aquaporin-2 in the collecting duct. What happens to Na⁺ flow through those channels?',
    options: [
      { text: 'It increases in proportion to water.', why: 'Aquaporins are water-selective.' },
      { text: 'Essentially none — aquaporins exclude ions.', why: 'Correct.' },
      { text: 'It reverses direction.', why: 'No.' },
      { text: 'It depends on aldosterone flowing through the same pore.', why: 'Aldosterone acts via ENaC, a separate channel.' },
    ],
    answer: 1,
    explanation: 'Size/electrostatic selectivity lets single-file water through but not hydrated ions.',
  },
  {
    id: 'q44', type: 'mcq', sectionId: 'p2s10',
    prompt: 'Caffeine’s best-supported diuretic mechanism is:',
    options: [
      { text: 'Blocking ADH binding (established fact)', why: 'This was a tentative guess in class (A19).' },
      { text: 'Antagonism of adenosine receptors (renal A₁ signaling)', why: 'Correct.' },
      { text: 'Inhibiting ACE', why: 'No.' },
      { text: 'Blocking aquaporin-1 in the PCT', why: 'No.' },
    ],
    answer: 1,
    explanation: 'Mouse knockout studies implicate renal A₁ receptors; caffeinated drinks still provide water.',
  },
  {
    id: 'q45', type: 'mcq', sectionId: 'p2s11',
    prompt: 'High-dose vasopressin raises blood pressure in shock mainly by:',
    options: [
      { text: 'Rapidly replacing lost blood through renal water retention', why: 'Too slow and not the main mechanism (A20).' },
      { text: 'V1-receptor-mediated vasoconstriction', why: 'Correct.' },
      { text: 'Increasing heart rate via V2', why: 'V2 is renal.' },
      { text: 'Stimulating uterine contraction', why: 'That is oxytocin’s role.' },
    ],
    answer: 1,
    explanation: 'V1 → vascular smooth muscle contraction; V2 → renal water reabsorption.',
  },
  {
    id: 'q46', type: 'mcq', sectionId: 'p2s12',
    prompt: 'A callus on the palm is mainly a thickening of which layer?',
    options: [
      { text: 'Stratum lucidum', why: 'Yusuf’s uncertain first guess (A22).' },
      { text: 'Stratum corneum', why: 'Correct — hyperkeratosis.' },
      { text: 'Stratum basale', why: 'No.' },
      { text: 'Reticular dermis', why: 'No.' },
    ],
    answer: 1,
    explanation: 'Repeated friction → hyperkeratosis of the stratum corneum.',
  },
  {
    id: 'q47', type: 'order', sectionId: 'p2s12',
    prompt: 'Order the epidermal layers of THICK skin from the surface inward.',
    items: ['Stratum corneum', 'Stratum lucidum', 'Stratum granulosum', 'Stratum spinosum', 'Stratum basale'],
    explanation: 'Lucidum is present only in thick skin (palms/soles).',
  },
  {
    id: 'q48', type: 'mcq', sectionId: 'p2s13',
    prompt: 'Which pairing is correct?',
    options: [
      { text: 'Toradol (ketorolac) — NSAID; tramadol — opioid', why: 'Correct (A23).' },
      { text: 'Tramadol — NSAID', why: 'Tramadol is an opioid with monoamine-reuptake effects.' },
      { text: 'Toradol — opioid', why: 'Ketorolac is an NSAID.' },
      { text: 'Both are NSAIDs', why: 'No.' },
    ],
    answer: 0,
    explanation: 'Beyond MCAT scope; included because the lecture mixed them up.',
  },
  {
    id: 'q49', type: 'mcq', sectionId: 'p2s14',
    prompt: 'In which layer do keratinocytes lose their nuclei and organelles?',
    options: [
      { text: 'Stratum basale', why: 'Dividing, nucleated cells.' },
      { text: 'Stratum spinosum', why: 'Still nucleated; desmosome-rich.' },
      { text: 'Stratum granulosum', why: 'Correct — terminal differentiation/denucleation.' },
      { text: 'Papillary dermis', why: 'Not epidermis.' },
    ],
    answer: 2,
    explanation: 'Granulosum: keratohyalin granules, nuclei/organelles destroyed.',
  },
  {
    id: 'q50', type: 'mcq', sectionId: 'p2s14',
    prompt: 'Which statement about skin cancers is accurate?',
    options: [
      { text: 'SCC is simply an aggressive late stage of BCC.', why: 'They are distinct cancers (A24).' },
      { text: 'BCC rarely metastasizes but can destroy local tissue.', why: 'Correct.' },
      { text: 'Melanoma arises from keratinocytes.', why: 'From melanocytes.' },
      { text: 'BCC cannot cause harm because it is slow.', why: 'Local tissue destruction can be serious.' },
    ],
    answer: 1,
    explanation: 'BCC and SCC are separate keratinocyte-lineage cancers; melanoma is the melanocyte cancer.',
  },
  {
    id: 'q51', type: 'mcq', sectionId: 'p2s15',
    prompt: 'Langerhans cells of the skin are:',
    options: [
      { text: 'Pancreatic endocrine cells', why: 'Confusion with islets of Langerhans.' },
      { text: 'Melanin-producing cells in the basale', why: 'Those are melanocytes.' },
      { text: 'Dendritic antigen-presenting cells, mainly in the stratum spinosum', why: 'Correct (A26).' },
      { text: 'Simply macrophages', why: 'They are dendritic cells (A26).' },
    ],
    answer: 2,
    explanation: 'They capture antigen and migrate to lymph nodes to activate T cells.',
  },
  {
    id: 'q52', type: 'mcq', sectionId: 'p2s16',
    prompt: 'Which skin layer lacks blood vessels?',
    options: [
      { text: 'Papillary dermis', why: 'Contains capillary loops.' },
      { text: 'Reticular dermis', why: 'Vascular.' },
      { text: 'Epidermis', why: 'Correct — nourished by diffusion.' },
      { text: 'Hypodermis', why: 'Vascular.' },
    ],
    answer: 2,
    explanation: 'Nutrients diffuse up from dermal papillary capillaries.',
  },
  {
    id: 'q53', type: 'mcq', sectionId: 'p2s17',
    prompt: 'A 250 Hz tuning fork placed on the skin is detected best by:',
    options: [
      { text: 'Merkel cells', why: 'Sustained pressure/texture.' },
      { text: 'Ruffini endings', why: 'Stretch.' },
      { text: 'Pacinian corpuscles', why: 'Correct — high-frequency vibration.' },
      { text: 'Meissner corpuscles', why: 'Light touch / low-frequency flutter.' },
    ],
    answer: 2,
    explanation: 'Pacinian lamellae filter steady pressure; they respond to rapid changes.',
  },
  {
    id: 'q54', type: 'mcq', sectionId: 'p2s17',
    prompt: 'Which receptor signals sustained light pressure, edges and texture?',
    options: [
      { text: 'Merkel cell (slowly adapting)', why: 'Correct (A27).' },
      { text: 'Pacinian corpuscle', why: 'Deep pressure / vibration.' },
      { text: 'Ruffini ending', why: 'Stretch.' },
      { text: 'Meissner corpuscle', why: 'Rapidly adapting light touch.' },
    ],
    answer: 0,
    explanation: 'Correction A27: Merkel ≠ deep pressure.',
  },
  {
    id: 'q55', type: 'mcq', sectionId: 'p2s18',
    prompt: 'Sweating cools the body mainly because:',
    options: [
      { text: 'Water’s high specific heat absorbs heat as sweat warms', why: 'Minor contribution (A28).' },
      { text: 'Evaporation absorbs heat (high heat of vaporization)', why: 'Correct.' },
      { text: 'Sweat reflects sunlight', why: 'No.' },
      { text: 'Hot air is required to pull heat away', why: 'Evaporation works in any air that isn’t saturated.' },
    ],
    answer: 1,
    explanation: '≈ 2.4 kJ removed per gram evaporated; dripping sweat cools little.',
  },
  {
    id: 'q56', type: 'mcq', sectionId: 'p2s18',
    prompt: 'Shivering generates heat because:',
    options: [
      { text: 'Smooth muscle contracts in the skin', why: 'That is the arrector pili (goosebumps).' },
      { text: 'Skeletal muscle contractions hydrolyze ATP, most of which becomes heat', why: 'Correct.' },
      { text: 'Blood vessels dilate', why: 'They constrict in cold.' },
      { text: 'Sweat glands secrete warm fluid', why: 'No.' },
    ],
    answer: 1,
    explanation: 'Muscle contraction is inefficient; much ATP energy is released as heat.',
  },
];
