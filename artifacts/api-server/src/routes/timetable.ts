import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, timetableTable, subjectsTable } from "@workspace/db";
import {
  CreateTimetableEntryBody,
  UpdateTimetableEntryBody,
  UpdateTimetableEntryParams,
  DeleteTimetableEntryParams,
} from "@workspace/api-zod";

const router = Router();

async function enrichEntry(entry: typeof timetableTable.$inferSelect) {
  let subjectName: string | null = null;
  let subjectColor: string | null = null;
  if (entry.subjectId) {
    const [subject] = await db.select().from(subjectsTable).where(eq(subjectsTable.id, entry.subjectId));
    if (subject) {
      subjectName = subject.name;
      subjectColor = subject.color;
    }
  }
  return { ...entry, subjectName, subjectColor, createdAt: entry.createdAt.toISOString() };
}

router.get("/timetable", async (req, res): Promise<void> => {
  const entries = await db.select().from(timetableTable).orderBy(timetableTable.dayOfWeek, timetableTable.startTime);
  const enriched = await Promise.all(entries.map(enrichEntry));
  res.json(enriched);
});

router.post("/timetable", async (req, res): Promise<void> => {
  const parsed = CreateTimetableEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [entry] = await db.insert(timetableTable).values(parsed.data).returning();
  res.status(201).json(await enrichEntry(entry));
});

router.patch("/timetable/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const paramsParsed = UpdateTimetableEntryParams.safeParse({ id });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateTimetableEntryBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const [entry] = await db.update(timetableTable).set(bodyParsed.data).where(eq(timetableTable.id, id)).returning();
  if (!entry) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }
  res.json(await enrichEntry(entry));
});

router.delete("/timetable/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = DeleteTimetableEntryParams.safeParse({ id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(timetableTable).where(eq(timetableTable.id, id));
  res.status(204).send();
});

export default router;
