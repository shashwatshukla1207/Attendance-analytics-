import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { chatMessages, searchReports, studentNotes, users, userSettings } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getUserSettings(userId: number) {
  try {
    const rows = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database getUserSettings failed:', error);
    throw new Error('Unable to load saved preferences.', { cause: error });
  }
}

export async function upsertUserSettings(
  userId: number,
  input: {
    defaultTerm: string;
    attendanceWarningThreshold: number;
    passingScoreThreshold: number;
    honorsScoreThreshold: number;
    tableDensity: string;
    reducedMotion: boolean;
    attendanceAlertsEnabled: boolean;
  }
) {
  try {
    const rows = await db
      .insert(userSettings)
      .values({
        userId,
        ...input,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: {
          ...input,
          updatedAt: new Date(),
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database upsertUserSettings failed:', error);
    throw new Error('Unable to save preferences.', { cause: error });
  }
}

export async function getStudentNotesForUser(userId: number) {
  try {
    return await db
      .select()
      .from(studentNotes)
      .where(eq(studentNotes.userId, userId));
  } catch (error) {
    console.error('Database getStudentNotesForUser failed:', error);
    throw new Error('Unable to load advisor notes.', { cause: error });
  }
}

export async function saveStudentNote(
  userId: number,
  studentId: string,
  note: string,
  checkinScheduled: boolean
) {
  try {
    const existing = await db
      .select()
      .from(studentNotes)
      .where(
        and(
          eq(studentNotes.userId, userId),
          eq(studentNotes.studentId, studentId)
        )
      )
      .limit(1);

    if (existing[0]) {
      const updated = await db
        .update(studentNotes)
        .set({ note, checkinScheduled, updatedAt: new Date() })
        .where(eq(studentNotes.id, existing[0].id))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(studentNotes)
      .values({ userId, studentId, note, checkinScheduled })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database saveStudentNote failed:', error);
    throw new Error('Unable to save student advisor note.', { cause: error });
  }
}

export async function getChatHistory(userId: number, sessionId: string) {
  try {
    return await db
      .select()
      .from(chatMessages)
      .where(
        and(
          eq(chatMessages.userId, userId),
          eq(chatMessages.sessionId, sessionId)
        )
      )
      .orderBy(chatMessages.id);
  } catch (error) {
    console.error('Database getChatHistory failed:', error);
    throw new Error('Unable to load conversation history.', { cause: error });
  }
}

export async function appendChatMessage(input: {
  userId: number;
  sessionId: string;
  role: 'user' | 'model';
  model: string;
  systemRole: string;
  content: string;
}) {
  try {
    const inserted = await db.insert(chatMessages).values(input).returning();
    return inserted[0];
  } catch (error) {
    console.error('Database appendChatMessage failed:', error);
    throw new Error('Unable to persist chat message.', { cause: error });
  }
}

export async function clearChatSession(userId: number, sessionId: string) {
  try {
    await db
      .delete(chatMessages)
      .where(
        and(
          eq(chatMessages.userId, userId),
          eq(chatMessages.sessionId, sessionId)
        )
      );
  } catch (error) {
    console.error('Database clearChatSession failed:', error);
    throw new Error('Unable to clear conversation history.', { cause: error });
  }
}

export async function getSearchReports(userId: number) {
  try {
    return await db
      .select()
      .from(searchReports)
      .where(eq(searchReports.userId, userId))
      .orderBy(desc(searchReports.id))
      .limit(12);
  } catch (error) {
    console.error('Database getSearchReports failed:', error);
    throw new Error('Unable to load search briefs.', { cause: error });
  }
}

export async function saveSearchReport(input: {
  userId: number;
  query: string;
  answer: string;
  sourcesJson: string;
}) {
  try {
    const inserted = await db.insert(searchReports).values(input).returning();
    return inserted[0];
  } catch (error) {
    console.error('Database saveSearchReport failed:', error);
    throw new Error('Unable to save search brief.', { cause: error });
  }
}
