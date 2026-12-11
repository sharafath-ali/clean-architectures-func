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

const runDemo = async () => {
  const controller = buildApp();

  console.log('1. Creating a valid task...');
  const created = await controller.create({
    title: 'Learn Functional Clean Architecture',
    priority: 'high',
  });
  console.log(created);

  console.log('\n2. Attempting to create an invalid task (short title)...');
  const invalid = await controller.create({ title: 'Hi', priority: 'low' });
  console.log(invalid);

  console.log('\n3. Completing the first task...');
  const completed = await controller.complete({ id: created.body.data.id });
  console.log(completed);

  console.log('\n4. Listing all tasks...');
  const list = await controller.list();
  console.log(list);
};

runDemo();
