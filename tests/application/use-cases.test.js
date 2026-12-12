import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeCreateTask } from '../../src/application/use-cases/create-task.js';
import { makeCompleteTask } from '../../src/application/use-cases/complete-task.js';
import { makeListTasks } from '../../src/application/use-cases/list-tasks.js';
import { createInMemoryTaskRepo } from '../../src/infrastructure/repositories/in-memory-task-repo.js';

const fixedClock = () => '2026-12-11T10:00:00.000Z';
const fixedId = () => 'id-123';

describe('Application: Use Cases', () => {
  it('creates and persists a task', async () => {
    const taskRepo = createInMemoryTaskRepo();
    const createTask = makeCreateTask({
      taskRepo,
      idGenerator: fixedId,
      clock: fixedClock,
    });

    const result = await createTask({ title: 'Study FP', priority: 'medium' });
    assert.equal(result.ok, true);

    const saved = await taskRepo.findById('id-123');
    assert.equal(saved.title, 'Study FP');
  });

  it('does not persist when validation fails', async () => {
    const taskRepo = createInMemoryTaskRepo();
    const createTask = makeCreateTask({
      taskRepo,
      idGenerator: fixedId,
      clock: fixedClock,
    });

    const result = await createTask({ title: 'No', priority: 'medium' });
    assert.equal(result.ok, false);

    const all = await taskRepo.findAll();
    assert.equal(all.length, 0);
  });

  it('returns TASK_NOT_FOUND when completing unknown id', async () => {
    const taskRepo = createInMemoryTaskRepo();
    const completeTask = makeCompleteTask({ taskRepo, clock: fixedClock });

    const result = await completeTask({ id: 'missing-id' });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'TASK_NOT_FOUND');
  });

  it('lists tasks filtered by completion status', async () => {
    const taskRepo = createInMemoryTaskRepo([
      { id: '1', title: 'Done task', priority: 'low', completed: true },
      { id: '2', title: 'Open task', priority: 'high', completed: false },
    ]);
    const listTasks = makeListTasks({ taskRepo });

    const all = await listTasks();
    const pending = await listTasks({ completed: false });

    assert.equal(all.value.length, 2);
    assert.equal(pending.value.length, 1);
    assert.equal(pending.value[0].id, '2');
  });

  it('sorts tasks using the selected strategy (Strategy pattern)', async () => {
    const taskRepo = createInMemoryTaskRepo([
      { id: '1', title: 'Write docs', priority: 'low', completed: false, createdAt: '2026-12-11T10:00:00.000Z' },
      { id: '2', title: 'Build API', priority: 'high', completed: false, createdAt: '2026-12-11T12:00:00.000Z' },
      { id: '3', title: 'Add tests', priority: 'medium', completed: false, createdAt: '2026-12-11T11:00:00.000Z' },
    ]);
    const listTasks = makeListTasks({ taskRepo });

    const byPriority = await listTasks({ sortBy: 'priority' });
    assert.deepEqual(
      byPriority.value.map((t) => t.id),
      ['2', '3', '1']
    );

    const byTitle = await listTasks({ sortBy: 'title' });
    assert.deepEqual(
      byTitle.value.map((t) => t.title),
      ['Add tests', 'Build API', 'Write docs']
    );
  });
});
