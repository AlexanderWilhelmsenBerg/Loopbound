import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { directionFromKeys, knownHollowPaths, stepInHollow, walkKeys, type MapPoint, type WalkDirection } from "./hollowMovement";
import "./hollowWalking.css";

const speed = 142;
const directions = [
  ["northwest", "↖"], ["north", "↑"], ["northeast", "↗"],
  ["west", "←"], null, ["east", "→"],
  ["southwest", "↙"], ["south", "↓"], ["southeast", "↘"],
] as const;

export function useHollowWalking(initial: MapPoint, discoveryKey: string, enabled: boolean) {
  const paths = useMemo(() => knownHollowPaths(new Set(discoveryKey.split(","))), [discoveryKey]);
  const [held, setHeld] = useState<ReadonlySet<string>>(() => new Set());
  const [pad, setPad] = useState<{ pointerId: number; direction: WalkDirection }>();
  const [followTap, setFollowTap] = useState(false);
  const [pose, setPose] = useState<{ position: MapPoint; facing: WalkDirection; advanced: boolean }>(
    { position: initial, facing: "south", advanced: false },
  );
  const direction = enabled ? pad?.direction ?? directionFromKeys(held) : undefined;

  function stop() {
    setHeld(previous => previous.size ? new Set() : previous);
    setPad(undefined);
  }

  useEffect(() => {
    if (!enabled) stop();
    window.addEventListener("blur", stop);
    return () => window.removeEventListener("blur", stop);
  }, [enabled]);

  useEffect(() => {
    if (followTap) setFollowTap(false);
  }, [followTap]);

  useEffect(() => {
    if (!direction) return;
    const facing = direction;
    let id: number;
    let previousTime = performance.now();
    function tick(now: number) {
      const distance = speed * Math.min(0.035, Math.max(0, (now - previousTime) / 1000));
      previousTime = now;
      setPose(previous => {
        const position = stepInHollow(previous.position, facing, distance, paths);
        const advanced = position.x !== previous.position.x || position.y !== previous.position.y;
        if (!advanced && previous.facing === facing && !previous.advanced) return previous;
        return { position, facing, advanced };
      });
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [direction, paths]);

  function nudge(next: WalkDirection) {
    setPose(previous => ({
      position: stepInHollow(previous.position, next, 7, paths),
      facing: next,
      advanced: false,
    }));
    setFollowTap(true);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!enabled || event.currentTarget !== event.target || !walkKeys.has(event.code) ||
      event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (held.has(event.code)) return;
    const next = new Set(held).add(event.code);
    setHeld(next);
    const facing = directionFromKeys(next);
    if (facing && held.size === 0) nudge(facing);
  }

  function onKeyUp(event: KeyboardEvent<HTMLDivElement>) {
    if (!walkKeys.has(event.code)) return;
    setHeld(previous => {
      if (!previous.has(event.code)) return previous;
      const next = new Set(previous);
      next.delete(event.code);
      return next;
    });
  }

  const controls = (
    <div className="hollow-direction-pad" role="group" aria-label="Walk in the Hollow">
      {directions.map((entry, i) => {
        if (!entry) return <span key={i} aria-hidden="true" />;
        const [next, glyph] = entry;
        const release = (pointerId: number) => setPad(previous =>
          previous?.pointerId === pointerId ? undefined : previous);
        return (
          <button key={next} type="button" aria-label={`Move ${next}`} disabled={!enabled}
            data-held={enabled && pad?.direction === next}
            onPointerDown={event => {
              if (!event.isPrimary || event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              nudge(next);
              setPad({ pointerId: event.pointerId, direction: next });
            }}
            onPointerUp={event => release(event.pointerId)}
            onPointerCancel={event => release(event.pointerId)}
            onLostPointerCapture={event => release(event.pointerId)}
            onClick={event => {
              if (event.detail === 0) nudge(next);
            }}>
            <span aria-hidden="true">{glyph}</span>
          </button>
        );
      })}
    </div>
  );

  return {
    facing: pose.facing,
    position: pose.position,
    following: direction !== undefined || enabled && followTap,
    moving: direction !== undefined && pose.advanced,
    keys: { onKeyDown, onKeyUp, onBlur: stop },
    controls,
  };
}
