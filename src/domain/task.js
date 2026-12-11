import { ok, err } from './result.js';

export const PRIORITIES = Object.freeze(['low', 'medium', 'high']);

const validateTitle = (title) => {
  if (typeof title !== 'string' || title.trim().length < 3) {
    return err({ code: 'INVALID_TITLE', message: 'Title must be at least 3 characters long.' });
  }
  return ok(title.trim());
};

const validatePriority = (priority) => {
  if (!PRIORITIES.includes(priority)) {
    return err({
      code: 'INVALID_PRIORITY',
      message: `Priority must be one of: ${PRIORITIES.join(', ')}.`,
    });
  }
  return ok(priority);
};

/**
 * Pure factory function creating an immutable Task entity.
 * Replaces a class constructor with a pure function returning a Result.
 */
export const createTask = ({ id, title, priority = 'medium', now }) => {
  if (!id) {
    return err({ code: 'INVALID_ID', message: 'Task id is required.' });
  }

  const titleResult = validateTitle(title);
  if (!titleResult.ok) return titleResult;

  const priorityResult = validatePriority(priority);
  if (!priorityResult.ok) return priorityResult;

  return ok(
    Object.freeze({
      id,
      title: titleResult.value,
      priority: priorityResult.value,
      completed: false,
      createdAt: now,
      updatedAt: now,
    })
  );
};

/**
 * Pure state transition: returns a new completed Task without mutating the input.
 */
export const completeTask = (task, now) => {
  if (task.completed) {
    return err({ code: 'ALREADY_COMPLETED', message: 'Task is already completed.' });
  }

  return ok(
    Object.freeze({
      ...task,
      completed: true,
      updatedAt: now,
    })
  );
};

/**
 * Pure state transition: returns a new Task with an updated title.
 */
export const renameTask = (task, newTitle, now) => {
  const titleResult = validateTitle(newTitle);
  if (!titleResult.ok) return titleResult;

  return ok(
    Object.freeze({
      ...task,
      title: titleResult.value,
      updatedAt: now,
    })
  );
};
