import type { NormalizedActivity, SportType } from "@/lib/schemas/activity";

export function makeActivity(
  id: string,
  startDate: string,
  sportType: SportType,
  fields: Omit<Partial<NormalizedActivity>, "id" | "startDate" | "sportType"> = {},
): NormalizedActivity {
  return { id, startDate, sportType, ...fields };
}
