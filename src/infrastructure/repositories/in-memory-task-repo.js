/**
 * In-Memory Repository (Infrastructure Layer).
 * Uses a closure over a Map instead of a class.
 */
export const createInMemoryTaskRepo = (initialTasks = []) => {
  const store = new Map(initialTasks.map((task) => [task.id, task]));

  return Object.freeze({
    save: async (task) => {
      store.set(task.id, task);
      return task;
    },
    findById: async (id) => store.get(id) ?? null,
    findAll: async () => Array.from(store.values()),
  });
};
