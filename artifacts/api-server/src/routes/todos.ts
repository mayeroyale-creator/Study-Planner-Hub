import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, todosTable } from "@workspace/db";
import {
  CreateTodoBody,
  UpdateTodoBody,
  UpdateTodoParams,
  DeleteTodoParams,
} from "@workspace/api-zod";

const router = Router();

function formatTodo(t: typeof todosTable.$inferSelect) {
  return { ...t, createdAt: t.createdAt.toISOString() };
}

router.get("/todos", async (req, res): Promise<void> => {
  const rows = await db.select().from(todosTable).orderBy(todosTable.createdAt);
  res.json(rows.map(formatTodo));
});

router.post("/todos", async (req, res): Promise<void> => {
  const parsed = CreateTodoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db.insert(todosTable).values(parsed.data).returning();
  res.status(201).json(formatTodo(row));
});

router.patch("/todos/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const paramsParsed = UpdateTodoParams.safeParse({ id });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  const bodyParsed = UpdateTodoBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const [row] = await db.update(todosTable).set(bodyParsed.data).where(eq(todosTable.id, id)).returning();
  if (!row) {
    res.status(404).json({ error: "Todo not found" });
    return;
  }
  res.json(formatTodo(row));
});

router.delete("/todos/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  const parsed = DeleteTodoParams.safeParse({ id });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(todosTable).where(eq(todosTable.id, id));
  res.status(204).send();
});

export default router;
