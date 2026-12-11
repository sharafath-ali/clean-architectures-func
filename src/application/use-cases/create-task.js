import { createTask } from '../../domain/task.js';

/**
 * Use Case: Create a new task.
 * Dependencies (ports) are injected via a higher-order function (closure).
 */
export const makeCreateTask = ({ taskRepo, idGenerator, clock }) =>
  async ({ title, priority }) => {
    const taskResult = createTask({
      id: idGenerator(),
      title,
      priority,
      now: clock(),
    });

    if (!taskResult.ok) {
      return taskResult;
    }

    await taskRepo.save(taskResult.value);
    return taskResult;
  };
