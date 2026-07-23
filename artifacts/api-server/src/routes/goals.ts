import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, goalsTable, subtasksTable } from "@workspace/db";
import {
  CreateGoalBody,
  UpdateGoalBody,
  UpdateGoalParams,
  DeleteGoalParams,
  GetSubtasksParams,
  CreateSubtaskBody,
  CreateSubtaskParams,
  UpdateSubtaskBody,
  UpdateSubtaskParams,
  DeleteSubtaskParams,
} from "@workspace/api-zod";

const router = Router();

async function enrichGoal(g: typeof goalsTable.$inferSelect) {
  const subtasks = await db.select().from(subtasksTable).where(eq(subtasksTable.goalId, g.id)).orderBy(subtasksTable.sortOrder);
  return {
    ...g,
    createdAt: g.createdAt.toISOString(),
    subtasks: subtasks.map(s => ({ ...s, createdAt: undefined })),
  };
}

// ── Goals ──────────────────────────────────────────────────────────────────

router.get("/goals", async (req, res): Promise<void> => {
  const rows = await db.select().from(goalsTable).orderBy(goalsTable.createdAt);
  const enriched = await Promise.all(rows.map(enrichGoal));
  res.json(enriched);
});

router.post("/goals", async (req, res): Promise<void> => {
  const parsed = CreateGoalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db.insert(goalsTable).values(parsed.data).returning();
  res.status(201).json(await enrichGoal(row));
});

router.patch("/goals/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const paramsParsed = UpdateGoalParams.safeParse({ id });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateGoalBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const [row] = await db.update(goalsTable).set(bodyParsed.data).where(eq(goalsTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Goal not found" });
    return;
  }
  res.json(await enrichGoal(row));
});

router.delete("/goals/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = DeleteGoalParams.safeParse({ id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(goalsTable).where(eq(goalsTable.id, id));
  res.status(204).send();
});

// ── Subtasks ───────────────────────────────────────────────────────────────

router.get("/goals/:goalId/subtasks", async (req, res): Promise<void> => {
  const rawGoalId = Array.isArray(req.params.goalId) ? req.params.goalId[0] : req.params.goalId;
  const goalId = parseInt(rawGoalId, 10);
  const parsed = GetSubtasksParams.safeParse({ goalId });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid goalId" });
    return;
  }
  const rows = await db.select().from(subtasksTable).where(eq(subtasksTable.goalId, goalId)).orderBy(subtasksTable.sortOrder);
  res.json(rows.map(s => ({ ...s })));
});

router.post("/goals/:goalId/subtasks", async (req, res): Promise<void> => {
  const rawGoalId = Array.isArray(req.params.goalId) ? req.params.goalId[0] : req.params.goalId;
  const goalId = parseInt(rawGoalId, 10);
  const paramsParsed = CreateSubtaskParams.safeParse({ goalId });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid goalId" });
    return;
  }
  const bodyParsed = CreateSubtaskBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const [row] = await db.insert(subtasksTable).values({ ...bodyParsed.data, goalId }).returning();
  res.status(201).json(row);
});

router.patch("/goals/:goalId/subtasks/:subtaskId", async (req, res): Promise<void> => {
  const rawGoalId = Array.isArray(req.params.goalId) ? req.params.goalId[0] : req.params.goalId;
  const rawSubtaskId = Array.isArray(req.params.subtaskId) ? req.params.subtaskId[0] : req.params.subtaskId;
  const goalId = parseInt(rawGoalId, 10);
  const subtaskId = parseInt(rawSubtaskId, 10);
  const paramsParsed = UpdateSubtaskParams.safeParse({ goalId, subtaskId });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const bodyParsed = UpdateSubtaskBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const [row] = await db.update(subtasksTable).set(bodyParsed.data).where(eq(subtasksTable.id, subtaskId)).returning();
  if (!row) {
    res.status(404).json({ error: "Subtask not found" });
    return;
  }
  res.json(row);
});

router.delete("/goals/:goalId/subtasks/:subtaskId", async (req, res): Promise<void> => {
  const rawSubtaskId = Array.isArray(req.params.subtaskId) ? req.params.subtaskId[0] : req.params.subtaskId;
  const rawGoalId = Array.isArray(req.params.goalId) ? req.params.goalId[0] : req.params.goalId;
  const subtaskId = parseInt(rawSubtaskId, 10);
  const goalId = parseInt(rawGoalId, 10);
  const parsed = DeleteSubtaskParams.safeParse({ goalId, subtaskId });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  await db.delete(subtasksTable).where(eq(subtasksTable.id, subtaskId));
  res.status(204).send();
});

export default router;
