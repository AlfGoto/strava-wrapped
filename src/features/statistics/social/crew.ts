import type { NormalizedActivity } from "@/lib/schemas/activity";
import type { CommunityTotals, CrewMate, SocialSummary } from "@/lib/types/wrapped";
import { sumDefined } from "../sum-defined";

function compareCrew(a: CrewMate, b: CrewMate): number {
  if (a.activityCount !== b.activityCount) {
    return b.activityCount - a.activityCount;
  }
  const distanceA = a.distanceMeters ?? -1;
  const distanceB = b.distanceMeters ?? -1;
  if (distanceA !== distanceB) {
    return distanceB - distanceA;
  }
  if (a.athleteId < b.athleteId) {
    return -1;
  }
  if (a.athleteId > b.athleteId) {
    return 1;
  }
  return 0;
}

export function computeSocial(
  activities: readonly NormalizedActivity[],
  community?: CommunityTotals,
): SocialSummary | undefined {
  const kudosGiven = community?.kudosGiven ?? 0;
  const likesGiven = community?.likesGiven ?? 0;
  const commentsWritten = community?.commentsWritten ?? 0;

  const groups = new Map<string, { name: string; activities: NormalizedActivity[] }>();
  for (const activity of activities) {
    const mentions = activity.mentions;
    if (mentions === undefined) {
      continue;
    }
    const seen = new Set<string>();
    for (const mention of mentions) {
      if (seen.has(mention.athleteId)) {
        continue;
      }
      seen.add(mention.athleteId);
      const existing = groups.get(mention.athleteId);
      if (existing === undefined) {
        groups.set(mention.athleteId, { name: mention.name, activities: [activity] });
      } else {
        existing.activities.push(activity);
      }
    }
  }

  const crew: CrewMate[] = [];
  for (const [athleteId, group] of groups) {
    crew.push({
      athleteId,
      name: group.name,
      activityCount: group.activities.length,
      distanceMeters: sumDefined(group.activities.map((activity) => activity.distanceMeters)),
    });
  }
  crew.sort(compareCrew);

  if (crew.length === 0 && kudosGiven === 0 && likesGiven === 0 && commentsWritten === 0) {
    return undefined;
  }
  return {
    crew: crew.slice(0, 5),
    kudosGiven,
    likesGiven,
    commentsWritten,
  };
}
