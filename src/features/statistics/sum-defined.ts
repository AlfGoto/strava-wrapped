export function sumDefined(
  values: Iterable<number | undefined>,
): number | undefined {
  let total = 0;
  let seen = false;
  for (const value of values) {
    if (value !== undefined) {
      total += value;
      seen = true;
    }
  }
  return seen ? total : undefined;
}

export function maxDefinedRecord(
  items: { activityId: string; value: number | undefined }[],
): { activityId: string; value: number } | undefined {
  let winner: { activityId: string; value: number } | undefined;
  for (const item of items) {
    if (item.value === undefined) {
      continue;
    }
    if (
      winner === undefined ||
      item.value > winner.value ||
      (item.value === winner.value && item.activityId < winner.activityId)
    ) {
      winner = { activityId: item.activityId, value: item.value };
    }
  }
  return winner;
}
