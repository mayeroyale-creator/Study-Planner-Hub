import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, pomodoroSessionsTable } from "@workspace/db";
import { LogPomodoroSessionBody } from "@workspace/api-zod";

const router = Router();

function formatSession(s: typeof pomodoroSessionsTable.$inferSelect) {
  return { ...s, createdAt: s.createdAt.toISOString() };
}

router.get("/pomodoro/sessions", async (req, res): Promise<void> => {
  const rows = await db.select().from(pomodoroSessionsTable).orderBy(pomodoroSessionsTable.date);
  res.json(rows.map(formatSession));
});

router.post("/pomodoro/sessions", async (req, res): Promise<void> => {
  const parsed = LogPomodoroSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  // If a session for this date already exists, upsert (increment counts)
  const [existing] = await db.select().from(pomodoroSessionsTable).where(eq(pomodoroSessionsTable.date, parsed.data.date));
  if (existing) {
    const [updated] = await db
      .update(pomodoroSessionsTable)
      .set({
        completedBlocks: existing.completedBlocks + (parsed.data.completedBlocks ?? 0),
        totalFocusMinutes: existing.totalFocusMinutes + (parsed.data.totalFocusMinutes ?? 0),
      })
      .where(eq(pomodoroSessionsTable.id, existing.id))
      .returning();
    res.status(201).json(formatSession(updated));
    return;
  }
  const [row] = await db.insert(pomodoroSessionsTable).values(parsed.data).returning();
  res.status(201).json(formatSession(row));
});

router.get("/pomodoro/today", async (req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const [session] = await db.select().from(pomodoroSessionsTable).where(eq(pomodoroSessionsTable.date, today));
  res.json({
    date: today,
    completedBlocks: session?.completedBlocks ?? 0,
    totalFocusMinutes: session?.totalFocusMinutes ?? 0,
  });
});

export default router;
