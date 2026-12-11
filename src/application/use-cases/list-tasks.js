import { ok } from '../../domain/result.js';

/**
 * Use Case: List tasks, optionally filtered by completion status.
 */
export const makeListTasks = ({ taskRepo }) =>
  async ({ completed } = {}) => {
    const tasks = await taskRepo.findAll();

    const filtered =
      typeof completed === 'boolean'
        ? tasks.filter((task) => task.completed === completed)
        : tasks;

    return ok(filtered);
  };
