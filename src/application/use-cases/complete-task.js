import { completeTask } from '../../domain/task.js';
import { err } from '../../domain/result.js';

/**
 * Use Case: Mark an existing task as completed.
 */
export const makeCompleteTask = ({ taskRepo, clock }) =>
  async ({ id }) => {
    const existing = await taskRepo.findById(id);
    if (!existing) {
      return err({ code: 'TASK_NOT_FOUND', message: `Task "${id}" was not found.` });
    }

    const updatedResult = completeTask(existing, clock());
    if (!updatedResult.ok) {
      return updatedResult;
    }

    await taskRepo.save(updatedResult.value);
    return updatedResult;
  };
