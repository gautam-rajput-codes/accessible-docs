# Scaling Up with Reducer and Context

> **In this page:**
> - How to combine a reducer with React Context.
> - How to avoid passing state and dispatch functions down through props.
> - How to organize your code by keeping context and reducer logic in a single file.

Reducers help you group and manage state update logic in one place. Context lets you pass data deep down to any child component without manually passing props. 

When you combine a reducer and context, you can easily manage the state of a large, complex screen.

## Combining a reducer with context

In previous examples, state was managed by a reducer, but the state and `dispatch` function lived only at the top level of the component tree. 

To let child components read or update the state, you had to pass down event handlers through props at every level. This is often called **prop drilling**. 

When your app grows to have many components, passing props down through every layer becomes frustrating and messy.

Instead of passing props down manually, you can put both the state and the `dispatch` function into **React Context**. Any component below in the tree can then read the state or dispatch actions directly.

Here are the three steps to combine a reducer with context:

1. **Create** the contexts.
2. **Put** the state and dispatch function into context providers.
3. **Use** the context anywhere in the component tree.

### Step 1: Create the context

First, create two separate contexts:
- One context for the current state (e.g., `TasksContext`).
- One context for the `dispatch` function (e.g., `TasksDispatchContext`).

Export them from a dedicated file so other components can import them:

````tsx src/TasksContext.ts
import { createContext } from 'react';

export const TasksContext = createContext<Task[] | null>(null);
export const TasksDispatchContext = createContext<React.Dispatch<Action> | null>(null);
````

### Step 2: Put state and dispatch into context

Next, import these contexts in your top-level component. Use the `useReducer` hook, and wrap your component tree with the context providers.

````tsx src/App.tsx
import { useReducer } from 'react';
import AddTask from './AddTask';
import TaskList from './TaskList';
import { TasksContext, TasksDispatchContext } from './TasksContext';

export default function TaskApp() {
  const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);

  return (
    <TasksContext.Provider value={tasks}>
      <TasksDispatchContext.Provider value={dispatch}>
        <h1>Day off in Kyoto</h1>
        <AddTask />
        <TaskList />
      </TasksDispatchContext.Provider>
    </TasksContext.Provider>
  );
}
// ... reducer and initial data definitions ...
````

### Step 3: Use context anywhere in the tree

Now, individual components no longer need props passed down to them. They can fetch what they need directly using the `useContext` hook.

For example, the task list component can read the tasks directly:

````tsx src/TaskList.tsx
import { useContext } from 'react';
import { TasksContext } from './TasksContext';

export default function TaskList() {
  const tasks = useContext(TasksContext);
  // Render list items using tasks...
}
````

And the component that adds a task can grab the `dispatch` function directly:

````tsx src/AddTask.tsx
import { useState, useContext } from 'react';
import { TasksDispatchContext } from './TasksContext';

export default function AddTask() {
  const [text, setText] = useState('');
  const dispatch = useContext(TasksDispatchContext);

  function handleAdd() {
    setText('');
    dispatch?.({
      type: 'added',
      id: nextId++,
      text: text,
    });
  }

  // ...
}
````

## Moving all wiring into a single file

To keep your components clean, you can move the reducer, the initial data, the context declarations, and a custom **Provider** component into a single file (for example, `TasksContext.tsx`).

Here is what a clean Provider component looks like:

````tsx src/TasksContext.tsx
import { createContext, useContext, useReducer, ReactNode } from 'react';

export interface Task {
  id: number;
  text: string;
  done: boolean;
}

export type Action =
  | { type: 'added'; id: number; text: string }
  | { type: 'changed'; task: Task }
  | { type: 'deleted'; id: number };

const TasksContext = createContext<Task[] | null>(null);
const TasksDispatchContext = createContext<React.Dispatch<Action> | null>(null);

export function TasksProvider({ children }: { children: ReactNode }) {
  const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);

  return (
    <TasksContext.Provider value={tasks}>
      <TasksDispatchContext.Provider value={dispatch}>
        {children}
      </TasksDispatchContext.Provider>
    </TasksContext.Provider>
  );
}

export function useTasks() {
  const context = useContext(TasksContext);
  if (!context) {
    throw new Error('useTasks must be used within a TasksProvider');
  }
  return context;
}

export function useTasksDispatch() {
  const context = useContext(TasksDispatchContext);
  if (!context) {
    throw new Error('useTasksDispatch must be used within a TasksProvider');
  }
  return context;
}

function tasksReducer(tasks: Task[], action: Action): Task[] {
  switch (action.type) {
    case 'added': {
      return [...tasks, { id: action.id, text: action.text, done: false }];
    }
    case 'changed': {
      return tasks.map(t => (t.id === action.task.id ? action.task : t));
    }
    case 'deleted': {
      return tasks.filter(t => t.id !== action.id);
    }
    default: {
      throw Error('Unknown action.');
    }
  }
}

const initialTasks: Task[] = [
  { id: 0, text: 'Philosopher’s Path', done: true },
  { id: 1, text: 'Visit the temple', done: false },
  { id: 2, text: 'Drink matcha', done: false }
];
````

> **Deep Dive:**
> Functions like `useTasks` and `useTasksDispatch` are called **Custom Hooks**. A function is a custom Hook if its name starts with `use`. This allows you to call other Hooks like `useContext` inside them safely.

## Key Takeaways

- You can combine a reducer with context to let any component in your app read and update state without passing props manually.
- **Three-step setup:**
  1. Create two separate contexts (one for state, one for dispatch).
  2. Provide both contexts from the top-level component that uses the reducer.
  3. Use `useContext` in any child component that needs to read or update the state.
- You can declutter your code by moving all context, provider, and reducer logic into a single file.
- Custom Hooks (like `useTasks` and `useTasksDispatch`) make consuming your context cleaner and easier across components.
