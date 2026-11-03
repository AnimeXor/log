import { LESSON_BY_ID, SOURCE_ENTRY_COUNT, LESSONS } from '../data';
import { CONCEPTS } from '../data/concepts';
import { accuracyCoverage, conceptCoverage, sectionCoverage, type Status } from '../data/coverage';
import { href } from '../lib/router';
import { Chip, Md } from '../components/ui';

const tone = (s: Status) => (s === 'COVERED' ? 'ok' : s === 'PARTIALLY COVERED' ? 'high' : s === 'UNRESOLVED' ? 'warn' : 'context');

function SecLink({ id }: { id: string }) {
  const l = LESSON_BY_ID.get(id);
  return l ? <a href={href({ view: 'learn', id })}>§{l.index + 1}</a> : <span>{id}</span>;
}

const SIMPLIFICATIONS = [
  'Kidney overview: proportions and vertebral levels approximate; liver, ribs and other organs omitted. Right renal artery shown passing behind the IVC; left renal vein in front of the aorta.',
  'Kidney section: coronal cut of a left kidney; 7 pyramids drawn (real kidneys have ~8–18); the nephron is drawn hugely enlarged.',
  'Glomerulus: particle sizes not to scale; small solutes drawn crossing ~1 in 4 (real filtration fraction ≈ 20%). Filtrate moves more slowly than blood for visibility.',
  'Nephron route: one juxtamedullary nephron straightened; osmolarity and volume values are illustrative textbook numbers. Volume in the descending limb does not fall 4-fold because urea/NaCl enter the thin limbs (urea recycling).',
  'Countercurrent multiplier: classic discrete teaching model (single effect 200 mOsm, equal volumes). It reproduces the textbook first cycles but overshoots at steady state because vasa recta washout is not modelled; the real steady state (≈1,200 mOsm) is shown separately.',
  'Osmoregulation model: ADH threshold ≈ 280 mOsm/kg, maximal by ≈ 300; constant ~600 mOsm/day solute excretion; urine 50–1,200 mOsm/kg.',
  'Compartment pressure: illustrative exponential pressure–volume curve; ΔP < 30 mmHg used as an approximate clinical threshold.',
  'RAAS: organs placed around a schematic “plasma band,” not an anatomical body map; angiotensinogen’s ~450-residue tail abbreviated; pressure gauge illustrative.',
  'MAP equation: idealized — baroreflexes that couple HR, SV and SVR are not simulated.',
  'Principal cell: ion counts and speeds are relative; amplification counts (1 → 10 → …) are illustrative only, as in the lecture.',
  'Vasopressin V1/V2 curves: illustrative dose–response showing V2 effects at lower concentrations than V1 vasoconstriction.',
  'Skin: epidermis drawn far thicker than real; cells and receptors enlarged; keratinocyte transit “about a month” is approximate.',
  'Receptor spike trains: schematic slowly- vs rapidly-adapting patterns, not recordings.',
  '3-D scenes: flow and hormone particles are greatly enlarged and slowed; hormone routes through the heart and lungs are shortened; bladder filling shown by scaling the real bladder mesh; kidney cut faces use the exact mesh outline with a fitted schematic interior.',
  'Thermoregulation: sweat rate and humidity–evaporation relation (≈ 1 − 0.95·RH) are illustrative; L_v ≈ 2.4 kJ/g.',
];

export function CoverageView() {
  const concepts = conceptCoverage();
  const secs = sectionCoverage();
  const acc = accuracyCoverage();
  const counts = concepts.reduce<Record<string, number>>((m, c) => ((m[c.status] = (m[c.status] ?? 0) + 1), m), {});
  const entryKinds = LESSONS.flatMap((l) => l.section.entries).reduce<Record<string, number>>((m, e) => ((m[e.kind] = (m[e.kind] ?? 0) + 1), m), {});
  return (
    <div className="page page--narrow">
      <h1>Sources & coverage audit</h1>
      <section className="block">
        <h2>Summary</h2>
        <ul>
          <li>
            <b>Source:</b> your file “Yusuf Chapter 10 Homeostasis — Complete Timestamped Notes” (caption-based notes of two YouTube lectures, 47:00.621 + 42:00.441). No transcript, slides, or Atlas files were supplied beyond this; the original board drawings were not available.
          </li>
          <li>
            <b>Lecture record:</b> all {SOURCE_ENTRY_COUNT} timestamped entries are parsed automatically from the file (build fails if any is missed) and shown verbatim in their section — {entryKinds.teaching ?? 0} teaching, {entryKinds.aside ?? 0} classroom asides, {entryKinds.gap ?? 0} caption gaps.
          </li>
          <li>
            <b>Sections:</b> {secs.filter((s) => s.status === 'COVERED').length}/{secs.length} lecture sections have a full teaching unit, in original order.
          </li>
          <li>
            <b>Concept inventory:</b> {CONCEPTS.length} instructional units — COVERED {counts.COVERED ?? 0}, PARTIALLY {counts['PARTIALLY COVERED'] ?? 0}, UNRESOLVED {counts.UNRESOLVED ?? 0}.
          </li>
          <li>
            <b>Accuracy notes:</b> {acc.filter((a) => a.inTeaching).length}/{acc.length} surfaced as “What Yusuf said / Scientific clarification / MCAT” panels.
          </li>
        </ul>
      </section>

      <section className="block">
        <h2>Honest limitations</h2>
        <ul>
          <li>
            <b>3-D anatomy.</b> The real 3-D meshes come from your Human Atlas archive (BodyParts3D 4.0, adult male, CC BY 4.0): 195 chapter-relevant meshes are embedded (positions quantized to &lt;0.03 mm). Animations (blood, urine, hormone particles; camera paths) are drawn along centrelines computed from the real vessel meshes. What the source does NOT contain is shown schematically and labelled: kidney internal anatomy on the cut face (outline exact), urethral sphincters (rings), lung surfaces (bronchial tree shown instead), the posterior/anterior pituitary boundary (approximate colouring), and all microscopic structures (nephron, cells, skin layers — the 3-D skin block is a procedural model).
          </li>
          <li>
            <b>Verification.</b> Corrections use the sources already cited in your notes (A1–A29 links below). Added facts (e.g., GFR ≈ 180 L/day, ~65% PCT reabsorption, V1/V2 receptors, receptor adaptation types) come from standard references (OpenStax Anatomy & Physiology 2e ch. 5 & 25; standard physiology texts). I did <b>not</b> re-fetch those pages live while building this, so treat added values as standard textbook approximations.
          </li>
          <li>
            <b>Captions, not audio.</b> The notes are caption-based; incomplete student questions and caption gaps are kept as they are rather than reconstructed.
          </li>
          <li>
            <b>No narration audio.</b> Story mode uses synchronized captions, not recorded narration.
          </li>
          <li>
            <b>Quiz items</b> are original practice questions, not official AAMC questions.
          </li>
        </ul>
      </section>

      <section className="block">
        <h2>Section-by-section coverage (lecture order)</h2>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>§</th>
                <th>Section</th>
                <th>Entries</th>
                <th>Visuals</th>
                <th>Corrections</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {secs.map((s) => {
                const l = LESSON_BY_ID.get(s.sectionId)!;
                return (
                  <tr key={s.sectionId}>
                    <td>
                      <SecLink id={s.sectionId} />
                    </td>
                    <td>
                      {l.section.title}
                      <br />
                      <small className="muted">
                        Part {l.section.part} · {l.section.startLabel}–{l.section.endLabel}
                      </small>
                    </td>
                    <td>
                      {s.entries} <small className="muted">({s.teaching} teaching)</small>
                    </td>
                    <td>{s.visuals || (l.unit?.yield === 'beyond' ? '— (aside)' : '—')}</td>
                    <td>{s.corrections}</td>
                    <td>
                      <Chip tone={tone(s.status)}>{s.status}</Chip>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="block">
        <h2>Lecture coverage map (concept inventory)</h2>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>ID</th>
                <th>Concept</th>
                <th>Type</th>
                <th>Taught</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {concepts.map((c) => {
                const meta = CONCEPTS.find((x) => x.id === c.id)!;
                return (
                  <tr key={c.id}>
                    <td>
                      <code style={{ fontSize: '0.75rem' }}>{c.id}</code>
                    </td>
                    <td>
                      {c.label}
                      {meta.emphasized ? <Chip tone="core">emphasized</Chip> : null}
                      {meta.accuracy?.length ? <small className="muted"> · {meta.accuracy.join(', ')}</small> : null}
                    </td>
                    <td>
                      <small>{meta.type}</small>
                    </td>
                    <td>
                      {c.taughtIn.map((id, i) => (
                        <span key={id}>
                          {i ? ', ' : ''}
                          <SecLink id={id} />
                        </span>
                      ))}
                    </td>
                    <td>
                      <Chip tone={tone(c.status)}>{c.status}</Chip>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="block">
        <h2>Accuracy notes A1–A29 (from your file) and where each is taught</h2>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>ID</th>
                <th>Correct statement & source</th>
                <th>Shown in</th>
              </tr>
            </thead>
            <tbody>
              {acc.map((a) => (
                <tr key={a.id}>
                  <td>
                    <b>{a.id}</b>
                    <br />
                    <small className="muted">{a.location}</small>
                  </td>
                  <td style={{ fontSize: '0.86rem' }}>
                    <Md text={a.statement} />
                  </td>
                  <td>
                    {a.where.map((id, i) => (
                      <span key={id}>
                        {i ? ', ' : ''}
                        <SecLink id={id} />
                      </span>
                    ))}
                    <br />
                    <Chip tone={tone(a.status)}>{a.status}</Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="block">
        <h2>Simplifications & model assumptions</h2>
        <ul>
          {SIMPLIFICATIONS.map((s) => (
            <li key={s} style={{ marginBottom: 6 }}>
              {s}
            </li>
          ))}
        </ul>
      </section>

      <section className="block">
        <h2>References</h2>
        <ul>
          <li>Lecture: Yusuf A. Hasan, “2025-2026 MCAT General Biology, Chapter 10 — Homeostasis,” Parts 1 & 2 (YouTube), via your supplied caption-based notes.</li>
          <li>All sources linked in accuracy notes A1–A29 above (NIDDK, OpenStax, Oregon State Open Text, DailyMed, NCI, WHO/FIGO, PubMed/PMC primary studies).</li>
          <li>BodyParts3D 4.0, © The Database Center for Life Science (DBCLS), CC BY 4.0 — https://dbarchive.biosciencedbc.jp/en/bodyparts3d/ ; Mitsuhashi et al., Nucleic Acids Res. 2009, doi:10.1093/nar/gkn613. Packaged by the Human Atlas app (MIT License, © 2026 ashemag), simplified ≤0.2% relative error.</li>
          <li>OpenStax, Anatomy & Physiology 2e — ch. 25 (urinary system: 25.4–25.8) and ch. 5 (integumentary system).</li>
          <li>OpenStax, Biology 2e — 2.2 (water), 6.4 (ATP), 41.4 (nitrogenous wastes). OpenStax, Chemistry 2e — 14.3 (acid–base strength).</li>
          <li>AAMC, “What’s on the MCAT Exam?” content outline (Biological and Biochemical Foundations: excretory and integumentary systems) — basis for “MCAT relevance” labels, which are inferred, not guaranteed.</li>
        </ul>
      </section>
    </div>
  );
}
