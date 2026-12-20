import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

interface ClassicScrollAreaProps {
  className?: string;
  viewportClassName?: string;
  maxHeight?: number | string;
  children: ReactNode;
}

/**
 * Renders a classic Mac System-7 / Obsidian scrollbar (grey track, green ridged thumb,
 * up/down arrow buttons) in the DOM so it displays identically on iPadOS / iOS Safari
 * (which ignores ::-webkit-scrollbar) as well as desktop browsers.
 */
export function ClassicScrollArea({
  className = '',
  viewportClassName = '',
  maxHeight = 220,
  children,
}: ClassicScrollAreaProps) {
  const viewRef = useRef<HTMLDivElement | null>(null);
  const [metrics, setMetrics] = useState({
    hasOverflow: false,
    thumbPct: 100,
    topPct: 0,
  });

  const sync = useCallback(() => {
    const el = viewRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    if (scrollHeight <= clientHeight + 2) {
      setMetrics((m) =>
        m.hasOverflow ? { hasOverflow: false, thumbPct: 100, topPct: 0 } : m,
      );
      return;
    }
    const thumbPct = Math.max(18, Math.round((clientHeight / scrollHeight) * 100));
    const maxScroll = scrollHeight - clientHeight;
    const topPct =
      maxScroll > 0 ? Math.round((scrollTop / maxScroll) * (100 - thumbPct)) : 0;
    setMetrics({ hasOverflow: true, thumbPct, topPct });
  }, []);

  useEffect(() => {
    sync();
    const el = viewRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [sync, children]);

  const stepScroll = (delta: number) => {
    viewRef.current?.scrollBy({ top: delta, behavior: 'smooth' });
  };

  return (
    <div className={`v-classic-scroll-wrap ${className}`.trim()}>
      <div
        ref={viewRef}
        className={`v-classic-scroll-viewport ${viewportClassName}`.trim()}
        style={maxHeight !== undefined ? { maxHeight } : undefined}
        onScroll={sync}
      >
        {children}
      </div>
      {metrics.hasOverflow ? (
        <div className="v-classic-scrollbar" aria-hidden="true">
          <button
            type="button"
            className="v-classic-scroll-btn up"
            tabIndex={-1}
            onClick={() => stepScroll(-64)}
          />
          <div className="v-classic-scroll-track select-scrollbar">
            <div
              className="v-classic-scroll-thumb select-thumb"
              style={{
                height: `${metrics.thumbPct}%`,
                top: `${metrics.topPct}%`,
              }}
            />
          </div>
          <button
            type="button"
            className="v-classic-scroll-btn down"
            tabIndex={-1}
            onClick={() => stepScroll(64)}
          />
        </div>
      ) : null}
    </div>
  );
}
