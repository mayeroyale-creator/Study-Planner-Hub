import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, gradesTable } from "@workspace/db";
import {
  CreateGradeEntryBody,
  UpdateGradeEntryBody,
  UpdateGradeEntryParams,
  DeleteGradeEntryParams,
} from "@workspace/api-zod";

const router = Router();

function formatGrade(g: typeof gradesTable.$inferSelect) {
  return { ...g, createdAt: g.createdAt.toISOString() };
}

router.get("/grades", async (req, res): Promise<void> => {
  const rows = await db.select().from(gradesTable).orderBy(gradesTable.createdAt);
  res.json(rows.map(formatGrade));
});

router.post("/grades", async (req, res): Promise<void> => {
  const parsed = CreateGradeEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db.insert(gradesTable).values(parsed.data).returning();
  res.status(201).json(formatGrade(row));
});

router.get("/grades/summary", async (req, res): Promise<void> => {
  const entries = await db.select().from(gradesTable).orderBy(gradesTable.createdAt);
  const formatted = entries.map(formatGrade);

  let totalCredits = 0;
  let totalPoints = 0;
  const semesterMap: Record<string, { credits: number; points: number }> = {};

  for (const e of entries) {
    totalCredits += e.creditUnits;
    totalPoints += e.gradePoints * e.creditUnits;
    const sem = e.semester ?? "Unspecified";
    if (!semesterMap[sem]) semesterMap[sem] = { credits: 0, points: 0 };
    semesterMap[sem].credits += e.creditUnits;
    semesterMap[sem].points += e.gradePoints * e.creditUnits;
  }

  const currentGpa = totalCredits > 0 ? Math.round((totalPoints / totalCredits) * 100) / 100 : 0;
  const semesterBreakdown = Object.entries(semesterMap).map(([semester, { credits, points }]) => ({
    semester,
    gpa: credits > 0 ? Math.round((points / credits) * 100) / 100 : 0,
    credits,
  }));

  res.json({ currentGpa, totalCredits, entries: formatted, semesterBreakdown });
});

router.patch("/grades/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const paramsParsed = UpdateGradeEntryParams.safeParse({ id });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateGradeEntryBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const [row] = await db.update(gradesTable).set(bodyParsed.data).where(eq(gradesTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Grade entry not found" });
    return;
  }
  res.json(formatGrade(row));
});

router.delete("/grades/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = DeleteGradeEntryParams.safeParse({ id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(gradesTable).where(eq(gradesTable.id, id));
  res.status(204).send();
});

export default router;
