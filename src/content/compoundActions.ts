/** A two-stage compound action whose first stage puts a physical setup flag
 * in place. Each stage is still executed by its ordinary action Method. */
export interface CompoundActionDef {
  id: string;
  label: string;
  description: string;
  preparation: { actionId: string; methodId: string; loopFlag: string; timeFactor: number };
  finish: { actionId: string; methodId: string; resultLoopFlag: string; maximumSec: number; requiredFinishes: number };
}

export const compoundActions: readonly CompoundActionDef[] = [
  {
    id: "hollow_sword_and_sentry",
    label: "Retrieve the sword and face the sentry",
    description: "Take the blade from the roots, then meet the west sentry at the turn you know. The fight can still injure or kill you.",
    preparation: {
      actionId: "act_get_known_sword",
      methodId: "m_get_known_sword",
      loopFlag: "has_sword",
      timeFactor: 0.9,
    },
    finish: {
      actionId: "act_fight_bandit_sentry",
      methodId: "method_sword",
      resultLoopFlag: "sentry_down",
      maximumSec: 3600,
      requiredFinishes: 3,
    },
  },
];
