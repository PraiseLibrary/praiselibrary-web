import type { LyricStep } from "../data/types";

// Lyrics, only for songs whose words are cleared for display (the build never downloads any others).
// Steps are in sung order; a section that repeats (a chorus) is printed in full the first time and
// named again afterwards, as hymn books do. Voice parts (men/women) are labelled.
export function Lyrics({ steps, copyright }: { steps: LyricStep[]; copyright: string | null }) {
  const seen = new Set<string>();
  return (
    <section className="card lyrics">
      <h2 className="label">Words</h2>
      {steps.map((st) => {
        const key = `${st.label}|${st.lines.map((l) => l.text).join("/")}`;
        const repeat = seen.has(key);
        seen.add(key);
        const name = st.name || st.label;
        return (
          <div key={st.step_no} className={`stanza k-${st.kind || "verse"}`}>
            {name && <p className="stanza-name">{name}{st.voice ? ` (${st.voice})` : ""}{repeat ? " (repeat)" : ""}</p>}
            {!repeat && (
              <p>
                {st.lines.map((l, i) => (
                  <span key={`${l.line_no}-${l.part_no ?? 0}`}>
                    {l.voice && l.voice !== st.voice ? <em className="voice">{l.voice}: </em> : null}
                    {l.text}
                    {i < st.lines.length - 1 && <br />}
                  </span>
                ))}
              </p>
            )}
          </div>
        );
      })}
      {copyright && <p className="muted tiny">{copyright}</p>}
    </section>
  );
}
