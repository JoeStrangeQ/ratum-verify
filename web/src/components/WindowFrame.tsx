import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { playSound } from '../lib/sound';
import { ClassicScrollArea } from './ClassicScrollArea';

export interface DesktopWindowProps {
  id?: string;
  x: number;
  y: number;
  width: number;
  zIndex: number;
  isFront: boolean;
  isTourHighlight?: boolean;
  onMove: (x: number, y: number) => void;
  onResetPosition: () => void;
  onFocus: () => void;
  onClose: () => void;
}

interface WindowFrameProps {
  title: string;
  note?: ReactNode;
  children: ReactNode;
  defaultMinimized?: boolean;
  desktop?: DesktopWindowProps;
}

export function WindowFrame({
  title,
  note,
  children,
  defaultMinimized = false,
  desktop,
}: WindowFrameProps) {
  const [minimized, setMinimized] = useState(defaultMinimized);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const handleTitlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!desktop) return;
    if (typeof window !== 'undefined' && window.innerWidth <= 760) return;
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select')) return;

    desktop.onFocus();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: desktop.x,
      origY: desktop.y,
    };
    setDragging(true);
  };

  const handleTitlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!desktop || !dragRef.current) return;
    if (dragRef.current.pointerId !== e.pointerId) return;

    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

    const minX = 120 - desktop.width;
    const maxX = Math.max(minX, vw - 120);
    const minY = 24;
    const maxY = Math.max(minY, vh - 64);

    const nextX = Math.round(
      Math.min(maxX, Math.max(minX, dragRef.current.origX + dx)),
    );
    const nextY = Math.round(
      Math.min(maxY, Math.max(minY, dragRef.current.origY + dy)),
    );

    desktop.onMove(nextX, nextY);
  };

  const handleTitlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  };

  const classes = [
    'window',
    desktop ? 'desktop-window' : '',
    desktop?.isFront ? 'is-front' : '',
    desktop?.isTourHighlight ? 'is-tour-highlight' : '',
    dragging ? 'is-dragging' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section
      className={classes}
      data-window-id={desktop?.id}
      data-minimized={minimized ? '' : undefined}
      style={
        desktop
          ? {
              left: desktop.x,
              top: desktop.y,
              width: desktop.width,
              maxHeight: `calc(100dvh - ${Math.max(28, desktop.y) + 46}px)`,
              zIndex: desktop.zIndex,
            }
          : undefined
      }
      onPointerDown={() => {
        if (desktop && !desktop.isFront) {
          desktop.onFocus();
        }
      }}
    >
      <div className="title-bar">
        <div
          className="title-bar-row"
          onPointerDown={handleTitlePointerDown}
          onPointerMove={handleTitlePointerMove}
          onPointerUp={handleTitlePointerUp}
          onPointerCancel={handleTitlePointerUp}
        >
          {desktop ? (
            <button
              type="button"
              className="title-box close-box"
              aria-label={`Close ${title}`}
              title={`Close ${title}`}
              onClick={(e) => {
                e.stopPropagation();
                playSound('close');
                desktop.onClose();
              }}
            />
          ) : (
            <span className="title-box close-box" aria-hidden="true" />
          )}
          <div className="title-bar-text">
            <h2>{title}</h2>
          </div>
          <div className="title-bar-controls">
            <button
              type="button"
              className="title-box collapse-box"
              aria-label={minimized ? 'Expand window' : 'Collapse window'}
              title={minimized ? 'Expand window' : 'Collapse window'}
              onClick={(e) => {
                e.stopPropagation();
                setMinimized((prev) => {
                  const next = !prev;
                  playSound(next ? 'minimize' : 'maximize');
                  return next;
                });
              }}
            />
          </div>
        </div>
        {note ? <div className="title-bar-note">{note}</div> : null}
      </div>
      <ClassicScrollArea
        className="window-body-scroll"
        viewportClassName="window-body"
        maxHeight="100%"
      >
        {children}
      </ClassicScrollArea>
    </section>
  );
}
