import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTask, completeTask, renameTask } from '../../src/domain/task.js';

const NOW = '2026-12-11T10:00:00.000Z';
const LATER = '2026-12-11T11:00:00.000Z';

describe('Domain: Task', () => {
  it('creates an immutable task with valid inputs', () => {
    const result = createTask({
      id: 'task-1',
      title: '  Write pure functions  ',
      priority: 'high',
      now: NOW,
    });

    assert.equal(result.ok, true);
    assert.deepEqual(result.value, {
      id: 'task-1',
      title: 'Write pure functions',
      priority: 'high',
      completed: false,
      createdAt: NOW,
      updatedAt: NOW,
    });
    assert.equal(Object.isFrozen(result.value), true);
  });

  it('rejects short titles', () => {
    const result = createTask({ id: 'task-1', title: 'ab', now: NOW });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_TITLE');
  });

  it('rejects invalid priorities', () => {
    const result = createTask({
      id: 'task-1',
      title: 'Valid title',
      priority: 'urgent',
      now: NOW,
    });
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'INVALID_PRIORITY');
  });

  it('completes a task without mutating the original', () => {
    const created = createTask({ id: 'task-1', title: 'Test immutability', now: NOW }).value;
    const completedResult = completeTask(created, LATER);

    assert.equal(completedResult.ok, true);
    assert.equal(completedResult.value.completed, true);
    assert.equal(completedResult.value.updatedAt, LATER);
    assert.equal(created.completed, false);
  });

  it('prevents completing an already completed task', () => {
    const created = createTask({ id: 'task-1', title: 'Test rule', now: NOW }).value;
    const completed = completeTask(created, LATER).value;
    const secondAttempt = completeTask(completed, LATER);

    assert.equal(secondAttempt.ok, false);
    assert.equal(secondAttempt.error.code, 'ALREADY_COMPLETED');
  });

  it('renames a task immutably', () => {
    const created = createTask({ id: 'task-1', title: 'Old title', now: NOW }).value;
    const renamed = renameTask(created, 'New title', LATER);

    assert.equal(renamed.ok, true);
    assert.equal(renamed.value.title, 'New title');
    assert.equal(created.title, 'Old title');
  });
});
