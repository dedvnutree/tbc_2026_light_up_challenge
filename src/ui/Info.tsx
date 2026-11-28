/** A small "i" that shows an explanation on hover or keyboard focus, instead of a paragraph under every block. */
export function Info({ text, align = "center" }: { text: string; align?: "center" | "left" | "right" }) {
  return (
    <span className={`cc-info cc-info-${align}`} tabIndex={0} role="note" aria-label={text}>
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" fill="currentColor">
        <path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8" />
      </svg>
      <span className="cc-info-tip" aria-hidden="true">
        {text}
      </span>
    </span>
  );
}
