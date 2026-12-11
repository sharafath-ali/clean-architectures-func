/**
 * Pure presenter functions that transform domain entities and Results
 * into transport-friendly response objects (e.g., HTTP/JSON responses).
 */

const ERROR_STATUS_MAP = Object.freeze({
  INVALID_ID: 400,
  INVALID_TITLE: 400,
  INVALID_PRIORITY: 400,
  TASK_NOT_FOUND: 404,
  ALREADY_COMPLETED: 409,
});

export const toTaskDTO = (task) => ({
  id: task.id,
  title: task.title,
  priority: task.priority,
  status: task.completed ? 'done' : 'pending',
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
});

export const presentResult = (result, { successStatus = 200, mapValue = (v) => v } = {}) => {
  if (result.ok) {
    return {
      status: successStatus,
      body: {
        ok: true,
        data: mapValue(result.value),
      },
    };
  }

  return {
    status: ERROR_STATUS_MAP[result.error.code] ?? 500,
    body: {
      ok: false,
      error: result.error,
    },
  };
};
