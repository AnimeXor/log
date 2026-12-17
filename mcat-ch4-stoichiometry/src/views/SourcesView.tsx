import { useEffect } from 'react';
import { SECTIONS, VIDEO_LENGTH, VIDEO_URL } from '../data/sections';
import { SCENES } from '../scenes/registry';
import { Badge } from '../ui/Badge';
import { RichText } from '../ui/Chem';

/** Reference values the lecture does not state; each is labelled “added by this app” where it appears. */
const APP_VALUES: { what: string; value: string; basis: string; where: string }[] = [
  { what: 'Precise atomic weights', value: 'H 1.008, C 12.011, N 14.007, O 15.999, S 32.06, Cl 35.45 …', basis: 'IUPAC standard atomic weights (abridged, conventional values)', where: 'Molar-mass calculators (“precise” setting), equivalent weights in Part 11' },
  { what: 'Avogadro constant', value: '6.02214076 × 10²³ mol⁻¹ (exact)', basis: '2019 SI definition; the lecture and the app’s arithmetic use 6.022 × 10²³', where: 'Parts 4–6' },
  { what: 'Carbon isotope abundances', value: '¹²C 98.93 %, ¹³C 1.07 %; ¹³C = 13.003 u', basis: 'IUPAC representative isotopic composition', where: 'Part 1 isotope-average diagram' },
  { what: 'Counting a mole at one per second', value: '≈ 1.9 × 10¹⁶ years vs universe ≈ 1.38 × 10¹⁰ years', basis: 'Arithmetic (6.022 × 10²³ s ÷ 3.156 × 10⁷ s/yr); cosmological age estimate', where: 'Part 4 magnitude diagram' },
  { what: 'ATP hydrolysis', value: 'ΔG°′ ≈ −30.5 kJ/mol', basis: 'Standard biochemistry textbook value (standard conditions, pH 7)', where: 'Part 20 energy diagram' },
  { what: 'Glucose anomers in water', value: '≈ 36 % α, 64 % β, < 1 % open chain', basis: 'Typical textbook equilibrium values (approximate)', where: 'Part 15 anomer diagram' },
  { what: '3D molecular structures', value: 'Coordinates for every 3D model', basis: 'Organic molecules: RDKit ETKDGv3 embedding + MMFF94 optimization (lowest-energy of 30 conformers). Inorganic ions: ideal VSEPR geometry with typical bond lengths. Illustrative, not measured structures.', where: '3D buttons on the lesson pages; turning models in Parts 26–29' },
  { what: 'Ionic radii in the NaCl lattice model', value: 'Na⁺ 102 pm, Cl⁻ 181 pm', basis: 'Shannon effective ionic radii (six-coordinate)', where: 'Part 1 3D lattice view' },
];

export default function SourcesView() {
  useEffect(() => {
    document.title = 'Sources & accuracy · Ch. 4 Stoichiometry';
  }, []);
  const scenes = SECTIONS.flatMap((s) => s.scenes.map((sid) => ({ s, d: SCENES[sid] })));
  return (
    <div className="sources">
      <h1>Sources &amp; accuracy</h1>

      <section className="card">
        <h2>Where the content comes from</h2>
        <ul>
          <li>
            <strong>The lecture:</strong> Yusuf A. Hasan, “2025–2026 MCAT General Chemistry, Chapter 4 – Compounds and Stoichiometry” ({VIDEO_LENGTH}),{' '}
            <a href={VIDEO_URL} target="_blank" rel="noopener noreferrer">
              YouTube
            </a>
            . <Badge kind="lecture" />
          </li>
          <li>
            <strong>The study guide you supplied</strong> (74 pages): part titles, timestamps, the cleaned caption record and its accuracy notes. The lecture record in each part is that guide’s lightly paraphrased caption text, not a verbatim transcript.
          </li>
          <li>
            <strong>Added by this app:</strong> worked practice items, a few examples where the board wasn’t captured, and the reference values below. Every one is labelled where it appears. <Badge kind="app" />
          </li>
        </ul>
      </section>

      <section className="card">
        <h2>Accuracy policy</h2>
        <ul>
          <li>When the instructor or the automatic captions got something wrong, the part shows a correction in three columns: <em>What my instructor said · Scientific clarification · What I should know for the MCAT</em>.</li>
          <li>Every number in a diagram is computed by the same code that the unit tests check (molar masses, balanced equations, formal charges, unit conversions, fraction simplification).</li>
          <li>Memory aids are marked as memory aids, with a caution where the aid isn’t literally true (for example, “carbo + hydrate” does not mean carbon plus water makes glucose).</li>
          <li>Nothing here was checked against live web sources while this version was built. The reference values below are standard textbook or IUPAC values; verify against a current reference if a number matters for your work.</li>
          <li>The Atlas anatomy files mentioned in the instructions were not attached, and anatomy isn’t part of this chemistry chapter, so the 3D views use molecular models instead.</li>
        </ul>
      </section>

      <h2>Reference values added by this app</h2>
      <div className="scroll" tabIndex={0} role="region" aria-label="Reference values table (scrolls sideways on small screens)">
        <table className="ion-table">
          <thead>
            <tr>
              <th scope="col">What</th>
              <th scope="col">Value</th>
              <th scope="col">Basis</th>
              <th scope="col">Used in</th>
            </tr>
          </thead>
          <tbody>
            {APP_VALUES.map((v) => (
              <tr key={v.what}>
                <th scope="row">{v.what}</th>
                <td>{v.value}</td>
                <td className="small">{v.basis}</td>
                <td className="small">{v.where}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Every diagram and its source</h2>
      <div className="scroll" tabIndex={0} role="region" aria-label="Diagram sources table (scrolls sideways on small screens)">
        <table className="ion-table">
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Diagram</th>
              <th scope="col">Source</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {scenes.map(({ s, d }) => (
              <tr key={d.id}>
                <td className="num">
                  <a href={`#${s.id.toLowerCase()}`}>{s.seq}</a>
                </td>
                <td>{d.title}</td>
                <td>{d.source === 'lecture' ? <Badge kind="lecture">Lecture</Badge> : d.source === 'app' ? <Badge kind="app">Added by this app</Badge> : <Badge kind="lecture">Lecture + app details</Badge>}</td>
                <td className="small">{d.sourceNote ? <RichText text={d.sourceNote} /> : <RichText text={d.repr} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
