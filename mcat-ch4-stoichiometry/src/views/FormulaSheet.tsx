import { useEffect } from 'react';
import { useHotState } from '../shell/hot';
import { SECTIONS } from '../data/sections';
import { AVOGADRO_4SF } from '../science/elements';
import { FormulaError, molarMass, formulaUnicode } from '../science/formula';
import { conversionPath, convert, sci, type Quantity } from '../science/units';
import { Badge } from '../ui/Badge';
import { RichText } from '../ui/Chem';

interface Row {
  name: string;
  rel: string;
  units: string;
  example: string;
  part: string;
  app?: boolean;
}

const ROWS: Row[] = [
  { name: 'Molecular / formula weight', rel: 'M = Σ (number of atoms × atomic weight)', units: 'u per molecule (or formula unit) = g/mol', example: '{C6H12O6}: 6(12) + 12(1) + 6(16) = 180', part: 'S02' },
  { name: 'Avogadro’s number', rel: '1 mol = 6.022 × 10²³ entities', units: 'entities/mol', example: '6.022 × 10²³ u ≈ 1 g', part: 'S04' },
  { name: 'Grams → moles', rel: 'n = m ÷ M', units: 'g ÷ (g/mol) = mol', example: '48 g ÷ 180 g/mol = 4/15 ≈ 0.267 mol', part: 'S06' },
  { name: 'Moles → particles', rel: 'N = n × N_A', units: 'mol × (1/mol) = count', example: '0.267 mol × 6.022 × 10²³ = 1.61 × 10²³', part: 'S06' },
  { name: 'Particles → moles', rel: 'n = N ÷ N_A', units: 'count ÷ (1/mol) = mol', example: '1.61 × 10²³ ÷ 6.022 × 10²³ = 0.267 mol', part: 'S06' },
  { name: 'Conversion factor', rel: '(1 mol / 180 g) = 1 for glucose', units: 'same amount on top and bottom', example: '48 g × (1 mol / 180 g): grams cancel', part: 'S08' },
  { name: 'Estimate by bracketing', rel: 'bigger numerator → bigger; bigger denominator → smaller', units: '—', example: '50/180 (high) and 50/200 (low) trap 48/180', part: 'S10' },
  { name: 'Equivalent weight', rel: 'equivalent weight = M ÷ n', units: 'g/eq', example: '{H2SO4}: 98.07 ÷ 2 = 49.04 g/eq', part: 'S11' },
  { name: 'Normality', rel: 'N = n × M', units: 'eq/L', example: '1 N {H2CO3} = 0.5 M', part: 'S13' },
  { name: 'Molarity', rel: 'M = mol solute ÷ L of solution', units: 'mol/L', example: 'uses the final solution volume', part: 'S13' },
  { name: 'Formula at two scales', rel: 'subscript = atoms per molecule = mol atoms per mol', units: '—', example: '1 mol glucose → 6 mol C, 12 mol H, 6 mol O', part: 'S14' },
  { name: 'Empirical formula', rel: 'divide subscripts by their greatest common factor', units: '—', example: '{C6H12O6} ÷ 6 → {CH2O}', part: 'S16' },
  { name: 'Percent composition', rel: '%X = (count × atomic weight ÷ M) × 100%', units: '%', example: 'C in glucose: 72/180 = 40%', part: 'S17' },
  { name: 'Balancing', rel: 'change coefficients, never subscripts; C → H → O', units: 'atoms conserved', example: '{C9H20} + 14{O2} → 10{H2O} + 9{CO2}', part: 'S23' },
  { name: 'Formal charge', rel: 'FC = V − (lines + dots)', units: 'electron count', example: 'C in {CN^-}: 4 − (3 + 2) = −1', part: 'S26' },
  { name: 'Oxyanion names', rel: 'hypo-…-ite < -ite < -ate < per-…-ate', units: 'one O per step, same charge', example: '{ClO^-}, {ClO2^-}, {ClO3^-}, {ClO4^-}', part: 'S26' },
];

const REACTIONS = [
  { t: 'Combination', g: 'A + B → AB', e: '2H₂ + O₂ → 2H₂O', part: 'S19' },
  { t: 'Decomposition', g: 'AB → A + B', e: '2H₂O → 2H₂ + O₂', part: 'S19' },
  { t: 'Combustion', g: 'CₓHᵧ + O₂ → CO₂ + H₂O (+ heat)', e: 'CH₄ + 2O₂ → CO₂ + 2H₂O', part: 'S20' },
  { t: 'Single replacement', g: 'A + BC → AC + B', e: 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag', part: 'S21' },
  { t: 'Double replacement', g: 'AD + BC → AC + BD', e: 'partners swap', part: 'S21' },
  { t: 'Neutralization', g: 'acid + base → salt + water', e: 'NaOH + HCl → NaCl + H₂O', part: 'S22' },
];

const partLink = (id: string) => {
  const s = SECTIONS.find((x) => x.id === id)!;
  return <a href={`#${id.toLowerCase()}`}>Part {s.seq}</a>;
};

const Q_LABEL: Record<Quantity, string> = { grams: 'grams (g)', moles: 'moles (mol)', particles: 'particles (count)' };

function Converter() {
  const [formula, setFormula] = useHotState('conv-formula', 'C6H12O6');
  const [value, setValue] = useHotState('conv-amount', '48');
  const [fromRaw, setFrom] = useHotState('conv-unit', 'grams');
  const from: Quantity = fromRaw === 'moles' || fromRaw === 'particles' ? fromRaw : 'grams';
  let M = NaN;
  let err = '';
  try {
    M = molarMass(formula.trim(), 'rounded');
  } catch (e) {
    err = e instanceof FormulaError || e instanceof Error ? e.message : 'Unrecognized formula';
  }
  const v = Number(value);
  const ok = !err && Number.isFinite(v) && v >= 0 && value.trim() !== '';
  const others = (['grams', 'moles', 'particles'] as Quantity[]).filter((q) => q !== from);
  return (
    <div className="widget">
      <h3>Converter: grams ⇄ moles ⇄ particles</h3>
      <p className="small muted">
        <RichText text="Uses the lecture’s rounded atomic weights and N_A = 6.022 × 10²³ mol⁻¹. Moles are always the hub." />
      </p>
      <div className="grid3">
        <label className="field">
          <span className="label">Formula</span>
          <input value={formula} onChange={(e) => setFormula(e.target.value)} spellCheck={false} autoCapitalize="off" aria-describedby="conv-m" />
        </label>
        <label className="field">
          <span className="label">Amount</span>
          <input value={value} onChange={(e) => setValue(e.target.value)} inputMode="decimal" />
        </label>
        <label className="field">
          <span className="label">Unit</span>
          <select value={from} onChange={(e) => setFrom(e.target.value)}>
            {(['grams', 'moles', 'particles'] as Quantity[]).map((q) => (
              <option key={q} value={q}>
                {Q_LABEL[q]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p id="conv-m" className={err ? 'bad small' : 'small'} aria-live="polite">
        {err ? `Formula: ${err}` : `Molar mass of ${formulaUnicode(formula.trim())} = ${Number(M.toFixed(3))} g/mol`}
      </p>
      {ok ? (
        <ul className="conv-out" aria-live="polite">
          {others.map((to) => {
            const out = convert(v, from, to, M, AVOGADRO_4SF);
            const path = conversionPath(from, to)
              .map((s) => (s.by === 'M' ? (s.op === 'multiply' ? `× ${Number(M.toFixed(3))} g/mol` : `÷ ${Number(M.toFixed(3))} g/mol`) : s.factorLabel))
              .join(' then ');
            return (
              <li key={to}>
                <strong className="num">
                  {sci(out)} {to === 'grams' ? 'g' : to === 'moles' ? 'mol' : 'particles'}
                </strong>{' '}
                <span className="small muted">({path})</span>
              </li>
            );
          })}
        </ul>
      ) : !err ? (
        <p className="small bad">Enter a number of zero or more.</p>
      ) : null}
    </div>
  );
}

export default function FormulaSheet() {
  useEffect(() => {
    document.title = 'Formula sheet · Ch. 4 Stoichiometry';
  }, []);
  return (
    <div className="formulas">
      <h1>Formula sheet</h1>
      <p className="lede">Every relationship from the chapter, with units and the lecture’s own example. Quantity colours match the diagrams: particles, moles, mass, volume.</p>
      <div className="legend" aria-label="Quantity colours">
        <span><i style={{ background: 'var(--q-particles)' }} /> particles</span>
        <span><i style={{ background: 'var(--q-moles)' }} /> moles</span>
        <span><i style={{ background: 'var(--q-mass)' }} /> mass</span>
        <span><i style={{ background: 'var(--q-volume)' }} /> volume</span>
        <span><i style={{ background: 'var(--q-eq)' }} /> equivalents</span>
      </div>
      <Converter />
      <h2>Relationships</h2>
      <div className="scroll" tabIndex={0} role="region" aria-label="Table of formulas and relationships (scrolls sideways on small screens)">
        <table className="ion-table formula-table">
          <thead>
            <tr>
              <th scope="col">What</th>
              <th scope="col">Relationship</th>
              <th scope="col">Units</th>
              <th scope="col">Example</th>
              <th scope="col">Part</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                <td>
                  <RichText text={r.rel} />
                </td>
                <td className="small">{r.units}</td>
                <td className="small">
                  <RichText text={r.example} />
                </td>
                <td>{partLink(r.part)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Reaction types</h2>
      <div className="grid3">
        {REACTIONS.map((r) => (
          <div key={r.t} className="panel">
            <h3>{r.t}</h3>
            <p>
              <strong>{r.g}</strong>
            </p>
            <p className="small">{r.e}</p>
            <p className="small">{partLink(r.part)}</p>
          </div>
        ))}
      </div>
      <p className="small muted">
        The methane combustion example is chosen by this app (the fuel isn’t named in the captions) <Badge kind="app" />. Everything else above is from the lecture.
      </p>
    </div>
  );
}
