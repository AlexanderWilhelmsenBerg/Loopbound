import type { ActionMethod, Condition } from "../model/content";
import type { SchoolId } from "../model/types";
import { formatWorldTime } from "../engine/worldTime";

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
  routine: string;
  close?: { hour: number; scene: string };
  open?: { hour: number; scene: string; before?: string };
}

const bell = (hour: number) => formatWorldTime(hour * 3600);

export function reopensToday({ open, close }: FieldAppointment): boolean {
  return !!open && !!close && open.hour > close.hour;
}

export function appointmentReminder(appointment: FieldAppointment): string {
  const { open, close } = appointment;
  if (open && close) {
    return reopensToday(appointment)
      ? `Finish before ${bell(close.hour)} or return from ${bell(open.hour)}.`
      : `Work from ${bell(open.hour)} and finish before ${bell(close.hour)}.`;
  }
  if (open) return `Return from ${bell(open.hour)}.`;
  return close ? `Finish before ${bell(close.hour)}.` : "";
}

export function appointmentRestrictions(prefix: string, appointment: FieldAppointment) {
  const { open, close } = appointment;
  const reopens = reopensToday(appointment);
  const restrictions: Array<{
    condition: Extract<Condition, { type: "loopFlag" }>;
    status: "waiting" | "nextLoop";
    scene: string;
    plan: string;
  }> = [];
  if (open && !reopens) restrictions.push({
    condition: { type: "loopFlag", flag: `${prefix}_opened_this_loop`, equals: false },
    status: "waiting",
    scene: open.before ?? appointment.routine,
    plan: `Return from ${bell(open.hour)} this loop.`,
  });
  if (close) restrictions.push({
    condition: { type: "loopFlag", flag: `${prefix}_${open && !reopens ? "finished" : "closed"}_this_loop`, equals: true },
    status: reopens ? "waiting" : "nextLoop",
    scene: close.scene,
    plan: open
      ? `Return from ${bell(open.hour)} ${reopens ? "this loop" : "next loop"}.`
      : appointmentReminder(appointment),
  });
  return restrictions;
}

/** Public scenery follows the clock even after the player has earned both scrolls. */
export function appointmentStage({ open, close }: FieldAppointment, elapsedSec: number) {
  const hour = elapsedSec / 3600;
  if (close && hour >= close.hour && (!open || open.hour < close.hour || hour < open.hour)) return "closed";
  if (open && hour >= open.hour) return "open";
  return "before";
}

export function appointmentScene(appointment: FieldAppointment, elapsedSec: number): string | undefined {
  switch (appointmentStage(appointment, elapsedSec)) {
    case "closed": return appointment.close?.scene;
    case "open": return appointment.open?.scene;
    case "before": return appointment.open?.before;
  }
}
