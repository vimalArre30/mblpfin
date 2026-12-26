import { Children, isValidElement, type ReactNode } from "react";

type SectionProps = { title: string; children: ReactNode };

/** "2. What data is deleted" → its number (for the badge and anchor) and the words. */
function split(title: string) {
  const m = title.match(/^(\d+)\.\s*(.*)$/);
  return { n: m?.[1] ?? "", text: m?.[2] ?? title, id: `s${m?.[1] ?? title.length}` };
}

export function LegalSection({ title, children }: SectionProps) {
  const { n, text, id } = split(title);
  return (
    <section className="lp-card" id={id}>
      <h2>
        {n && <span className="lp-num" aria-hidden>{n}</span>}
        {text}
      </h2>
      {children}
    </section>
  );
}

/** Policy pages: a heading band, then a contents rail beside one card per section. */
export default function LegalPage({
  title, updated, intro, action, children,
}: {
  title: string;
  updated: string;
  intro: ReactNode;
  /** Optional button under the contents list. */
  action?: ReactNode;
  children: ReactNode;
}) {
  const toc = Children.toArray(children)
    .filter((c) => isValidElement<SectionProps>(c) && typeof c.props.title === "string")
    .map((c) => split((c as React.ReactElement<SectionProps>).props.title));

  return (
    <div className="legal">
      <header className="lp-head">
        <div className="wrap">
          <h1>{title}</h1>
          <p className="lp-date">Last updated: {updated}</p>
          <div className="lp-intro">{intro}</div>
        </div>
      </header>
      <div className="wrap lp-grid">
        <aside className="lp-side">
          <nav aria-label="On this page">
            <p className="lp-label">On this page</p>
            <ol>
              {toc.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>
                    <span>{s.n}</span>
                    {s.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          {action}
        </aside>
        <div className="lp-body">{children}</div>
      </div>
    </div>
  );
}
