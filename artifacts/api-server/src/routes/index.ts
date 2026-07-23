import { Router, type IRouter } from "express";
import healthRouter from "./health";
import subjectsRouter from "./subjects";
import timetableRouter from "./timetable";
import assignmentsRouter from "./assignments";
import gradesRouter from "./grades";
import todosRouter from "./todos";
import goalsRouter from "./goals";
import pomodoroRouter from "./pomodoro";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(subjectsRouter);
router.use(timetableRouter);
router.use(assignmentsRouter);
router.use(gradesRouter);
router.use(todosRouter);
router.use(goalsRouter);
router.use(pomodoroRouter);

export default router;
