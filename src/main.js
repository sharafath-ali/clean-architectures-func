import express from 'express';
import { makeCreateTask } from './application/use-cases/create-task.js';
import { makeCompleteTask } from './application/use-cases/complete-task.js';
import { makeListTasks } from './application/use-cases/list-tasks.js';
import { makeTaskController } from './adapters/controllers/task-controller.js';
import { createInMemoryTaskRepo } from './infrastructure/repositories/in-memory-task-repo.js';
import { systemClock } from './infrastructure/utils/clock.js';
import { uuidGenerator } from './infrastructure/utils/id-generator.js';

/**
 * Composition Root:
 * Wires concrete infrastructure implementations into use cases and controllers
 * using pure function composition (no classes, no DI container needed).
 */
const buildApp = () => {
  const taskRepo = createInMemoryTaskRepo();

  const createTask = makeCreateTask({
    taskRepo,
    idGenerator: uuidGenerator,
    clock: systemClock,
  });

  const completeTask = makeCompleteTask({
    taskRepo,
    clock: systemClock,
  });

  const listTasks = makeListTasks({ taskRepo });

  return makeTaskController({ createTask, completeTask, listTasks });
};

/**
 * HTTP Server (Express - Outermost Layer / Framework Driver):
 * Express only translates HTTP requests into controller calls and sends back
 * the controller's { status, body } response. None of domain/, application/,
 * or adapters/ know Express exists.
 */
const parseCompletedQuery = (value) => {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
};

const createServer = (controller) => {
  const app = express();
  app.use(express.json());

  app.post('/tasks', async (req, res, next) => {
    try {
      const response = await controller.create(req.body);
      res.status(response.status).json(response.body);
    } catch (error) {
      next(error);
    }
  });

  app.patch('/tasks/:id/complete', async (req, res, next) => {
    try {
      const response = await controller.complete({ id: req.params.id });
      res.status(response.status).json(response.body);
    } catch (error) {
      next(error);
    }
  });

  app.get('/tasks', async (req, res, next) => {
    try {
      const completed = parseCompletedQuery(req.query.completed);
      const response = await controller.list({ completed });
      res.status(response.status).json(response.body);
    } catch (error) {
      next(error);
    }
  });

  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({
        ok: false,
        error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' },
      });
    }
    console.error(err);
    return res.status(500).json({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error.' },
    });
  });

  return app;
};

const PORT = Number(process.env.PORT ?? 3000);
const controller = buildApp();
const server = createServer(controller);

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
