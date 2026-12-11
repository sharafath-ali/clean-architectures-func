import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

/**
 * JSON File Repository (Infrastructure Layer).
 * Implements the exact same port functions as the in-memory repository,
 * proving that storage can be swapped without touching domain or use cases.
 */
export const createFileTaskRepo = (filePath) => {
  const readAll = async () => {
    try {
      const raw = await readFile(filePath, 'utf8');
      return JSON.parse(raw);
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  };

  const writeAll = async (tasks) => {
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, JSON.stringify(tasks, null, 2), 'utf8');
  };

  return Object.freeze({
    save: async (task) => {
      const tasks = await readAll();
      const index = tasks.findIndex((t) => t.id === task.id);
      const updated =
        index >= 0
          ? tasks.map((t, i) => (i === index ? task : t))
          : [...tasks, task];
      await writeAll(updated);
      return task;
    },
    findById: async (id) => {
      const tasks = await readAll();
      return tasks.find((t) => t.id === id) ?? null;
    },
    findAll: async () => readAll(),
  });
};
