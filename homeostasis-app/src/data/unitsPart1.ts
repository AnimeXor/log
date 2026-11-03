import type { TeachingUnit } from './types';

// Teaching layer for Part 1. Paraphrases are clearly separated from the lecture record;
// anything Yusuf did not say is placed in `added` or in a Correction and labelled in the UI.
export const UNITS_PART1: TeachingUnit[] = [
  {
    sectionId: 'p1s01',
    shortTitle: 'Kidney blood supply',
    yield: 'core',
    visuals: ['kidneyOverview', 'urinary3d'],
    lookingAt: 'The two kidneys on the back wall of the abdomen, the big artery that feeds them (aorta), and the big vein that drains them (inferior vena cava).',
    card: {
      plain:
        'Homeostasis means keeping the body’s internal conditions within a useful range. The kidneys are the stars of this chapter. You have two, one on each side. Each gets blood straight from the aorta through a renal artery and sends it back through a renal vein into the inferior vena cava (IVC).',
      simple:
        'Your body tries to keep things “just right” inside. Two kidneys help a lot. A big pipe from the heart (the aorta) sends blood into each kidney, and a big return pipe (the IVC) takes it back.',
      technical:
        'The paired renal arteries arise directly from the abdominal aorta (≈L1–L2). Renal veins drain into the inferior vena cava, which lies to the right of the midline; therefore the left renal vein is longer and crosses anterior to the aorta to reach it.',
      why: 'Coming straight off the aorta delivers blood at high pressure, which the kidneys need for filtration (next sections). The IVC’s right-sided position is simple geometry: the left kidney is farther from it.',
      professorEmphasized: [
        'Kidneys are the biggest MCAT priority in this chapter.',
        '“Renal” simply means related to the kidney.',
        'Class questions: How many kidneys? (two) Where do renal arteries arise? (aorta) Where do renal veins empty? (IVC)',
        'IVC is on the body’s right → left renal vein travels farther.',
      ],
      mcat: ['Renal arteries come directly off the aorta; renal veins drain into the IVC.', 'Left renal vein is longer (IVC on the right).'],
      commonMistake: 'Mixing up which side is longer: it is the LEFT renal VEIN (the right renal ARTERY is the longer artery because it passes behind the IVC).',
      correctPicture: 'Aorta slightly left of midline, IVC slightly right; each kidney’s vessels enter and leave at its medial notch (hilum).',
      learnMore: ['The opening minutes also include course logistics (Chapter 11 skipped as a re-upload, Chapter 12 next, chemistry after) and classroom jokes; these are kept verbatim in the lecture record below.'],
    },
    added: ['The kidneys receive roughly 20–25% of resting cardiac output (OpenStax A&P 25.5). Added context — not stated in this section.', 'The right renal artery is the longer renal artery because it passes behind the IVC. Added anatomical context.'],
    recall: [
      { q: 'Where do the renal arteries arise?', a: 'Directly from the abdominal aorta.', why: 'They are direct aortic branches, delivering high-pressure blood for filtration.' },
      { q: 'Where do the renal veins empty, and which one is longer?', a: 'Into the inferior vena cava; the left renal vein is longer.', why: 'The IVC lies to the body’s right, so the left kidney’s vein has farther to travel (and crosses in front of the aorta).' },
    ],
    review: { sentence: 'Two kidneys receive blood from the aorta via renal arteries and return it to the IVC via renal veins.', relationship: 'Aorta → renal artery → kidney → renal vein → IVC → heart', fact: 'Left renal vein is longer because the IVC is on the right.' },
    concepts: ['homeostasis-def', 'kidney-priority', 'two-kidneys', 'renal-artery-aorta', 'renal-vein-ivc', 'left-renal-vein-long'],
  },
  {
    sectionId: 'p1s02',
    shortTitle: 'What a nephron does',
    yield: 'core',
    visuals: ['nephronJob'],
    prerequisites: ['p1s01'],
    lookingAt: 'The job description of the nephron — the kidney’s microscopic working unit — and where its product (urine) goes.',
    card: {
      plain:
        'The nephron is the kidney’s functional unit: a tiny tube built from specialized cells. It filters fluid out of the blood, then decides what to keep and what to throw away. It keeps useful compounds (like glucose), the ions the body needs (like Na⁺ and K⁺), and water (“volume”). Whatever is left becomes urine, which drains into the renal pelvis, down the ureter, and into the bladder for storage.',
      simple:
        'Each kidney has about a million tiny filters called nephrons. They pull fluid out of the blood, grab back the good stuff (sugar, salts the body needs, water), and let the leftovers become pee.',
      technical:
        'The nephron filters plasma at the glomerulus, then modifies the filtrate by tubular reabsorption and secretion, adjusting final urine volume and osmolarity. Final urine flows through collecting ducts → minor and major calyces → renal pelvis → ureter → urinary bladder.',
      why: 'Filtration is non-selective by size, so the body must actively recover what it still needs. That recovery is what lets the kidney regulate volume, ions, and osmolarity.',
      whatChanged: 'Blood plasma → filtrate (inside the tubule) → urine (after processing).',
      professorEmphasized: ['Nephron = functional unit — a group of highly specialized cells working together.', 'Keep useful compounds, ions, and volume. “Volume” means water.', 'Urine is the end product; it collects in the renal pelvis → ureter → bladder (which stores urine).'],
      mcat: ['Nephron = functional unit of the kidney.', 'Only plasma is filtered — cells and large proteins stay in the blood.'],
      dontOverthink: 'Yusuf asked what fraction of blood is water but no answer appears in the captions — it is not part of what he taught.',
      commonMistake: 'Thinking “the kidney excretes blood.” Yusuf revised this wording himself: the kidney prepares material for excretion.',
      correctPicture: 'Plasma is skimmed off into the nephron; the tube then reclaims most of it.',
    },
    corrections: [
      { id: 'A1', said: 'Early wording: the nephron excretes blood (he revises this to “preparing material for excretion”).', clarified: 'Whole blood never becomes urine. A portion of plasma is filtered, and that filtrate is modified by the tubules into urine.', mcat: 'Filtrate ≠ blood. Urine = processed filtrate.' },
    ],
    added: ['Between nephrons and the renal pelvis lie collecting ducts and calyces; the lecture gives the simplified route (notes’ clarification at 06:30).', 'For reference only (not Yusuf’s answer): plasma is ~55% of blood volume and is ~90–92% water.'],
    recall: [
      { q: 'What does “volume” mean when Yusuf says the nephron keeps volume?', a: 'Water.', why: 'Saving water preserves the fluid component of blood (circulating volume).' },
      { q: 'Trace urine from a nephron to storage.', a: 'Collecting duct → calyces → renal pelvis → ureter → bladder.', why: 'The lecture’s simplified route is pelvis → ureter → bladder; ducts and calyces lie upstream of the pelvis.' },
    ],
    review: { sentence: 'The nephron filters plasma and selectively reclaims compounds, ions, and water; the rest becomes urine.', relationship: 'Plasma → filtrate → urine → pelvis → ureter → bladder', fact: 'Nephron = functional unit; ~1 million per kidney.' },
    concepts: ['nephron-functional-unit', 'nephron-specialized-cells', 'nephron-jobs', 'plasma-not-blood', 'keep-compounds-ions-volume', 'ions-def', 'urine-route', 'bladder-stores'],
  },
  {
    sectionId: 'p1s03',
    shortTitle: 'FAST & compartment pressure',
    yield: 'context',
    visuals: ['compartment'],
    lookingAt: 'A clinical detour: ultrasound for trauma, and what happens when pressure rises inside a closed muscle compartment.',
    card: {
      plain:
        'Muscles in the arm and leg sit inside tough, non-stretchy wrappers of connective tissue called fascia. If bleeding or swelling adds volume inside one of these closed compartments, pressure rises because the walls cannot expand. High pressure squeezes small vessels and nerves, starving the tissue of oxygen; prolonged ischemia can cause necrosis (tissue death). A fasciotomy cuts the fascia to release the pressure.',
      simple: 'Imagine stuffing more and more into a tight sleeve. The squeeze crushes the tiny blood tubes inside, so muscles can’t get oxygen. Doctors cut the sleeve open to let the pressure out.',
      technical:
        'Compartment syndrome: increased intracompartmental pressure within a non-compliant osteofascial compartment reduces the arteriovenous perfusion gradient, causing ischemia of muscle and nerve; treatment is decompressive fasciotomy of the involved compartment(s). FAST (Focused Assessment with Sonography for Trauma) searches for free fluid (possible hemorrhage).',
      why: 'Pressure = what happens when volume is added to a space that cannot expand (low compliance). Once tissue pressure approaches capillary/venous pressure, blood stops flowing through the tissue.',
      professorEmphasized: ['Compartment syndrome identified by the class.', 'Fascia = tough connective tissue; fasciotomy opens it.', 'Depth of incision depends on the affected compartment.', 'Lab story: his bladder was strikingly distended on ultrasound.'],
      mcat: ['Low-yield clinical context. Useful principle: adding volume to a closed, stiff space raises pressure and can cut off perfusion.'],
      commonMistake: '“Cut through everything” — no: the surgeon releases the specific involved fascia.',
    },
    corrections: [
      { id: 'A2', said: 'Chest bleeding is easier to judge than abdominal; pelvic bleeding is hard to gauge; FAST acronym started then self-corrected.', clarified: 'FAST = Focused Assessment with Sonography for Trauma. The pelvic view is part of FAST; eFAST adds thoracic views. Chest bleeding is not automatically obvious.', mcat: 'Not core MCAT content — know only the pressure–perfusion principle.' },
      { id: 'A2', said: 'Incision depth depends on the compartment (superficial vs deep muscles in different fascial spaces).', clarified: 'Correct direction: fasciotomy releases the involved fascia; there is no rule to “cut through everything.”', mcat: 'Context only.' },
    ],
    recall: [{ q: 'Why does bleeding into a fascial compartment endanger the limb?', a: 'Pressure rises in the non-expandable space, compressing vessels and nerves → ischemia → possible necrosis.', why: 'Fascia has low compliance, so added volume becomes added pressure.' }],
    review: { sentence: 'Added volume in a stiff fascial compartment raises pressure, choking off perfusion; fasciotomy relieves it.', relationship: '↑ volume in closed space → ↑ pressure → ↓ perfusion → ischemia/necrosis', fact: 'FAST = Focused Assessment with Sonography for Trauma (context).' },
    concepts: ['fast-exam', 'compartment-syndrome', 'fascia-fasciotomy', 'necrosis', 'bladder-ultrasound'],
  },
  {
    sectionId: 'p1s04',
    shortTitle: 'Cortex, medulla & drainage',
    yield: 'core',
    visuals: ['kidneySection', 'sphincters', 'kidneyCut3d'],
    prerequisites: ['p1s02'],
    lookingAt: 'A kidney cut in half (coronal section) showing the outer cortex, inner medulla, and the central collecting system — plus the two urethral sphincters.',
    card: {
      plain:
        'Cut a kidney in half like a bean. The outer rim is the cortex; the inner zone is the medulla. Each nephron starts in the cortex, dips down into the medulla as a loop, and comes back up. About a million nephrons per kidney point their drainage inward toward the center, where urine collects in the renal pelvis and leaves through the ureter. At the bladder outlet, two sphincters hold urine in: an internal one you can’t control and an external one you can.',
      simple: 'Kidney = outer “crust” (cortex) and inner “filling” (medulla). The tiny tubes start in the crust, dip into the filling, and come back. Pee collects in the middle and goes down a tube. Two muscle rings at the bladder keep it in — one automatic, one you control.',
      technical:
        'Renal cortex (outer) contains renal corpuscles and convoluted tubules; the medulla (inner) consists of renal pyramids containing loops of Henle and collecting ducts. Papillae drain into minor calyces → major calyces → renal pelvis → ureter. Internal urethral sphincter: smooth muscle, autonomic (involuntary). External urethral sphincter: skeletal muscle, somatic (voluntary).',
      why: 'The cortex/medulla layout matters because the medulla becomes very salty (later sections). Placing the loop in the medulla is how the kidney can concentrate urine.',
      professorEmphasized: ['Focus on the outside-vs-inside relationship, not the diagram’s colors.', 'One nephron spans different environments: cortical portions above, loop extending into the medulla below.', 'Internal/involuntary vs external/voluntary is the MCAT contrast.'],
      mcat: ['Cortex = outer, medulla = inner.', 'Internal urethral sphincter: smooth, involuntary. External: skeletal, voluntary.'],
      commonMistake: 'Calling both sphincters voluntary because “you can hold it.” You hold it with the EXTERNAL (skeletal) sphincter.',
      correctPicture: 'Pyramids (medulla) point their tips (papillae) toward the central pelvis like funnels.',
    },
    corrections: [
      { id: 'A3', said: 'Mentions a “renal portal system” and chooses not to develop it.', clarified: 'Humans have two capillary beds in series (glomerular → peritubular/vasa recta) between afferent and efferent arterioles — not a separately named renal portal vein system.', mcat: 'Know: glomerular capillaries sit between two arterioles; a second capillary bed follows.' },
    ],
    added: ['Suggested reference: a Kaplan (or similar) kidney diagram showing cortex, medulla, pelvis, artery and vein — the app’s section view replaces that lookup.'],
    recall: [
      { q: 'Which urethral sphincter is under voluntary control, and what muscle type is it?', a: 'External urethral sphincter — skeletal muscle.', why: 'Voluntary control requires somatic motor neurons acting on skeletal muscle; the internal sphincter is smooth muscle under autonomic control.' },
      { q: 'Roughly how many nephrons are in one kidney?', a: 'About one million.', why: 'Each is tiny; together they form the bulk of cortex and medulla.' },
    ],
    review: { sentence: 'Nephrons start in the cortex, loop into the medulla, and drain inward to the pelvis → ureter → bladder.', relationship: 'Cortex (outer) / medulla (inner) / pelvis (center)', fact: 'Internal sphincter = smooth/involuntary; external = skeletal/voluntary.' },
    concepts: ['cortex-medulla', 'nephron-spans', 'million-nephrons', 'renal-pelvis', 'renal-portal', 'sphincters', 'urine-route'],
  },
  {
    sectionId: 'p1s05',
    shortTitle: 'Osmolarity & urine concentration',
    yield: 'core',
    visuals: ['osmoregulation'],
    prerequisites: ['p1s02'],
    lookingAt: 'How the blood’s solute concentration (osmolarity) determines whether the kidney makes dilute or concentrated urine.',
    card: {
      plain:
        'Osmolarity is how many dissolved particles there are per volume of water. If blood osmolarity is LOW, there is too much water for the solutes — so the kidney gets rid of the extra water, and urine becomes dilute. If blood osmolarity is HIGH, there is too little water — so the kidney holds on to water, and urine becomes concentrated. Yusuf immediately adds a catch: if blood is dilute but the person is also dangerously low on volume, the body may still save water.',
      simple: 'Think of blood like lemonade. Too watery? Pee out extra water (pale pee). Too strong? Keep water in (dark pee). But if you’re running low on blood overall, the body saves water anyway.',
      technical:
        'Osmoregulation adjusts renal free-water handling, chiefly via ADH. ↓ plasma osmolality → ↓ ADH → collecting ducts less water-permeable → dilute urine (water diuresis). ↑ plasma osmolality → ↑ ADH → aquaporin-2 insertion → concentrated urine. Marked hypovolemia can stimulate ADH non-osmotically, overriding low osmolality.',
      why: 'Concentration = solute ÷ volume. Recovering water raises the denominator in blood (lowers osmolarity) and leaves less water with urinary wastes (urine becomes concentrated).',
      professorEmphasized: ['Low osmolarity → retain salts, lose extra water → dilute urine (his starting rule).', 'Immediate qualification: low osmolarity can coexist with dangerously low volume.', 'High osmolarity → water retention.', 'Keep the blood-versus-urine contrast in mind.'],
      mcat: ['Blood osmolarity and urine concentration move in OPPOSITE directions when the kidney is correcting: high blood osmolarity → concentrated urine.', 'ADH level is the main switch.'],
      dontOverthink: 'You don’t need numbers here — just the direction of each response.',
      commonMistake: 'Assuming low osmolarity always triggers increased salt reabsorption. The central response is LOWER ADH (water excretion).',
    },
    corrections: [
      { id: '—', said: 'Starting rule: with low osmolarity, retain salts and lose extra water.', clarified: 'Lower ADH (more water excreted) is the central response; low osmolarity by itself does not guarantee increased salt reabsorption (notes’ clarification at 14:25).', mcat: 'Low plasma osmolality → ↓ ADH → dilute urine.' },
    ],
    recall: [
      { q: 'Blood osmolarity is high. Predict ADH and urine concentration.', a: 'ADH ↑; urine becomes concentrated (lower volume).', why: 'More aquaporins let water return to blood, diluting blood back toward normal and leaving concentrated urine.' },
      { q: 'Blood osmolarity is low but the person has lost a lot of blood volume. What might the body do with water?', a: 'Conserve it anyway.', why: 'Severe volume loss is a strong non-osmotic stimulus for ADH; protecting circulation takes priority (Yusuf’s qualification).' },
    ],
    review: { sentence: 'Low blood osmolarity → excrete water (dilute urine); high → retain water (concentrated urine).', relationship: 'Osmolarity = solute/volume; ADH sets water recovery', fact: 'Severe hypovolemia can override low osmolarity and still trigger water conservation.' },
    concepts: ['osmoregulation-def', 'osmolarity-low', 'osmolarity-low-volume', 'osmolarity-high', 'adh-central'],
  },
  {
    sectionId: 'p1s06',
    shortTitle: 'Glomerular filtration',
    yield: 'core',
    visuals: ['corpuscle'],
    prerequisites: ['p1s04'],
    lookingAt: 'The renal corpuscle: a ball of capillaries (glomerulus) inside a cup (Bowman’s capsule), with one arteriole in and one arteriole out.',
    card: {
      plain:
        'Each nephron begins with the glomerulus, a tangled tuft of capillaries, cupped by Bowman’s capsule. Blood ARRIVES through the afferent arteriole and EXITS through the efferent arteriole — so this capillary bed sits between two arterioles, not between an arteriole and a venule. Blood pressure shoves water and small dissolved particles through the capillary wall into Bowman’s space. That push-through is filtration.',
      simple: 'Picture a garden hose with tiny holes, curled into a ball inside a cup. Pressure squirts water and tiny bits out of the holes into the cup. Blood comes in one door (afferent = arrives) and leaves by another (efferent = exits).',
      technical:
        'Glomerular filtration is driven mainly by glomerular capillary hydrostatic pressure (opposed by plasma oncotic pressure and Bowman’s-space pressure). The filtration barrier comprises fenestrated endothelium, the glomerular basement membrane, and podocyte foot processes with filtration slits. Efferent arteriole → peritubular capillaries (and vasa recta) → venules → renal vein.',
      why: 'Having an arteriole on BOTH sides lets the kidney keep glomerular pressure high (and adjust it), which is what makes high-volume filtration possible.',
      professorEmphasized: ['Afferent = Arrives; Efferent = Exits — he slows down the pronunciation on purpose.', 'Imagine the physiology dramatically: blood pushed against the barrier.', 'The exiting vessel is NOT the renal vein.'],
      mcat: ['Filtration = plasma → Bowman’s space, driven by pressure.', 'Glomerular capillaries lie between afferent and efferent arterioles.'],
      commonMistake: 'Thinking the efferent arteriole carries “venous” (deoxygenated) blood and is therefore a vein. Arteries/arterioles are defined by direction relative to the heart.',
      correctPicture: 'Renal artery → … → afferent arteriole → glomerulus → efferent arteriole → peritubular capillaries → venules → renal vein: ONE connected circulation.',
    },
    corrections: [
      { id: 'A3', said: 'The first bed is a pressure filter while a later bed supplies the kidney — framed in terms of oxygenation.', clarified: 'Arteries are defined by flow away from the heart, not oxygen content. The two capillary beds are in series in one connected circulation.', mcat: 'Two capillary beds in series; efferent is still an arteriole.' },
    ],
    added: ['MCAT extension (not in this lecture): constricting the efferent arteriole or dilating the afferent arteriole raises glomerular pressure and GFR; constricting the afferent lowers it.'],
    recall: [
      { q: 'What vessel carries blood OUT of the glomerulus?', a: 'The efferent arteriole (not a venule, not the renal vein).', why: 'Efferent = exits. It then feeds a second capillary bed around the tubules.' },
      { q: 'Name the three layers of the filtration barrier.', a: 'Fenestrated capillary endothelium, glomerular basement membrane, podocyte filtration slits.', why: 'Together they pass water and small solutes but hold back cells and most protein.' },
    ],
    review: { sentence: 'Pressure in the glomerulus pushes water and small solutes into Bowman’s space.', relationship: 'Afferent (arrives) → glomerulus → efferent (exits) → peritubular capillaries', fact: 'The glomerular capillary bed is between two arterioles.' },
    concepts: ['glomerulus-bowman', 'afferent-efferent', 'capillary-between-arterioles', 'artery-direction', 'filtration-pressure', 'filtration-barrier', 'efferent-not-vein', 'connected-circulation'],
  },
  {
    sectionId: 'p1s07',
    shortTitle: 'GFR calculation → why reabsorb',
    yield: 'high',
    visuals: ['gfr'],
    prerequisites: ['p1s06'],
    lookingAt: 'A dimensional-analysis problem that shows how much fluid the kidneys filter — and why almost all of it must come back.',
    card: {
      plain:
        'If an amount of fluid equal to your 5 L blood volume gets filtered every 40 minutes, the filtration rate is 5,000 mL ÷ 40 min = 125 mL/min, or about 2 mL every second. That is 500 mL every 4 minutes — about 180 L per day. Yet you only pee 1–2 L per day. So why aren’t you constantly losing liters? Reabsorption: the tubules return about 99% of the filtrate to the blood.',
      simple: 'The kidneys squeeze out a bathtub’s worth of fluid every day — but put almost all of it back. Without that “put it back” step, you’d have to drink nonstop.',
      technical:
        'GFR ≈ 125 mL/min (≈180 L/day) in a healthy adult. Urine output ≈ 1–2 L/day, so fractional water reabsorption ≈ 99%. GFR is plasma filtrate, distinct from renal blood flow (≈1–1.2 L/min) and renal plasma flow (≈600–650 mL/min); filtration fraction ≈ GFR/RPF ≈ 20%.',
      why: 'Filtration is fast and indiscriminate by size; reabsorption is what makes it safe. The calculation exists to make reabsorption feel necessary, not optional.',
      professorEmphasized: ['Units tell you which operation to do (dimensional analysis).', 'He makes — and has the class find — a unit mistake (an extra factor that gave ~2,000 mL).', '125 mL/min and ~2 mL/s describe the same rate.', 'The key question: why no enormous urine output? → reabsorption.'],
      mcat: ['Dimensional analysis: write units and cancel them.', 'GFR ≈ 125 mL/min; ~99% of filtered water is reabsorbed.'],
      dontOverthink: 'The class guesses (4 h, 1–2 h, 12 h, 40 min) were a warm-up; 40 min is the figure carried through the calculation.',
      commonMistake: 'Calling 125 mL/min the blood flow through the kidneys. It is the rate of FILTRATE formation (GFR).',
    },
    corrections: [
      { id: 'A4', said: 'How much blood is filtered?… five liters every forty minutes.', clarified: '125 mL/min is GFR — plasma filtrate, not whole-blood flow. An equivalent 5 L of filtrate forms in 40 min; it is not proof that every drop of blood is filtered once in that time. Renal blood flow ≈ 1 L/min.', mcat: 'GFR ≠ RBF. GFR ≈ 125 mL/min.' },
      { id: 'A5', said: 'Hydration riff: some students rely on Celsius instead of water.', clarified: 'Water in caffeinated drinks still counts toward fluid intake; moderate habitual coffee did not dehydrate habitual drinkers in a controlled study.', mcat: 'Context only.' },
    ],
    recall: [
      { q: 'Convert 5,000 mL per 40 min to mL/s.', a: '≈ 2.08 mL/s.', why: '5,000 mL ÷ 40 min = 125 mL/min; ÷ 60 s/min = 2.08 mL/s.' },
      { q: 'At 125 mL/min, how much filtrate forms in 4 minutes?', a: '500 mL.', why: '125 × 4 = 500 mL.' },
    ],
    review: { sentence: 'Kidneys filter ~125 mL/min (~180 L/day) yet excrete ~1.5 L/day, so ~99% is reabsorbed.', relationship: 'Excretion = filtration − reabsorption + secretion', fact: 'GFR (filtrate) ≠ renal blood flow.' },
    concepts: ['gfr-calc', 'dimensional-analysis', 'gfr-not-rbf', 'cumulative-filtrate', 'kidney-fist', 'why-reabsorption', 'caffeine-water', 'plasma-not-blood'],
  },
  {
    sectionId: 'p1s08',
    shortTitle: 'What stays; the four processes',
    yield: 'core',
    visuals: ['directions'],
    prerequisites: ['p1s06', 'p1s07'],
    lookingAt: 'Which particles pass the filter, and the four directional processes that define kidney physiology.',
    card: {
      plain:
        'Think of the filtration barrier as a net: water, salts, glucose, amino acids, and urea slip through; red cells, white cells, and large proteins stay in the blood. Because useful small solutes got through too, the nephron has to win them back. Moving something from the tubule back to the blood is REABSORPTION. Moving something from the blood (or tubule cells) INTO the tubule is SECRETION. Leaving the body in urine is EXCRETION. The capillaries that wrap the tubules (peritubular capillaries in the cortex; vasa recta alongside the medullary loops) are where reabsorbed material re-enters the blood.',
      simple: 'A net lets small fish through and keeps big fish. Kidney version: water and tiny stuff go through; cells and big proteins stay. Then: putting good stuff back in the blood = reabsorb. Pushing extra junk into the tube = secrete. Peeing it out = excrete.',
      technical:
        'Filtration: plasma → Bowman’s space. Reabsorption: tubular lumen → interstitium → peritubular capillary. Secretion: peritubular capillary/tubular cell → lumen. Excretion = filtered − reabsorbed + secreted. These terms are defined by direction; either can use active or passive transport.',
      why: 'The net is size-selective, not usefulness-selective — so selective reabsorption and secretion are needed to fine-tune what is kept.',
      professorEmphasized: ['Net analogy.', 'Cells and large proteins should NOT cross.', 'Fluid inside the tubule is filtrate, not blood.', 'He paused to recall the vessel name and self-corrected to “vasa recta.”', 'He told the class he might be wrong on secretion vs reabsorption — and corrected it at the start of Part 2.'],
      mcat: ['Reabsorption = lumen → blood. Secretion = blood → lumen. Direction defines them, not ATP use.', 'Normal filtrate is essentially cell-free with very little protein.'],
      commonMistake: 'Defining secretion as “active” and reabsorption as “passive.” Both can be either.',
      correctPicture: 'Always name the compartment: “out of the lumen” vs “into the lumen.”',
    },
    corrections: [
      { id: 'A6', said: 'Calls the return of salts to the bloodstream “secretion.”', clarified: 'That is REABSORPTION. Secretion moves substances from blood/tubular cells into the lumen; excretion is their departure in urine.', mcat: 'Reabsorption: lumen → blood.' },
      { id: 'A6', said: 'Tentatively distinguishes secretion vs reabsorption by active transport vs gradients (and says he may be wrong).', clarified: 'The distinction is DIRECTION, not energy use. Both processes can be active or passive.', mcat: 'Direction-based definitions only.' },
      { id: 'A7', said: 'Vasa recta wrap around the nephron.', clarified: 'Peritubular capillaries surround cortical tubules; vasa recta run alongside long loops in the medulla.', mcat: 'Cortex → peritubular capillaries; medulla → vasa recta.' },
    ],
    added: ['MCAT equation (added): amount excreted = amount filtered − amount reabsorbed + amount secreted.'],
    recall: [
      { q: 'Glucose moves from the PCT lumen back toward the peritubular capillary. Name the process.', a: 'Reabsorption.', why: 'It leaves the lumen and returns to the blood.' },
      { q: 'H⁺ moves from a tubular cell into the lumen. Name the process.', a: 'Secretion.', why: 'Movement INTO the lumen from blood/cells is secretion, regardless of energy source.' },
    ],
    review: { sentence: 'The filter keeps cells and large proteins; tubules then reabsorb (lumen→blood) or secrete (blood→lumen).', relationship: 'Excreted = filtered − reabsorbed + secreted', fact: 'Secretion vs reabsorption is about direction, not ATP.' },
    concepts: ['filter-net', 'cells-proteins-stay', 'small-solutes-filtered', 'secretion-error', 'four-processes', 'vasa-recta-peritubular', 'direction-not-atp', 'interstitium-def', 'filtrate-not-blood', 'secreted-substances', 'why-reabsorption'],
  },
  {
    sectionId: 'p1s09',
    shortTitle: 'Build the nephron route',
    yield: 'core',
    visuals: ['nephronRoute'],
    prerequisites: ['p1s06', 'p1s08'],
    lookingAt: 'The whole nephron, segment by segment, in the order filtrate travels.',
    card: {
      plain:
        'Follow the filtrate: from Bowman’s capsule into the proximal convoluted tubule (PCT — “proximal” = near the start; “convoluted” = coiled), down the descending limb of the loop of Henle, back up the ascending limb, into the distal convoluted tubule (DCT — “distal” = farther away), and finally into a collecting duct that is shared by several nephrons.',
      simple: 'The tube goes: cup → twisty part #1 → down the loop → up the loop → twisty part #2 → shared drain pipe.',
      technical: 'Bowman’s capsule → proximal convoluted tubule → (proximal straight tubule) → thin descending limb → thin ascending limb → thick ascending limb → distal convoluted tubule → connecting tubule → cortical → medullary collecting duct → papillary duct → minor calyx.',
      why: 'Each segment has different permeabilities and transporters; the order matters because each segment works on what the previous one left.',
      professorEmphasized: ['Kaplan: renal physiology is considered especially difficult in medical school — he agrees.', 'Stop copying. Close laptops, put pens away, understand the moving parts first; rewatch later for details.', 'The loop of Henle is the region that will need the most explanation.', 'Spelling: Henle.'],
      mcat: ['Order: Bowman’s → PCT → descending limb → ascending limb → DCT → collecting duct.'],
      dontOverthink: 'Sub-segments (thin vs thick ascending, connecting tubule) are optional detail; the six-step route is what the lecture builds.',
    },
    recall: [{ q: 'Put in order: DCT, descending limb, Bowman’s capsule, collecting duct, PCT, ascending limb.', a: 'Bowman’s capsule → PCT → descending limb → ascending limb → DCT → collecting duct.', why: 'Proximal (near) comes before distal (far); the loop goes down before up.' }],
    review: { sentence: 'Filtrate flows Bowman’s → PCT → descending → ascending → DCT → collecting duct.', relationship: 'Proximal = near the glomerulus; distal = farther', fact: 'Several nephrons drain into one collecting duct.' },
    concepts: ['renal-hard', 'listen-first', 'pct-name', 'loop-limbs', 'dct-name', 'collecting-duct'],
  },
  {
    sectionId: 'p1s10',
    shortTitle: 'Loop in the medullary gradient',
    yield: 'core',
    visuals: ['nephronGradient'],
    prerequisites: ['p1s04', 'p1s09'],
    lookingAt: 'The nephron placed back into the kidney: cortex above, medulla below, with the medulla getting saltier the deeper you go.',
    card: {
      plain:
        'Bowman’s capsule and the PCT sit in the cortex. The loop dives into the medulla and comes back up to the cortex as the DCT. The deeper into the medulla, the more concentrated the surrounding tissue fluid (interstitium) becomes — from about 300 mOsm near the cortex to about 1,200 mOsm at the deepest point. That salty environment can pull water out of any tubule segment whose wall lets water through.',
      simple: 'The kidney’s inside gets saltier and saltier the deeper you go. A tube that lets water pass will lose water as it goes down into that salty zone.',
      technical: 'Medullary interstitial osmolality rises from ≈300 mOsm/kg at the corticomedullary junction to ≈1,200 mOsm/kg at the papillary tip (maximal values vary with physiological state). Water moves osmotically from water-permeable segments (descending limb; collecting duct with ADH) into the hypertonic interstitium.',
      why: 'Water moves by osmosis toward higher solute concentration — if a water path exists.',
      professorEmphasized: ['Zoom back out so “down the loop” has an anatomical meaning.', 'Label cortical and medullary regions before following the fluid.', 'What becomes more concentrated? The interstitium — not every compartment.'],
      mcat: ['The medullary interstitium is hypertonic and increasingly so with depth.'],
      commonMistake: 'Thinking “outside” means the kidney’s outer surface. It means outside the tubule, in the interstitial fluid.',
    },
    corrections: [{ id: 'A8', said: 'The deeper environment is more concentrated — “outside” the tubule.', clarified: '“Outside” = interstitial fluid outside the tubule, becoming more concentrated deeper in the medulla. The outer surface of the kidney is not saltier than its center.', mcat: 'Gradient = medullary interstitium.' }],
    added: ['Some steps of the student orientation exchange (35:50–36:05) are referential; captions cannot establish every pointed-at location.'],
    recall: [{ q: 'Where is the interstitium most concentrated?', a: 'Deep in the inner medulla (near the papillary tip), ≈1,200 mOsm.', why: 'The gradient increases with depth into the medulla.' }],
    review: { sentence: 'The medullary interstitium gets more concentrated with depth, pulling water from water-permeable segments.', relationship: 'Depth ↑ → interstitial osmolarity ↑ (≈300 → 1,200 mOsm)', fact: '“Outside” = interstitium, not kidney surface.' },
    concepts: ['segments-cortex-medulla', 'medullary-gradient', 'outside-means-interstitium', 'nephron-spans'],
  },
  {
    sectionId: 'p1s11',
    shortTitle: 'PCT: bulk recovery',
    yield: 'core',
    visuals: ['pctCell'],
    prerequisites: ['p1s08', 'p1s09'],
    lookingAt: 'A single PCT epithelial cell between the lumen (filtrate) and the blood, with its transporters.',
    card: {
      plain:
        'The PCT is the nephron’s workhorse. It reclaims the bulk of what the body needs: essentially all filtered glucose and amino acids, vitamins, and about two-thirds of filtered Na⁺, Cl⁻, K⁺, bicarbonate, and water. These leave the lumen and enter the peritubular capillaries. Because water follows the solutes in proportion, the fluid volume drops a lot but its concentration stays about the same (~300 mOsm — isotonic). The PCT also SECRETES: H⁺ and many organic ions and drugs move into the lumen here.',
      simple: 'Twisty part #1 grabs back most of the good stuff — all the sugar, protein building blocks, vitamins, and most of the salt and water. It takes back salt and water together, so the fluid doesn’t get saltier or more watery, just smaller.',
      technical:
        'Basolateral Na⁺/K⁺-ATPase keeps intracellular Na⁺ low, powering apical secondary active transport (SGLT for glucose, Na⁺–amino acid cotransport, Na⁺/H⁺ exchange NHE3). ~65–67% of filtered Na⁺ and water are reabsorbed isosmotically (AQP1, paracellular). Bicarbonate is reclaimed via H⁺ secretion. Organic anion/cation transporters secrete drugs and metabolites.',
      why: 'Water follows solute osmotically through highly water-permeable PCT epithelium, so the ratio of solute to water (osmolarity) is preserved.',
      whatChanged: 'Volume: 100% → ~33% of filtered load. Osmolarity: ~300 → ~300 mOsm. Glucose/amino acids: → ~0.',
      professorEmphasized: ['PCT = workhorse.', 'Examples: Na⁺, K⁺, Cl⁻, HCO₃⁻, glucose, amino acids.', 'Recovered solutes go back toward the blood.', 'The tubule is TRANSPORTING, not digesting.', 'Deliberately false shortcut: pretend things only enter the tubule when hormones put them there — he repeatedly says he knows it is false.'],
      mcat: ['PCT reabsorbs the majority of filtered water/Na⁺ and essentially all glucose & amino acids (when below transport maximum).', 'PCT fluid stays isotonic.', 'Secretion happens in the PCT too (H⁺, organic ions, drugs).'],
      commonMistake: 'Erasing secretion arrows from your mental model because of the lecture shortcut.',
      correctPicture: 'Big outward arrows (reabsorption) + smaller inward arrows (H⁺, drug secretion).',
    },
    corrections: [
      { id: 'A9', said: 'Pretend substances only enter the tubule when hormones put them there (explicitly flagged by him as false).', clarified: 'Secretion occurs without any special hormone signal. The PCT secretes H⁺ and many organic ions/drugs.', mcat: 'Keep the inward (secretion) arrows. MCAT questions can test PCT secretion.' },
      { id: 'A7', said: 'Recovered solutes go back to the blood.', clarified: 'Correct — and the PCT’s surrounding vessels are principally peritubular capillaries.', mcat: 'PCT → peritubular capillaries.' },
    ],
    added: ['Fragment about larger amino acids (37:55–38:10) is not clear enough to reconstruct. Individual amino acids are small; large PROTEINS are the intended contrast for the filter.'],
    recall: [
      { q: 'If the PCT reabsorbs two-thirds of filtered Na⁺, why does tubular osmolarity barely change?', a: 'Water is reabsorbed in proportion, so the solute:water ratio stays ≈ the same (isosmotic reabsorption).', why: 'High water permeability lets water follow solute osmotically.' },
      { q: 'True or false: no substance enters the PCT lumen except via hormone action.', a: 'False.', why: 'PCT secretes H⁺ and organic ions/drugs constitutively (correction A9).' },
    ],
    review: { sentence: 'PCT reclaims most Na⁺/water and all glucose/amino acids isosmotically, and secretes H⁺ and drugs.', relationship: 'Solute out → water follows → volume ↓, osmolarity unchanged', fact: 'PCT fluid stays ~300 mOsm (isotonic).' },
    concepts: ['pct-workhorse', 'pct-solutes', 'pct-to-peritubular', 'transport-not-digestion', 'pct-isotonic', 'false-shortcut-secretion', 'pct-secretion', 'filter-net'],
  },
  {
    sectionId: 'p1s12',
    shortTitle: 'Descending water, ascending salt',
    yield: 'core',
    visuals: ['countercurrent', 'loop'],
    prerequisites: ['p1s10', 'p1s11'],
    lookingAt: 'The loop of Henle’s two limbs, what each lets out, and how that builds the medullary gradient.',
    card: {
      plain:
        'Going DOWN (descending limb), the tube lets water out but not much salt. As it dives into ever-saltier medulla, water leaves at each level, and the fluid inside gets more concentrated. Coming back UP (ascending limb), the wall is waterproof — water can’t get back in — but salt is pumped out (actively in the thick part). So the fluid gets more dilute as it rises and leaves the loop more dilute than plasma. Why make the trip? The salt pumped out by the ascending limb is what makes the medulla salty in the first place — that gradient then pulls water from the descending limb and, later, from the collecting duct.',
      simple: 'Down the slide: water leaks out. Up the slide: salt gets pushed out, water can’t follow. The salt that gets pushed out is what keeps the floor salty, which pulls more water out next time.',
      technical:
        'Thin descending limb: highly water-permeable (AQP1), low NaCl permeability → tubular osmolality rises toward ≈1,200 mOsm at the bend (juxtamedullary nephrons). Ascending limb: water-impermeable; thin segment passive NaCl efflux, thick ascending limb active NaCl reabsorption (NKCC2). Fluid leaving the TAL is hypo-osmotic (≈100 mOsm). Countercurrent multiplication generates the corticomedullary gradient; vasa recta (countercurrent exchange) preserve it.',
      why: 'Separating water permeability (down) from salt transport (up), with flow in opposite directions, multiplies a small transverse difference (~200 mOsm) into a large vertical gradient.',
      whatChanged: 'Entering loop: ~300 mOsm. Hairpin: up to ~1,200 mOsm. Leaving loop: ~100 mOsm (dilute).',
      professorEmphasized: ['Mnemonic: “nothing goes in” the loop of Henle (warned that it is only partly true).', 'Saltier surroundings → more osmotic water recovery at each deeper level.', 'Descending → water reabsorption. Ascending → salt reabsorption.', 'Why the trip if it returns to the same region? Same surroundings ≠ same fluid contents.'],
      mcat: ['Descending limb: water out. Ascending limb: salt out, impermeable to water.', 'Loop of Henle creates the medullary gradient (countercurrent multiplier); fluid leaving it is dilute.'],
      commonMistake: 'Thinking water re-enters the ascending limb as it rises into less salty surroundings — it can’t: the ascending limb is water-impermeable.',
      correctPicture: 'Two limbs side by side, flow opposite, sharing one interstitium.',
    },
    corrections: [
      { id: 'A10', said: '“Nothing goes in” the loop of Henle (mnemonic).', clarified: 'Use selective permeability + transport as the explanation. Some substances do enter the loop (e.g., urea recycling in thin limbs).', mcat: 'Descending: water-permeable. Ascending: water-impermeable, NaCl out.' },
      { id: 'A10', said: 'The loop’s value is a long route through a concentrated environment.', clarified: 'The loop also CREATES the medullary gradient by countercurrent multiplication; the gradient is not just pre-existing. Fluid leaving the loop is typically dilute relative to plasma.', mcat: 'Countercurrent multiplier → gradient; vasa recta → preserve it.' },
    ],
    recall: [
      { q: 'Fluid is rising in the thick ascending limb through progressively less salty medulla. Does water enter?', a: 'No.', why: 'The ascending limb is impermeable to water; instead NaCl is pumped out, diluting the tubular fluid.' },
      { q: 'Is fluid leaving the loop of Henle hyper-, iso-, or hypo-osmotic to plasma?', a: 'Hypo-osmotic (≈100 mOsm).', why: 'The ascending limb removed salt without water.' },
    ],
    review: { sentence: 'Descending limb loses water; ascending limb loses salt only — building the medullary gradient and leaving dilute fluid.', relationship: 'Countercurrent multiplication: single effect ×flow → 300→1,200 mOsm gradient', fact: 'Ascending limb is impermeable to water.' },
    concepts: ['nothing-goes-in', 'descending-water', 'ascending-salt', 'why-loop-trip', 'countercurrent'],
  },
  {
    sectionId: 'p1s13',
    shortTitle: 'Distal nephron hormones',
    yield: 'core',
    visuals: ['distalHormones'],
    prerequisites: ['p1s12'],
    lookingAt: 'Where the two big hormones act at the end of the nephron: aldosterone (salt) and ADH (water).',
    card: {
      plain:
        'After the loop, the late distal tubule and collecting duct are where hormones fine-tune the final urine. Aldosterone makes these cells reabsorb more Na⁺ (and secrete K⁺). The collecting duct is the last chance to recover water: with ADH, it inserts water channels and loses water into the salty medulla, making concentrated urine; without ADH, water stays in and urine is dilute. The medullary gradient (up to ~1,200 mOsm vs ~290 mOsm in plasma) is maintained by salt pumping, urea recycling, and countercurrent exchange in the vasa recta.',
      simple: 'At the end of the tube, two “managers” decide: Aldosterone says keep salt. ADH says keep water. The tube passes through the salty zone one last time, so if ADH opens the water doors, water gets pulled out.',
      technical:
        'Aldosterone (mineralocorticoid) acts on principal cells of the late DCT/connecting tubule/collecting duct: ↑ ENaC, ↑ Na⁺/K⁺-ATPase, ↑ ROMK → ↑ Na⁺ reabsorption, ↑ K⁺ secretion. ADH (vasopressin) acts via V2 receptors → cAMP → AQP2 insertion in the apical membrane of collecting-duct principal cells → water reabsorption driven by the medullary gradient. Medullary hypertonicity depends on TAL NaCl transport, urea recycling, and vasa recta countercurrent exchange.',
      why: 'Because the collecting duct runs back down through the hypertonic medulla, simply changing its water permeability (ADH) controls how much water is pulled out.',
      professorEmphasized: ['DCT summarized as “PCT plus aldosterone” (corrected below).', 'Collecting duct = final adjustable water recovery, strongly controlled by ADH.', 'Look up a Kaplan nephron diagram to connect labels with flow.', 'Deep medulla ≈ 1,200 mOsm vs blood in the high 200s.', 'Ignore arrows pointing into the lumen (corrected below).'],
      mcat: ['Aldosterone → late DCT/collecting duct → ↑ Na⁺ reabsorption, ↑ K⁺ secretion.', 'ADH → collecting duct → ↑ water permeability (aquaporins).'],
      commonMistake: 'Treating the DCT as a smaller PCT. The PCT does bulk recovery; the distal nephron fine-tunes.',
    },
    corrections: [
      { id: 'A11', said: 'DCT = PCT plus aldosterone.', clarified: 'DCT and PCT are not interchangeable. PCT: bulk isosmotic recovery. Distal nephron: fine-tuning of ions. Aldosterone chiefly acts in the late distal tubule/connecting tubule and collecting duct.', mcat: 'Know segment-specific roles.' },
      { id: 'A10', said: 'Student: why not directly change the interstitium? He calls it a separate, hard-to-change space.', clarified: 'The gradient IS regulated physiologically: maintained by salt transport, urea recycling, and countercurrent exchange — not an uncontrollable third space.', mcat: 'Gradient sources: loop NaCl transport, urea recycling, vasa recta.' },
      { id: 'A9', said: 'Ignore arrows pointing into the lumen on the textbook diagram.', clarified: 'Keep the secretion/recycling arrows when studying the complete mechanism.', mcat: 'Secretion is testable.' },
    ],
    added: ['Plasma osmolality is roughly 275–295 mOsm/kg; the medullary maximum varies with physiological state.'],
    recall: [
      { q: 'Which hormone makes the collecting duct permeable to water?', a: 'ADH (antidiuretic hormone, vasopressin).', why: 'It inserts aquaporin-2 channels into the luminal membrane; water then moves into the hypertonic medulla.' },
      { q: 'Where does aldosterone chiefly act?', a: 'Late distal tubule / connecting tubule / collecting duct (principal cells).', why: 'Correction A11: not the whole DCT, and not the PCT.' },
    ],
    review: { sentence: 'Aldosterone (salt) and ADH (water) fine-tune the distal nephron and collecting duct.', relationship: 'ADH ↑ → water permeability ↑ → concentrated urine', fact: 'DCT ≠ PCT + aldosterone.' },
    concepts: ['aldosterone-distal', 'dct-not-pct', 'cd-adh', 'interstitium-question', 'gradient-maintenance', 'false-shortcut-secretion'],
  },
];
