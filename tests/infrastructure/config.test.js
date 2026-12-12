import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createSingleton, getAppConfig } from '../../src/infrastructure/utils/config.js';

describe('Infrastructure: Functional Singleton', () => {
  it('calls the factory only once and caches the frozen instance', () => {
    let calls = 0;
    const getInstance = createSingleton(() => {
      calls += 1;
      return { value: 42 };
    });

    const first = getInstance();
    const second = getInstance();

    assert.equal(calls, 1);
    assert.equal(first, second);
    assert.equal(Object.isFrozen(first), true);
  });

  it('returns the same frozen config object on every call', () => {
    const configA = getAppConfig();
    const configB = getAppConfig();

    assert.equal(configA, configB);
    assert.equal(Object.isFrozen(configA), true);
  });
});
