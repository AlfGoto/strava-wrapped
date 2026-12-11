export function maxBy<T>(
  items: Iterable<T>,
  isBetter: (candidate: T, current: T) => boolean,
): T | undefined {
  let winner: T | undefined;
  for (const item of items) {
    if (winner === undefined || isBetter(item, winner)) {
      winner = item;
    }
  }
  return winner;
}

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
  const defined: { activityId: string; value: number }[] = [];
  for (const item of items) {
    if (item.value !== undefined) {
      defined.push({ activityId: item.activityId, value: item.value });
    }
  }
  return maxBy(
    defined,
    (candidate, current) =>
      candidate.value > current.value ||
      (candidate.value === current.value && candidate.activityId < current.activityId),
  );
}
