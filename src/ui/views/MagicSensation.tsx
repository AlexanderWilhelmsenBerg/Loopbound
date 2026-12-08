import { magicInstabilityCue } from "../../engine/magicInstability";
import { game } from "../gameInstance";

const SENSATION = {
  tingling: "The tips of your fingers prickle for a while.",
  lingering: "There’s a taste like old pennies. It stays when you swallow.",
  steady: "Quiet. Nothing keeps pulling after you let go.",
  strained: "A pull behind your teeth stays after you let go. Adding to it would be a gamble.",
  critical: "The pull won't let go. Another working could turn it back through you.",
} as const;

/** A remembered bodily sensation, never a resource counter or exact margin. */
export function MagicSensation({ practising = false }: { practising?: boolean } = {}) {
  const g = game();
  if (g.state.loop.ended || g.forcedAction()) return null;
  const sense = magicInstabilityCue(g.state);
  if (!sense) return null;
  const localWorking = g.visibleActions().some(action => action.methods.some(method =>
    g.methodDiscovered(method) && method.grants?.some(grant => grant.type === "magicInstability")));
  if (!localWorking && !practising && sense === "steady") return null;
  const understood = sense !== "tingling" && sense !== "lingering";
  return (
    <p className="hint magic-sensation" aria-live="polite">
      {understood && <><strong>Magic Sense:</strong>{" "}</>}
      {SENSATION[sense]}
    </p>
  );
}
