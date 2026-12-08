import {
  boolean,
  date,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: text("id").primaryKey(), // 'michael' | 'sara'
  displayName: text("display_name").notNull(),
  githubUsername: text("github_username"),
  leetcodeUsername: text("leetcode_username"),
  setupCompletedAt: timestamp("setup_completed_at", { withTimezone: true }),
});

export const dailyLogs = pgTable(
  "daily_logs",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    date: date("date", { mode: "string" }).notNull(), // YYYY-MM-DD in APP_TZ
    steps: integer("steps"),
    owRankedGames: integer("ow_ranked_games"),
    githubCommits: integer("github_commits"),
    leetcodeLastAcAt: timestamp("leetcode_last_ac_at", { withTimezone: true }),
    leetcodeOk: boolean("leetcode_ok"),
    passed: boolean("passed"),
    finalized: boolean("finalized").notNull().default(false),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] })],
);

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  fromUser: text("from_user")
    .notNull()
    .references(() => users.id),
  toUser: text("to_user")
    .notNull()
    .references(() => users.id),
  amountCents: integer("amount_cents").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type DailyLog = typeof dailyLogs.$inferSelect;
export type Payment = typeof payments.$inferSelect;
