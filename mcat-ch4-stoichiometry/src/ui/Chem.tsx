import { Fragment, type ReactNode } from 'react';
import { formulaSegments, formulaUnicode } from '../science/formula';

/** Renders a chemical formula with proper subscripts/superscripts: <Chem f="Cr2O7^2-" /> */
export function Chem({ f, className }: { f: string; className?: string }) {
  const segs = formulaSegments(f);
  return (
    <span className={`chem ${className ?? ''}`}>
      <span className="sr-only">{formulaUnicode(f)}</span>
      <span aria-hidden="true">
        {segs.map((s, i) =>
          s.kind === 'sub' ? <sub key={i}>{s.text}</sub> : s.kind === 'sup' ? <sup key={i}>{s.text}</sup> : <Fragment key={i}>{s.text}</Fragment>,
        )}
      </span>
    </span>
  );
}

/**
 * Tiny inline markup for authored teaching text:
 *   **bold**, *italic*, {C6H12O6} chemical formula, [[S07]] link to a lecture section
 */
export function RichText({ text, as = 'span' }: { text: string; as?: 'span' | 'p' }) {
  const nodes = parseRich(text);
  return as === 'p' ? <p>{nodes}</p> : <>{nodes}</>;
}

const TOKEN = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\{[^}]+\}|\[\[S\d\d(?:\|[^\]]+)?\]\])/g;

export function parseRich(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(TOKEN)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(<UnicodeChem key={k++} text={text.slice(last, idx)} />);
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={k++}>{parseRich(tok.slice(2, -2))}</strong>);
    else if (tok.startsWith('[[')) {
      const inner = tok.slice(2, -2);
      const [id, label] = inner.split('|');
      out.push(
        <a key={k++} href={`#${id!.toLowerCase()}`}>
          {label ?? `Part ${parseInt(id!.slice(1), 10)}`}
        </a>,
      );
    } else if (tok.startsWith('{')) out.push(<Chem key={k++} f={tok.slice(1, -1)} />);
    else out.push(<em key={k++}>{parseRich(tok.slice(1, -1))}</em>);
    last = idx + tok.length;
  }
  if (last < text.length) out.push(<UnicodeChem key={k++} text={text.slice(last)} />);
  return out;
}

const SUB_MAP: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const SUP_MAP: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '−' };

/** Converts runs of unicode sub/superscript characters (as in the lecture record) into <sub>/<sup>. */
export function UnicodeChem({ text }: { text: string }): ReactNode {
  // "N_A" (Avogadro's constant) is written plainly in authored text; show it as N with subscript A.
  if (text.includes('N_A')) {
    const bits = text.split('N_A');
    return (
      <>
        {bits.map((b, i) => (
          <Fragment key={i}>
            {i > 0 ? (
              <span aria-label="N A">
                N<sub>A</sub>
              </span>
            ) : null}
            <UnicodeChem text={b} />
          </Fragment>
        ))}
      </>
    );
  }
  const parts: ReactNode[] = [];
  let buf = '';
  let mode: 'n' | 'sub' | 'sup' = 'n';
  let k = 0;
  const flush = () => {
    if (!buf) return;
    if (mode === 'sub') parts.push(<sub key={k++}>{buf}</sub>);
    else if (mode === 'sup') parts.push(<sup key={k++}>{buf}</sup>);
    else parts.push(<Fragment key={k++}>{buf}</Fragment>);
    buf = '';
  };
  for (const ch of text) {
    const m: 'n' | 'sub' | 'sup' = SUB_MAP[ch] ? 'sub' : SUP_MAP[ch] ? 'sup' : 'n';
    if (m !== mode) {
      flush();
      mode = m;
    }
    buf += m === 'sub' ? SUB_MAP[ch] : m === 'sup' ? SUP_MAP[ch] : ch;
  }
  flush();
  return <>{parts}</>;
}
