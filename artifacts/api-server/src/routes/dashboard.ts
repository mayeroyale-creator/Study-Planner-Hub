import { Router } from "express";
import { and, eq, gte, lte, ne } from "drizzle-orm";
import { db, timetableTable, assignmentsTable, todosTable, goalsTable, subjectsTable, pomodoroSessionsTable, gradesTable } from "@workspace/db";

const router = Router();

router.get("/dashboard", async (req, res): Promise<void> => {
  const now = new Date();
  const todayDayOfWeek = now.getDay(); // 0=Sunday
  const todayStr = now.toISOString().split("T")[0];
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  // Run all queries in parallel
  const [
    todayClassesRaw,
    upcomingAssignmentsRaw,
    activeTodosRaw,
    highPriorityGoalsRaw,
    todayPomodoro,
    allSubjects,
    allGrades,
  ] = await Promise.all([
    db.select().from(timetableTable).where(eq(timetableTable.dayOfWeek, todayDayOfWeek)).orderBy(timetableTable.startTime),
    db.select().from(assignmentsTable).where(
      and(
        ne(assignmentsTable.status, "completed"),
        gte(assignmentsTable.dueDate, todayStr),
        lte(assignmentsTable.dueDate, sevenDaysFromNow),
      )
    ).orderBy(assignmentsTable.dueDate),
    db.select().from(todosTable).where(eq(todosTable.completed, false)).orderBy(todosTable.createdAt),
    db.select().from(goalsTable).orderBy(goalsTable.createdAt),
    db.select().from(pomodoroSessionsTable).where(eq(pomodoroSessionsTable.date, todayStr)),
    db.select().from(subjectsTable),
    db.select().from(gradesTable),
  ]);

  // Build subject lookup
  const subjectMap = new Map(allSubjects.map(s => [s.id, s]));

  // Enrich timetable entries
  const todayClasses = todayClassesRaw.map(entry => {
    const subject = entry.subjectId ? subjectMap.get(entry.subjectId) : null;
    return {
      ...entry,
      subjectName: subject?.name ?? null,
      subjectColor: subject?.color ?? null,
      createdAt: entry.createdAt.toISOString(),
    };
  });

  // Enrich assignments
  const upcomingAssignments = upcomingAssignmentsRaw.slice(0, 5).map(a => {
    const subject = a.subjectId ? subjectMap.get(a.subjectId) : null;
    return {
      ...a,
      subjectName: subject?.name ?? null,
      subjectColor: subject?.color ?? null,
      createdAt: a.createdAt.toISOString(),
    };
  });

  const activeTodos = activeTodosRaw.slice(0, 5).map(t => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
  }));

  const highPriorityGoals = highPriorityGoalsRaw.slice(0, 3).map(g => ({
    ...g,
    createdAt: g.createdAt.toISOString(),
    subtasks: [],
  }));

  // GPA
  let totalCredits = 0;
  let totalPoints = 0;
  for (const e of allGrades) {
    totalCredits += e.creditUnits;
    totalPoints += e.gradePoints * e.creditUnits;
  }
  const currentGpa = totalCredits > 0 ? Math.round((totalPoints / totalCredits) * 100) / 100 : null;

  const pendingAssignmentsCount = await db.select().from(assignmentsTable).where(ne(assignmentsTable.status, "completed")).then(r => r.length);

  res.json({
    todayClasses,
    upcomingAssignments,
    activeTodos,
    highPriorityGoals,
    todayPomodoroBlocks: todayPomodoro[0]?.completedBlocks ?? 0,
    currentGpa,
    totalSubjects: allSubjects.length,
    pendingAssignmentsCount,
  });
});

export default router;
