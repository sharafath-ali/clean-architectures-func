/**
 * Functional Singleton Pattern:
 * Uses a closure to lazily create and cache a single instance without a class.
 */
export const createSingleton = (factory) => {
  let instance = null;

  return () => {
    if (instance === null) {
      instance = Object.freeze(factory());
    }
    return instance;
  };
};

/**
 * Application Config Singleton:
 * Calling getAppConfig() always returns the exact same frozen config object.
 */
export const getAppConfig = createSingleton(() => ({
  port: Number(process.env.PORT ?? 3000),
  repoType: process.env.REPO_TYPE ?? 'memory', // 'memory' | 'file'
  dataFile: process.env.DATA_FILE ?? './data/tasks.json',
}));
