export const USER_IDS = ["michael", "sara"] as const;
export type UserId = (typeof USER_IDS)[number];

export function isUserId(v: string): v is UserId {
  return (USER_IDS as readonly string[]).includes(v);
}

export function otherUser(id: UserId): UserId {
  return id === "michael" ? "sara" : "michael";
}

export const DISPLAY_NAME: Record<UserId, string> = {
  michael: "Michael",
  sara: "Sara",
};

export const STEP_GOAL = 10_000;
export const OW_GOAL = 1;
export const CHUD_FINE_CENTS = 100;

/** Nothing counts (no chud days, no fines) before this day. */
export const TALLY_START = "2026-12-21";
