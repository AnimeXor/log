import { Fragment, useState, type ReactNode } from 'react';
import { ACCURACY_NOTES } from '../data/lectureRecord.generated';

/**
 * Renders the notes' small markdown subset: **bold**, *italic*, [text](https://…) and accuracy-note
 * references [A3](#a3). Note references open inline instead of changing the page's hash route.
 */
export function RichText({ text, notes = true }: { text: string; notes?: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const parts = parse(text, (id) => setOpen((o) => (o === id ? null : id)), open, notes);
  const note = open ? ACCURACY_NOTES.find((n) => n.id.toLowerCase() === open) : null;
  return (
    <>
      {parts}
      {note ? (
        <div className="note-pop" role="note">
          <h4>Accuracy note {note.id}: {note.title}</h4>
          <RichText text={note.body} notes={false} />
        </div>
      ) : null}
    </>
  );
}

const TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|\*[^*\s][^*]*\*)/g;

function parse(text: string, onNote: (id: string) => void, open: string | null, notes: boolean): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(text))) {
    if (m.index > last) out.push(<Fragment key={k++}>{text.slice(last, m.index)}</Fragment>);
    const tok = m[0];
    if (tok.startsWith('**')) out.push(<strong key={k++}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith('[')) {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (mm) {
        const [, label, href] = mm;
        if (href.startsWith('#a')) {
          const id = href.slice(1).toLowerCase();
          out.push(notes ? (
            <button key={k++} type="button" className="note-link" aria-expanded={open === id} onClick={() => onNote(id)}>{label}</button>
          ) : <span key={k++}>{label}</span>);
        } else if (/^https?:\/\//.test(href)) {
          out.push(<a key={k++} href={href} target="_blank" rel="noopener noreferrer">{label}</a>);
        } else out.push(<Fragment key={k++}>{label}</Fragment>);
      }
    } else out.push(<em key={k++}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(<Fragment key={k++}>{text.slice(last)}</Fragment>);
  return out;
}

/** Note reference button used outside bullet text (e.g. in clarification cards). */
export function NoteRef({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const note = ACCURACY_NOTES.find((n) => n.id === id);
  if (!note) return null;
  return (
    <>
      <button type="button" className="note-link" aria-expanded={open} onClick={() => setOpen(!open)}>{id}: {note.title}</button>
      {open ? <div className="note-pop" role="note"><RichText text={note.body} notes={false} /></div> : null}
    </>
  );
}
