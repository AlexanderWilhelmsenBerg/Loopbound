import type { Condition } from "../model/content";
import type { SchoolId } from "../model/types";

export interface QuestBeat {
  regionId: string;
  title: string;
  description: string;
  label: string;
  memory: string;
  seconds?: number;
}

export interface ScrollQuestSpec {
  school: Exclude<SchoolId, "glyphs">;
  site?: {
    id: string;
    displayName: string;
    description: string;
    parent: string;
    x: number;
    y: number;
  };
  prerequisites?: Condition[];
  /** Earned introduction required for field guidance and live workings. */
  referral?: Condition[];
  intro: QuestBeat;
  observe: QuestBeat;
  gather: QuestBeat;
  trial: QuestBeat;
  reward: QuestBeat;
}
