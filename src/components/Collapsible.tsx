import { useState } from 'react';
import type { ReactNode } from 'react';

interface CollapsibleProps {
  title: string;
  summary?: string;
  id?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export default function Collapsible({ title, summary, id, children, defaultOpen = false }: CollapsibleProps) {
  const [open, setOpen] = useState(defaultOpen);
  const bodyId = id ? `${id}-body` : undefined;
  return (
    <section className="collapsible">
      <button
        type="button"
        className="collapsible-head"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="chevron" aria-hidden="true" />
        <span className="collapsible-title">{title}</span>
        {summary && <span className="collapsible-summary">{summary}</span>}
      </button>
      {open && (
        <div className="collapsible-body" id={bodyId}>
          {children}
        </div>
      )}
    </section>
  );
}
