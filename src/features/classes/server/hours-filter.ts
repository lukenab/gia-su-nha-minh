/** Matches the hours the page showed; older records have no such field. */
export const hoursFilter = (expected: readonly string[]) =>
  expected.length
    ? { freeHours: expected }
    : { freeHours: { $in: [null, []] } };
