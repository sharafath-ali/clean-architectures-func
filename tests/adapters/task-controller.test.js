import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeCreateTask } from '../../src/application/use-cases/create-task.js';
import { makeCompleteTask } from '../../src/application/use-cases/complete-task.js';
import { makeListTasks } from '../../src/application/use-cases/list-tasks.js';
import { makeTaskController } from '../../src/adapters/controllers/task-controller.js';
import { createInMemoryTaskRepo } from '../../src/infrastructure/repositories/in-memory-task-repo.js';

describe('Adapters: Task Controller', () => {
  const setupController = () => {
    let counter = 0;
    const taskRepo = createInMemoryTaskRepo();
    const clock = () => '2026-12-11T10:00:00.000Z';
    const idGenerator = () => `task-${++counter}`;

    return makeTaskController({
      createTask: makeCreateTask({ taskRepo, idGenerator, clock }),
      completeTask: makeCompleteTask({ taskRepo, clock }),
      listTasks: makeListTasks({ taskRepo }),
    });
  };

  it('returns 201 and DTO on valid task creation', async () => {
    const controller = setupController();
    const res = await controller.create({ title: 'Build FP app', priority: 'high' });

    assert.equal(res.status, 201);
    assert.equal(res.body.ok, true);
    assert.equal(res.body.data.status, 'pending');
  });

  it('returns 400 on invalid input', async () => {
    const controller = setupController();
    const res = await controller.create({ title: 'x' });

    assert.equal(res.status, 400);
    assert.equal(res.body.ok, false);
    assert.equal(res.body.error.code, 'INVALID_TITLE');
  });

  it('returns 409 when completing an already completed task', async () => {
    const controller = setupController();
    const created = await controller.create({ title: 'Finish task' });
    const id = created.body.data.id;

    const firstComplete = await controller.complete({ id });
    assert.equal(firstComplete.status, 200);
    assert.equal(firstComplete.body.data.status, 'done');

    const secondComplete = await controller.complete({ id });
    assert.equal(secondComplete.status, 409);
    assert.equal(secondComplete.body.error.code, 'ALREADY_COMPLETED');
  });
});
