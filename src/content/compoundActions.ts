/** A two-stage compound action whose first stage puts a physical setup flag
 * in place. Each stage is still executed by its ordinary action Method. */
export interface CompoundActionDef {
  id: string;
  label: string;
  description: string;
  preparation: { actionId: string; methodId: string; loopFlag: string; timeFactor: number };
  finish: { actionId: string; methodId: string; resultLoopFlag: string; maximumSec: number; requiredFinishes: number };
}

const sword = {
  actionId: "act_get_known_sword",
  methodId: "m_get_known_sword",
  loopFlag: "has_sword",
  timeFactor: 0.9,
};

export const compoundActions: readonly CompoundActionDef[] = [
  {
    id: "hollow_sword_and_sentry",
    label: "Fight sentry",
    description: "Take the blade from the roots, then meet the west sentry at the turn you know. The fight can still injure or kill you.",
    preparation: sword,
    finish: {
      actionId: "act_fight_bandit_sentry",
      methodId: "method_sword",
      resultLoopFlag: "sentry_down",
      maximumSec: 3600,
      requiredFinishes: 3,
    },
  },
  {
    id: "hollow_sword_and_slip",
    label: "Slip past sentry",
    description: "Lift the blade from the roots, then cross the trail while his back is turned.",
    preparation: sword,
    finish: {
      actionId: "act_fight_bandit_sentry",
      methodId: "method_slip_past",
      resultLoopFlag: "sentry_slipped",
      maximumSec: 660,
      requiredFinishes: 3,
    },
  },
];
