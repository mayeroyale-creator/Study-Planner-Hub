import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, assignmentsTable, subjectsTable } from "@workspace/db";
import {
  CreateAssignmentBody,
  UpdateAssignmentBody,
  UpdateAssignmentParams,
  DeleteAssignmentParams,
} from "@workspace/api-zod";

const router = Router();

async function enrichAssignment(a: typeof assignmentsTable.$inferSelect) {
  let subjectName: string | null = null;
  let subjectColor: string | null = null;
  if (a.subjectId) {
    const [subject] = await db.select().from(subjectsTable).where(eq(subjectsTable.id, a.subjectId));
    if (subject) {
      subjectName = subject.name;
      subjectColor = subject.color;
    }
  }
  return { ...a, subjectName, subjectColor, createdAt: a.createdAt.toISOString() };
}

router.get("/assignments", async (req, res): Promise<void> => {
  const rows = await db.select().from(assignmentsTable).orderBy(assignmentsTable.createdAt);
  const enriched = await Promise.all(rows.map(enrichAssignment));
  res.json(enriched);
});

router.post("/assignments", async (req, res): Promise<void> => {
  const parsed = CreateAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db.insert(assignmentsTable).values(parsed.data).returning();
  res.status(201).json(await enrichAssignment(row));
});

router.patch("/assignments/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const paramsParsed = UpdateAssignmentParams.safeParse({ id });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateAssignmentBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const [row] = await db.update(assignmentsTable).set(bodyParsed.data).where(eq(assignmentsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Assignment not found" });
    return;
  }
  res.json(await enrichAssignment(row));
});

router.delete("/assignments/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = DeleteAssignmentParams.safeParse({ id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(assignmentsTable).where(eq(assignmentsTable.id, id));
  res.status(204).send();
});

export default router;
