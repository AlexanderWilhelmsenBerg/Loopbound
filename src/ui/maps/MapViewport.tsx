import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type HTMLAttributes, type PointerEvent, type ReactNode } from "react";
import "./mapViewport.css";

const zoomLevels = [1, 1.5, 2, 3, 4];
export type MapKeyControls = Pick<HTMLAttributes<HTMLDivElement>, "onKeyDown" | "onKeyUp" | "onBlur">;

function centerMap(view: HTMLDivElement, art: HTMLDivElement, x: number, y: number) {
  view.scrollTo(art.offsetWidth * x - view.clientWidth / 2, art.offsetHeight * y - view.clientHeight / 2);
}

interface MapViewportProps {
  label: string;
  width: number;
  height: number;
  center?: { x: number; y: number };
  follow?: { x: number; y: number };
  keys?: MapKeyControls;
  children: ReactNode;
}

/** A map is a scrollable surface. Mobile browsers handle touch panning
 * natively. Mouse panning takes over only after the pointer actually moves. */
export function MapViewport({ label, width, height, center, follow, keys, children }: MapViewportProps) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [level, setLevel] = useState(0);
  const [dragging, setDragging] = useState(false);
  const mouse = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);
  const moved = useRef(false);
  const zoomAnchor = useRef<{ x: number; y: number } | null>(null);
  const x = center?.x ?? 0.5;
  const y = center?.y ?? 0.5;

  useLayoutEffect(() => {
    const view = viewport.current;
    const art = canvas.current;
    if (!view || !art) return;
    const anchor = zoomAnchor.current ?? { x, y };
    zoomAnchor.current = null;
    centerMap(view, art, anchor.x, anchor.y);
  }, [level, x, y]);

  useLayoutEffect(() => {
    if (!follow || !viewport.current || !canvas.current) return;
    if (level === 0) {
      zoomAnchor.current = follow;
      setLevel(2);
      return;
    }
    centerMap(viewport.current, canvas.current, follow.x, follow.y);
  }, [follow, level]);

  function changeZoom(next: number) {
    const view = viewport.current;
    const art = canvas.current;
    if (level > 0 && next > 0 && view && art) {
      zoomAnchor.current = {
        x: (view.scrollLeft + view.clientWidth / 2) / art.offsetWidth,
        y: (view.scrollTop + view.clientHeight / 2) / art.offsetHeight,
      };
    }
    setLevel(next);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    moved.current = false;
    if (level === 0 || event.pointerType !== "mouse" || event.button !== 0) return;
    mouse.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: event.currentTarget.scrollLeft, top: event.currentTarget.scrollTop };
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const start = mouse.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!moved.current) {
      if (Math.hypot(dx, dy) < 6) return;
      moved.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    event.currentTarget.scrollTo(start.left - dx, start.top - dy);
  }

  function stopDrag(event: PointerEvent<HTMLDivElement>) {
    if (mouse.current?.id !== event.pointerId) return;
    mouse.current = null;
    setDragging(false);
  }

  return (
    <div className="map-browser" style={{ "--map-ratio": width / height } as CSSProperties}>
      <div className="map-zoom" role="group" aria-label={`${label} zoom`}>
        <button type="button" aria-label="Zoom out" aria-controls={id} disabled={level === 0} onClick={() => changeZoom(level - 1)}>−</button>
        <button type="button" aria-controls={id} onClick={() => changeZoom(0)}>Fit map</button>
        <button type="button" aria-label="Zoom in" aria-controls={id} disabled={level === zoomLevels.length - 1} onClick={() => changeZoom(level + 1)}>+</button>
        {center && level > 0 && (
          <button type="button" aria-label="Center on selected place" aria-controls={id} onClick={() => {
            if (viewport.current && canvas.current) centerMap(viewport.current, canvas.current, x, y);
          }}>Center</button>
        )}
        <output aria-live="polite">{zoomLevels[level] * 100}%</output>
      </div>
      <p className="dim map-pan-help" id={`${id}-hint`}>
        {keys ? "Move with arrows, WASD, or the direction pad. Press E to inspect."
          : "Zoom in to read details. Drag to move around the map."}
      </p>
      <div
        id={id}
        className="map-viewport"
        data-zoomed={level > 0}
        data-dragging={dragging}
        role="region"
        aria-label={label}
        aria-describedby={`${id}-hint`}
        tabIndex={0}
        ref={viewport}
        {...keys}
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onLostPointerCapture={stopDrag}
        onPointerLeave={(event) => { if (!moved.current) stopDrag(event); }}
        onClickCapture={(event) => {
          if (!moved.current || event.detail === 0) return;
          moved.current = false;
          event.stopPropagation();
          event.preventDefault();
        }}
      >
        <div ref={canvas} className="map-canvas" style={{ width: `${zoomLevels[level] * 100}%` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
