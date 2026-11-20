const REPEAT_PER_STRIP = 14;

const segmentClass =
  "shrink-0 whitespace-nowrap px-[max(1.25rem,4vw)] text-[clamp(0.75rem,2.8vw,1.125rem)] font-semibold uppercase tracking-[0.18em] text-purple-100/95 sm:tracking-[0.22em] md:tracking-[0.28em]";

function NameStrip({ text, ariaHidden }: { text: string; ariaHidden?: boolean }) {
  return (
    <div className="gallery-org-marquee-group flex shrink-0" aria-hidden={ariaHidden || undefined}>
      {Array.from({ length: REPEAT_PER_STRIP }, (_, i) => (
        <span key={i} className={segmentClass}>
          {text}
        </span>
      ))}
    </div>
  );
}

/** Top-of-page org branding for guest gallery / share views. */
export function OrganizationMarquee({ name }: { name: string }) {
  const text = name.trim();
  if (!text) return null;

  return (
    <header
      className="sticky top-0 z-40 w-full border-b border-purple-500/20 bg-[#07030D]/92 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md"
      aria-label={`Organization: ${text}`}
    >
      <div className="gallery-org-marquee relative overflow-hidden py-2.5 md:py-3">
        <div className="gallery-org-marquee-track flex w-max">
          <NameStrip text={text} />
          <NameStrip text={text} ariaHidden />
        </div>
      </div>
    </header>
  );
}