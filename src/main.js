import express from 'express';
import { makeCreateTask } from './application/use-cases/create-task.js';
import { makeCompleteTask } from './application/use-cases/complete-task.js';
import { makeListTasks } from './application/use-cases/list-tasks.js';
import { makeTaskController } from './adapters/controllers/task-controller.js';
import { createInMemoryTaskRepo } from './infrastructure/repositories/in-memory-task-repo.js';
import { createFileTaskRepo } from './infrastructure/repositories/file-task-repo.js';
import { getAppConfig } from './infrastructure/utils/config.js';
import { systemClock } from './infrastructure/utils/clock.js';
import { uuidGenerator } from './infrastructure/utils/id-generator.js';

/**
 * Strategy + Factory map for selecting the repository implementation at startup.
 */
const REPO_FACTORIES = Object.freeze({
  memory: () => createInMemoryTaskRepo(),
  file: (config) => createFileTaskRepo(config.dataFile),
});

/**
 * Composition Root:
 * Wires concrete infrastructure implementations into use cases and controllers
 * using pure function composition (no classes, no DI container needed).
 */
const buildApp = (config) => {
  const createRepo = REPO_FACTORIES[config.repoType] ?? REPO_FACTORIES.memory;
  const taskRepo = createRepo(config);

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
      const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined;
      const response = await controller.list({ completed, sortBy });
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

const config = getAppConfig();
const controller = buildApp(config);
const server = createServer(controller);

server.listen(config.port, () => {
  console.log(`Server listening on http://localhost:${config.port} (repo: ${config.repoType})`);
});
