export const accountRoles = ["learner", "tutor"] as const;
export type AccountRole = (typeof accountRoles)[number];
