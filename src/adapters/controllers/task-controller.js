import { presentResult, toTaskDTO } from '../presenters/task-presenter.js';

/**
 * Functional Controller: adapts external requests into Use Case calls
 * and formats the Result using the Presenter.
 */
export const makeTaskController = ({ createTask, completeTask, listTasks }) => ({
  create: async (request = {}) => {
    const result = await createTask({
      title: request.title,
      priority: request.priority,
    });
    return presentResult(result, { successStatus: 201, mapValue: toTaskDTO });
  },

  complete: async (request = {}) => {
    const result = await completeTask({ id: request.id });
    return presentResult(result, { successStatus: 200, mapValue: toTaskDTO });
  },

  list: async (request = {}) => {
    const result = await listTasks({
      completed: request.completed,
      sortBy: request.sortBy,
    });
    return presentResult(result, {
      successStatus: 200,
      mapValue: (tasks) => tasks.map(toTaskDTO),
    });
  },
});
