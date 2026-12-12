import { ok } from '../../domain/result.js';

const PRIORITY_RANK = Object.freeze({ high: 1, medium: 2, low: 3 });

/**
 * Functional Strategy Pattern:
 * Instead of strategy classes or if/else chains, each sorting behavior is a
 * pure comparator function stored in a frozen map.
 */
export const SORT_STRATEGIES = Object.freeze({
  priority: (a, b) => (PRIORITY_RANK[a.priority] ?? 99) - (PRIORITY_RANK[b.priority] ?? 99),
  title: (a, b) => a.title.localeCompare(b.title),
  createdAt: (a, b) => String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')),
});

/**
 * Use Case: List tasks, optionally filtered by completion status and sorted
 * using an injected or selected sorting strategy.
 */
export const makeListTasks = ({ taskRepo, sortStrategies = SORT_STRATEGIES }) =>
  async ({ completed, sortBy } = {}) => {
    const tasks = await taskRepo.findAll();

    const filtered =
      typeof completed === 'boolean'
        ? tasks.filter((task) => task.completed === completed)
        : tasks;

    const comparator = sortBy ? sortStrategies[sortBy] : null;
    const result = comparator ? [...filtered].sort(comparator) : filtered;

    return ok(result);
  };
