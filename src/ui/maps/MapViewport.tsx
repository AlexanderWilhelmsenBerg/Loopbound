import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import "./mapViewport.css";

const zoomLevels = [1, 1.5, 2, 3, 4];
const maxZoom = zoomLevels[zoomLevels.length - 1];
const panThreshold = 7;

type Point = { x: number; y: number };
type Pan = { id: number; start: Point; scroll: Point };
type Pinch = { distance: number; zoom: number; anchor: Point };
type ZoomAnchor = { art: Point; screen: Point };

function centerMap(view: HTMLDivElement, art: HTMLDivElement, x: number, y: number) {
  view.scrollTo(art.offsetWidth * x - view.clientWidth / 2, art.offsetHeight * y - view.clientHeight / 2);
}

function viewPoint(view: HTMLDivElement, point: Point): Point {
  const bounds = view.getBoundingClientRect();
  return { x: point.x - bounds.left - view.clientLeft, y: point.y - bounds.top - view.clientTop };
}

function artPoint(view: HTMLDivElement, art: HTMLDivElement, screen: Point): Point {
  return {
    x: (view.scrollLeft + screen.x) / art.offsetWidth,
    y: (view.scrollTop + screen.y) / art.offsetHeight,
  };
}

function scrollToAnchor(view: HTMLDivElement, art: HTMLDivElement, anchor: ZoomAnchor) {
  view.scrollTo(art.offsetWidth * anchor.art.x - anchor.screen.x, art.offsetHeight * anchor.art.y - anchor.screen.y);
}

function pinchGeometry(points: Map<number, Point>) {
  const [a, b] = points.values();
  return {
    distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  };
}

interface MapViewportProps {
  label: string;
  width: number;
  height: number;
  center?: Point;
  pinchZoom?: boolean;
  children: ReactNode;
}

/** Routes opt into in-map touch gestures; other maps keep native touch panning. */
export function MapViewport({ label, width, height, center, pinchZoom = false, children }: MapViewportProps) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const requestedZoom = useRef(1);
  const [dragging, setDragging] = useState(false);
  const pan = useRef<Pan | null>(null);
  const pinch = useRef<Pinch | null>(null);
  const touches = useRef(new Map<number, Point>());
  const suppressClick = useRef(false);
  const zoomAnchor = useRef<ZoomAnchor | null>(null);
  const x = center?.x ?? 0.5;
  const y = center?.y ?? 0.5;

  useLayoutEffect(() => {
    const view = viewport.current;
    const art = canvas.current;
    if (!view || !art) return;
    const anchor = zoomAnchor.current;
    zoomAnchor.current = null;
    if (anchor) scrollToAnchor(view, art, anchor);
    else centerMap(view, art, x, y);
  }, [zoom, x, y]);

  function changeZoom(next: number, anchor: ZoomAnchor | null) {
    if (next === requestedZoom.current) {
      if (anchor && viewport.current && canvas.current) {
        if (next !== zoom) zoomAnchor.current = anchor;
        else scrollToAnchor(viewport.current, canvas.current, anchor);
      }
      return;
    }
    requestedZoom.current = next;
    zoomAnchor.current = anchor;
    setZoom(next);
  }

  function buttonZoom(next: number) {
    const view = viewport.current;
    const art = canvas.current;
    if (zoom > 1 && next > 1 && view && art) {
      const screen = { x: view.clientWidth / 2, y: view.clientHeight / 2 };
      changeZoom(next, { art: artPoint(view, art, screen), screen });
    } else {
      changeZoom(next, null);
    }
  }

  function startPan(id: number, point: Point, view: HTMLDivElement) {
    pan.current = { id, start: point, scroll: { x: view.scrollLeft, y: view.scrollTop } };
  }

  function startPinch(view: HTMLDivElement) {
    const art = canvas.current;
    if (!art) return;
    const { distance, center } = pinchGeometry(touches.current);
    pinch.current = { distance, zoom: requestedZoom.current, anchor: artPoint(view, art, viewPoint(view, center)) };
    pan.current = null;
    suppressClick.current = true;
    setDragging(true);
    for (const id of touches.current.keys()) view.setPointerCapture(id);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    const view = event.currentTarget;
    const point = { x: event.clientX, y: event.clientY };
    if (event.pointerType === "touch") {
      if (!pinchZoom) return;
      if (touches.current.size === 0) suppressClick.current = false;
      touches.current.set(event.pointerId, point);
      if (touches.current.size === 1) startPan(event.pointerId, point, view);
      if (touches.current.size === 2) startPinch(view);
      if (touches.current.size > 2) view.setPointerCapture(event.pointerId);
      return;
    }
    if (event.button !== 0 || touches.current.size > 0) return;
    suppressClick.current = false;
    if (zoom > 1) startPan(event.pointerId, point, view);
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const view = event.currentTarget;
    const point = { x: event.clientX, y: event.clientY };
    if (touches.current.has(event.pointerId)) {
      touches.current.set(event.pointerId, point);
      if (pinch.current && touches.current.size >= 2) {
        const { distance, center } = pinchGeometry(touches.current);
        const next = Math.min(maxZoom, Math.max(1, pinch.current.zoom * distance / pinch.current.distance));
        changeZoom(next, { art: pinch.current.anchor, screen: viewPoint(view, center) });
        return;
      }
    }

    const start = pan.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = point.x - start.start.x;
    const dy = point.y - start.start.y;
    if (Math.hypot(dx, dy) < panThreshold && !suppressClick.current) return;
    if (!view.hasPointerCapture(event.pointerId)) view.setPointerCapture(event.pointerId);
    suppressClick.current = true;
    setDragging(true);
    view.scrollTo(start.scroll.x - dx, start.scroll.y - dy);
  }

  function stopDrag(event: PointerEvent<HTMLDivElement>) {
    const view = event.currentTarget;
    if (touches.current.delete(event.pointerId)) {
      if (pinch.current) {
        pinch.current = null;
        if (touches.current.size >= 2) startPinch(view);
        else if (touches.current.size === 1) {
          const [[id, point]] = touches.current;
          startPan(id, point, view);
        }
      }
      if (touches.current.size > 0) return;
    }
    if (pan.current?.id === event.pointerId) pan.current = null;
    if (touches.current.size === 0) setDragging(false);
  }

  const zoomOut = [...zoomLevels].reverse().find((level) => level < zoom - 0.001) ?? 1;
  const zoomIn = zoomLevels.find((level) => level > zoom + 0.001) ?? maxZoom;

  return (
    <div className="map-browser" style={{ "--map-ratio": width / height } as CSSProperties}>
      <div className="map-zoom" role="group" aria-label={`${label} zoom`}>
        <button type="button" aria-label="Zoom out" aria-controls={id} disabled={zoom === 1} onClick={() => buttonZoom(zoomOut)}>-</button>
        <button type="button" aria-controls={id} onClick={() => buttonZoom(1)}>Fit map</button>
        <button type="button" aria-label="Zoom in" aria-controls={id} disabled={zoom === maxZoom} onClick={() => buttonZoom(zoomIn)}>+</button>
        {center && zoom > 1 && (
          <button type="button" aria-label="Center on selected place" aria-controls={id} onClick={() => {
            if (viewport.current && canvas.current) centerMap(viewport.current, canvas.current, x, y);
          }}>Center</button>
        )}
        <output aria-live={dragging ? "off" : "polite"}>{Math.round(zoom * 100)}%</output>
      </div>
      <p className="dim map-pan-help" id={`${id}-hint`}>{pinchZoom
        ? "Pinch or use + to zoom. Drag to pan. You can also use the destination list."
        : "Zoom in to read details. Drag to move around the map."}</p>
      <div
        id={id}
        className="map-viewport"
        data-zoomed={zoom > 1}
        data-pinch-zoom={pinchZoom}
        data-dragging={dragging}
        role="region"
        aria-label={label}
        aria-describedby={`${id}-hint`}
        tabIndex={0}
        ref={viewport}
        onPointerDown={startDrag}
        onPointerMove={drag}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onLostPointerCapture={(event) => { if (event.target === event.currentTarget) stopDrag(event); }}
        onPointerLeave={(event) => { if (event.pointerType !== "touch" && !suppressClick.current) stopDrag(event); }}
        onClickCapture={(event) => {
          if (!suppressClick.current || event.detail === 0) return;
          event.stopPropagation();
          event.preventDefault();
        }}
      >
        <div ref={canvas} className="map-canvas" style={{ width: `${zoom * 100}%` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
