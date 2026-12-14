import type { ActionMethod, Condition } from "../model/content";
import type { SchoolId } from "../model/types";
import { formatAbsoluteDayTime } from "../engine/deadlines";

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
  appointment?: FieldAppointment;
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
  referral?: ActionMethod["requirements"];
  intro: QuestBeat;
  observe: QuestBeat;
  gather: QuestBeat;
  trial: QuestBeat;
  reward: QuestBeat;
}

export interface FieldAppointment {
  hour: number;
  routine: string;
  after: string;
}

export function appointmentReminder({ hour }: FieldAppointment): string {
  return `Finish before ${formatAbsoluteDayTime(hour * 3600)}.`;
}
