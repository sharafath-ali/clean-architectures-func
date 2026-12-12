# Clean Architecture in Functional JavaScript

A practical, zero-dependency JavaScript guide to **Clean Architecture** implemented strictly with **Functional Programming (FP)** — **no `class`, no `this`, no `new`**.

If you have seen Clean Architecture taught with OOP classes, interfaces, and inheritance, this repository shows how every single concept translates cleanly into **pure functions, immutable data, closures, and higher-order functions**.

---

## Class-Based vs. Functional Clean Architecture

| Clean Architecture Concept    | Class-Based (OOP)                                               | Functional (This Repo)                                                                    |
| :---------------------------- | :-------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| **Entity**                    | `class Task { constructor() {} complete() {} }`                 | Immutable frozen object + pure functions (`createTask`, `completeTask`)                   |
| **Use Case**                  | `class CreateTaskUseCase { constructor(repo) {} execute() {} }` | Higher-order function (`makeCreateTask({ taskRepo }) => async (input) => ...`)            |
| **Dependency Injection**      | Constructor injection (`new UseCase(new Repo())`)               | Closure / partial application (`makeCreateTask({ taskRepo })`)                            |
| **Port / Interface**          | `interface TaskRepository { save(task) }`                       | Expected object of functions (`{ save, findById, findAll }`)                              |
| **Repository Implementation** | `class InMemoryTaskRepo implements TaskRepository`              | Factory function returning frozen methods over closure state (`createInMemoryTaskRepo()`) |
| **Error Handling**            | `throw new DomainError(...)` + `try/catch`                      | Explicit `Result` values (`ok(value)` / `err(error)`)                                     |

---

## The Dependency Rule

Clean Architecture organizes code into concentric layers. **Source code dependencies must only point inward**:

```text
+-------------------------------------------------------------------+
| Infrastructure (src/infrastructure/, src/main.js)                 |
|  - Repositories (In-Memory, JSON File), Clock, UUID, Wiring       |
|  +-------------------------------------------------------------+  |
|  | Interface Adapters (src/adapters/)                          |  |
|  |  - Controllers (adapt input) & Presenters (format output)   |  |
|  |  +-------------------------------------------------------+  |  |
|  |  | Application / Use Cases (src/application/)            |  |  |
|  |  |  - Orchestrates domain rules & repository ports       |  |  |
|  |  |  +-------------------------------------------------+  |  |  |
|  |  |  | Domain / Entities (src/domain/)                 |  |  |  |
|  |  |  |  - Pure business rules & immutable data         |  |  |  |
|  |  |  +-------------------------------------------------+  |  |  |
|  |  +-------------------------------------------------------+  |  |
|  +-------------------------------------------------------------+  |
+-------------------------------------------------------------------+
```

- **Domain** knows nothing about Use Cases, Controllers, Databases, or HTTP.
- **Use Cases** know about Domain entities and _port signatures_ (e.g., `taskRepo.save`), never about _how_ data is stored.
- **Adapters** translate between external formats (requests/responses) and internal Use Cases.
- **Infrastructure** provides concrete implementations (e.g., `createInMemoryTaskRepo` or `createFileTaskRepo`) and wires everything together in `src/main.js`.

---

## Request Flow

```text
Startup (src/main.js - Composition Root)
  wires Infrastructure (in-memory-task-repo.js) ──► Use Cases ──► Controller

Request ({ title, priority })
  │
  ▼
Controller (task-controller.js)
  │  calls use case
  ▼
Use Case (create-task.js)
  │  validates & creates entity via Domain (task.js)
  │  persists via injected Port ──► Infrastructure (in-memory-task-repo.js)
  ▼
Presenter (task-presenter.js)
  │  maps Result (ok / err) -> { status, body }
  ▼
Response ({ status: 201, body: { ok: true, data: ... } })
```

---

## Project Structure

```text
clean-architectures-func/
├── package.json
├── README.md
├── src/
│   ├── domain/
│   │   ├── result.js            # Functional ok() / err() Result helpers
│   │   └── task.js              # Pure Task entity factory & state transitions
│   ├── application/
│   │   └── use-cases/
│   │       ├── create-task.js   # makeCreateTask({ taskRepo, idGenerator, clock })
│   │       ├── complete-task.js # makeCompleteTask({ taskRepo, clock })
│   │       └── list-tasks.js    # makeListTasks({ taskRepo })
│   ├── adapters/
│   │   ├── controllers/
│   │   │   └── task-controller.js
│   │   └── presenters/
│   │       └── task-presenter.js
│   ├── infrastructure/
│   │   ├── repositories/
│   │   │   ├── in-memory-task-repo.js
│   │   │   └── file-task-repo.js
│   │   └── utils/
│   │       ├── clock.js
│   │       └── id-generator.js
│   └── main.js                  # Composition Root (wires dependencies)
└── tests/
    ├── domain/task.test.js
    ├── application/use-cases.test.js
    └── adapters/task-controller.test.js
```

---

## Layer-by-Layer Walkthrough

### 1. Domain Layer (`src/domain/`)

Entities are **plain immutable objects** (`Object.freeze`) created and transformed by **pure functions**. Instead of throwing exceptions for expected validation errors, functions return a `Result` (`{ ok: true, value }` or `{ ok: false, error }`):

```js
// src/domain/task.js
export const completeTask = (task, now) => {
  if (task.completed) {
    return err({
      code: "ALREADY_COMPLETED",
      message: "Task is already completed.",
    });
  }

  return ok(
    Object.freeze({
      ...task,
      completed: true,
      updatedAt: now,
    }),
  );
};
```

Because `completeTask` is pure, testing it requires **zero mocks** — just pass data in and assert on the returned value.

**Why plain immutable objects (`Object.freeze`)?**

- **No accidental mutation:** Once created, an entity cannot be silently modified elsewhere in the codebase (`task.completed = true` has no effect).
- **Predictable state transitions:** Every change (like `completeTask` or `renameTask`) returns a _new_ object, so the original state is preserved and easy to trace or debug.
- **No `this` binding bugs:** Plain objects + pure functions don't depend on `this`, making them safe to destructure, pass around, or serialize to JSON directly.

**Why return `Result` (`{ ok, value / error }`) instead of `throw`?**

- **Errors are values, not surprises:** A function's return value explicitly tells the caller it can fail, so you don't have to guess which functions might `throw`.
- **No hidden control-flow jumps:** `throw` acts like a `goto` that jumps up the call stack; returning `Result` keeps execution linear and easy to trace.
- **Purity & composability:** Pure functions always return a value for every input. Returning `Result` lets you chain or map results cleanly (`mapResult`, `flatMapResult`) without `try/catch` blocks everywhere.
- **Clean separation:** Business/validation failures (`INVALID_TITLE`, `ALREADY_COMPLETED`) are expected outcomes, not crashes — reserving `throw` only for truly unexpected runtime/infrastructure failures (like disk or network errors).

### 2. Application Layer (`src/application/use-cases/`)

Use cases coordinate domain logic and side effects (like persistence). Instead of a class with a constructor, each use case is a **higher-order function** that receives its dependencies and returns the executable function:

```js
// src/application/use-cases/create-task.js
export const makeCreateTask =
  ({ taskRepo, idGenerator, clock }) =>
  async ({ title, priority }) => {
    const taskResult = createTask({
      id: idGenerator(),
      title,
      priority,
      now: clock(),
    });

    if (!taskResult.ok) return taskResult;

    await taskRepo.save(taskResult.value);
    return taskResult;
  };
```

### 3. Interface Adapters (`src/adapters/`)

- **Controllers** (`task-controller.js`) accept raw request objects, call the appropriate use case, and pass the result to a presenter.
- **Presenters** (`task-presenter.js`) map domain entities to DTOs (`toTaskDTO`) and map domain error codes (`INVALID_TITLE`, `TASK_NOT_FOUND`, `ALREADY_COMPLETED`) to status codes (`400`, `404`, `409`).

```js
// src/adapters/controllers/task-controller.js
export const makeTaskController = ({
  createTask,
  completeTask,
  listTasks,
}) => ({
  create: async (request = {}) => {
    const result = await createTask({
      title: request.title,
      priority: request.priority,
    });
    return presentResult(result, { successStatus: 201, mapValue: toTaskDTO });
  },
});

// src/adapters/presenters/task-presenter.js
export const presentResult = (
  result,
  { successStatus = 200, mapValue = (v) => v } = {},
) => {
  if (result.ok) {
    return {
      status: successStatus,
      body: { ok: true, data: mapValue(result.value) },
    };
  }
  return {
    status: ERROR_STATUS_MAP[result.error.code] ?? 500,
    body: { ok: false, error: result.error },
  };
};
```

### 4. Infrastructure & Composition Root (`src/infrastructure/`, `src/main.js`)

Repositories use **closures** to encapsulate state (e.g., a `Map` in `createInMemoryTaskRepo` or a JSON file in `createFileTaskRepo`) and return an object of functions matching the port expected by the use cases.

```js
// src/infrastructure/repositories/in-memory-task-repo.js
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
```

In `src/main.js`, everything is composed in one place. You can swap `createInMemoryTaskRepo()` for `createFileTaskRepo('./tasks.json')` without changing a single line in `domain/`, `application/`, or `adapters/`:

```js
// src/main.js
const taskRepo = createInMemoryTaskRepo(); // or createFileTaskRepo('./tasks.json')

const createTask = makeCreateTask({
  taskRepo,
  idGenerator: uuidGenerator,
  clock: systemClock,
});
```

---

## Design Patterns Used (Functional Style)

| Pattern | How It Works Without Classes | Where It Lives |
| :--- | :--- | :--- |
| **Singleton** | A closure (`createSingleton`) lazily creates, freezes, and caches one instance so every call returns the exact same reference. | `src/infrastructure/utils/config.js` (`createSingleton`, `getAppConfig`) |
| **Factory** | Functions that build and return entities, use cases, controllers, or repositories without `new`. | `createTask`, `makeCreateTask`, `makeTaskController`, `createInMemoryTaskRepo`, `createFileTaskRepo` |
| **Strategy** | Interchangeable behaviors passed as functions or stored in a frozen lookup map instead of `if/else` or strategy classes. | `SORT_STRATEGIES` in `src/application/use-cases/list-tasks.js`, `REPO_FACTORIES` in `src/main.js`, plus injected ports (`taskRepo`, `clock`, `idGenerator`) |
| **Adapter** | Functions that translate one interface/shape into another so inner layers stay decoupled from Express and storage. | `src/adapters/controllers/task-controller.js`, `src/adapters/presenters/task-presenter.js`, `createInMemoryTaskRepo` / `createFileTaskRepo`, and Express routes in `src/main.js` |

---

## Running the Project

Requires **Node.js 20+** (uses native ES Modules, Express for the HTTP server, and `node --test`).

Install dependencies:

```bash
npm install
```

Start the Express server (`http://localhost:3000`):

```bash
npm start
```

Example requests:

```bash
# Create a task
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Learn Functional Clean Architecture","priority":"high"}'

# List all tasks (or filter with ?completed=true / ?completed=false)
curl http://localhost:3000/tasks

# Complete a task
curl -X PATCH http://localhost:3000/tasks/<id>/complete
```

Run the test suite:

```bash
npm test
```
