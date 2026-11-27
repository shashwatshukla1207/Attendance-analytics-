import { integer, pgTable, serial, text, timestamp, boolean } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const userSettings = pgTable('user_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  defaultTerm: text('default_term').notNull().default('fall-2026'),
  attendanceWarningThreshold: integer('attendance_warning_threshold').notNull().default(75),
  passingScoreThreshold: integer('passing_score_threshold').notNull().default(60),
  honorsScoreThreshold: integer('honors_score_threshold').notNull().default(90),
  tableDensity: text('table_density').notNull().default('comfortable'),
  reducedMotion: boolean('reduced_motion').notNull().default(false),
  attendanceAlertsEnabled: boolean('attendance_alerts_enabled').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const studentNotes = pgTable('student_notes', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  studentId: text('student_id').notNull(),
  note: text('note').notNull().default(''),
  checkinScheduled: boolean('checkin_scheduled').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  sessionId: text('session_id').notNull(),
  role: text('role').notNull(),
  model: text('model').notNull(),
  systemRole: text('system_role').notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const searchReports = pgTable('search_reports', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  query: text('query').notNull(),
  answer: text('answer').notNull(),
  sourcesJson: text('sources_json').notNull().default('[]'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  settings: one(userSettings, {
    fields: [users.id],
    references: [userSettings.userId],
  }),
  studentNotes: many(studentNotes),
  chatMessages: many(chatMessages),
  searchReports: many(searchReports),
}));

export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(users, {
    fields: [userSettings.userId],
    references: [users.id],
  }),
}));

export const studentNotesRelations = relations(studentNotes, ({ one }) => ({
  user: one(users, {
    fields: [studentNotes.userId],
    references: [users.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));

export const searchReportsRelations = relations(searchReports, ({ one }) => ({
  user: one(users, {
    fields: [searchReports.userId],
    references: [users.id],
  }),
}));
