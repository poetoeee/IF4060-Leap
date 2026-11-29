import { useLayoutEffect, useRef, useState } from 'react';

const FADE = '[mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)]';

/**
 * Keyboard key chip (Figma KeyCap 2:202). Multiple caps are joined with "+".
 * `clip` lets the row shrink with its container and fades out the caps that don't fit.
 */
export function KeyCaps({ caps, dim = false, clip = false }: { caps: string[]; dim?: boolean; clip?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [cut, setCut] = useState(false);
  const key = caps.join('\n');

  useLayoutEffect(() => {
    const el = ref.current;
    if (!clip || !el) return;
    const measure = () => setCut(el.scrollWidth > el.clientWidth + 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [clip, key]);

  return (
    <span
      ref={ref}
      title={clip ? caps.join(' + ') : undefined}
      className={`flex items-center gap-1 ${clip ? `min-w-0 overflow-hidden ${cut ? FADE : ''}` : 'shrink-0'} ${dim ? 'opacity-50' : ''}`}
    >
      {caps.map((c, i) => (
        <span key={i} className="flex shrink-0 items-center gap-1">
          {i > 0 && <span className="font-mono text-key text-fg-muted">+</span>}
          <kbd className="whitespace-nowrap rounded-nav border border-b-2 border-border-strong bg-surface-3 px-2 py-[3px] font-mono text-key text-fg-primary">
            {c}
          </kbd>
        </span>
      ))}
    </span>
  );
}
