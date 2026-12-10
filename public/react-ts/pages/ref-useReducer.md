# useReducer

> **In this page:**
> - Learn how to use the `useReducer` Hook to manage complex state in your React and TypeScript applications.
> - Understand how to write reducer functions and `dispatch` actions safely without mutating state.
> - See practical examples of objects, arrays, and initializers with proper typing.

`useReducer` is a React Hook that lets you add a reducer to your component. It helps manage complex state logic in a predictable way.

```ts
const [state, dispatch] = useReducer(reducer, initialArg, init?)
```

## Reference

### `useReducer(reducer, initialArg, init?)`

Call `useReducer` at the top level of your component to manage its state with a reducer function.

```ts
import { useReducer } from 'react';

interface State {
  age: number;
}

type Action = { type: 'incremented_age' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'incremented_age':
      return { age: state.age + 1 };
    default:
      return state;
  }
}

function MyComponent() {
  const [state, dispatch] = useReducer(reducer, { age: 42 });
  // ...
}
```

#### Parameters

* `reducer`: The function that specifies how the state updates. It must be pure, take the current state and an action as arguments, and return the next state.
* `initialArg`: The value from which the initial state is calculated. It can be of any type.
* **optional** `init`: An initializer function that returns the initial state. If omitted, the initial state is set to `initialArg`. If provided, the initial state is set to `init(initialArg)`.

#### Returns

`useReducer` returns an array with exactly two values:
1. The current state.
2. The `dispatch` function that lets you update the state and trigger a re-render.

#### Caveats

* You can only call `useReducer` at the **top level of your component** or your own Hooks. Do not call it inside loops or conditions.
* The `dispatch` function has a stable identity. You can safely omit it from Effect dependencies.
* In Strict Mode, React will call your reducer and initializer **twice** in development to help you find accidental impurities. Production builds are unaffected.

---

### `dispatch` function

The `dispatch` function lets you update the state and trigger a re-render. Pass an action object as its only argument:

```ts
const [state, dispatch] = useReducer(reducer, { age: 42 });

function handleClick() {
  dispatch({ type: 'incremented_age' });
}
```

#### Parameters

* `action`: The action performed by the user. By convention, it is usually an object with a `type` property and any extra data needed to update the state.

#### Returns

`dispatch` does not return a value.

#### Caveats

* The `dispatch` function **only updates state for the next render**. If you read the state variable immediately after calling `dispatch`, you will still see the old value.
* If your new state is identical to the current state (using `Object.is`), React will skip re-rendering. This is an optimization.
* React batches state updates. It updates the screen after all event handlers finish running.

---

## Usage

### Adding a reducer to a component

Call `useReducer` at the top level of your component.

```ts
import { useReducer } from 'react';

interface State {
  age: number;
}

type Action = { type: 'incremented_age' };

function reducer(state: State, action: Action): State {
  if (action.type === 'incremented_age') {
    return { age: state.age + 1 };
  }
  throw Error('Unknown action.');
}

export default function Counter() {
  const [state, dispatch] = useReducer(reducer, { age: 42 });

  return (
    <>
      <button onClick={() => dispatch({ type: 'incremented_age' })}>
        Increment age
      </button>
      <p>Hello! You are {state.age}.</p>
    </>
  );
}
```

`useReducer` is very similar to `useState`, but it moves state update logic out of event handlers and into a single reducer function.

---

### Writing the reducer function and TypeScript types

When using TypeScript, define clear types or interfaces for your `State` and `Action`.

```ts
interface State {
  name: string;
  age: number;
}

type Action = 
  | { type: 'incremented_age' }
  | { type: 'changed_name'; nextName: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'incremented_age': {
      return {
        ...state,
        age: state.age + 1
      };
    }
    case 'changed_name': {
      return {
        ...state,
        name: action.nextName
      };
    }
    default: {
      throw Error('Unknown action: ' + (action as Action).type);
    }
  }
}
```

> **Common Pitfall:** 
> State is read-only. Never modify objects or arrays in state directly:
> ```ts
> // 🚩 Wrong: mutating state directly
> state.age = state.age + 1;
> return state;
> ```
> Instead, always return a new object:
> ```ts
> // ✅ Correct: return a new object using spread syntax
> return {
>   ...state,
>   age: state.age + 1
> };
> ```

---

## Examples

### Form with an object state

```ts
import { useReducer, ChangeEvent } from 'react';

interface State {
  name: string;
  age: number;
}

type Action = 
  | { type: 'incremented_age' }
  | { type: 'changed_name'; nextName: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'incremented_age':
      return { ...state, age: state.age + 1 };
    case 'changed_name':
      return { ...state, name: action.nextName };
    default:
      throw Error('Unknown action');
  }
}

export default function Form() {
  const [state, dispatch] = useReducer(reducer, { name: 'Taylor', age: 42 });

  function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
    dispatch({
      type: 'changed_name',
      nextName: e.target.value
    });
  }

  return (
    <>
      <input
        value={state.name}
        onChange={handleInputChange}
      />
      <button onClick={() => dispatch({ type: 'incremented_age' })}>
        Increment age
      </button>
      <p>Hello, {state.name}. You are {state.age}.</p>
    </>
  );
}
```

### Todo list with an array state

```ts
import { useReducer, useState } from 'react';

interface Task {
  id: number;
  text: string;
  done: boolean;
}

type Action =
  | { type: 'added'; id: number; text: string }
  | { type: 'changed'; task: Task }
  | { type: 'deleted'; id: number };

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
      throw Error('Unknown action');
    }
  }
}

let nextId = 3;
const initialTasks: Task[] = [
  { id: 0, text: 'Visit Kafka Museum', done: true },
  { id: 1, text: 'Watch a puppet show', done: false },
  { id: 2, text: 'Lennon Wall pic', done: false }
];

export default function TaskApp() {
  const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);
  const [text, setText] = useState('');

  return (
    <>
      <h1>Prague itinerary</h1>
      <input
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="Add task"
      />
      <button onClick={() => {
        dispatch({ type: 'added', id: nextId++, text });
        setText('');
      }}>Add</button>
      <ul>
        {tasks.map(task => (
          <li key={task.id}>
            <input
              type="checkbox"
              checked={task.done}
              onChange={e => dispatch({
                type: 'changed',
                task: { ...task, done: e.target.checked }
              })}
            />
            {task.text}
            <button onClick={() => dispatch({ type: 'deleted', id: task.id })}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
```

---

### Avoiding recreating initial state

If your initial state requires expensive calculations, pass an initializer function as the third argument to `useReducer`.

```ts
import { useReducer } from 'react';

interface State {
  draft: string;
  todos: { id: number; text: string }[];
}

type Action = 
  | { type: 'changed_draft'; nextDraft: string }
  | { type: 'added_todo' };

function createInitialState(username: string): State {
  const initialTodos = [];
  for (let i = 0; i < 50; i++) {
    initialTodos.push({
      id: i,
      text: username + "'s task #" + (i + 1)
    });
  }
  return { draft: '', todos: initialTodos };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'changed_draft':
      return { ...state, draft: action.nextDraft };
    case 'added_todo':
      return {
        draft: '',
        todos: [{ id: state.todos.length, text: state.draft }, ...state.todos]
      };
    default:
      throw Error('Unknown action');
  }
}

export default function TodoList({ username }: { username: string }) {
  // Pass createInitialState as the third argument so it only runs once
  const [state, dispatch] = useReducer(reducer, username, createInitialState);

  return (
    <>
      <input
        value={state.draft}
        onChange={e => dispatch({ type: 'changed_draft', nextDraft: e.target.value })}
      />
      <button onClick={() => dispatch({ type: 'added_todo' })}>Add</button>
      <ul>
        {state.todos.map(item => (
          <li key={item.id}>{item.text}</li>
        ))}
      </ul>
    </>
  );
}
```

---

## Troubleshooting

### I dispatched an action, but logging gives me the old state
Calling `dispatch` does not change the state variable in your currently running code. State acts like a snapshot. Updating state requests a new render with the new value, but does not affect the JavaScript variable in the current event handler.

### The screen does not update after dispatching
React ignores updates if the next state is equal to the previous state (`Object.is`). This usually happens when you mutate an object or array in place instead of returning a new copy. Always return a brand-new object or array.

### Getting error: "Too many re-renders"
This usually happens when you dispatch an action **unconditionally during render**, creating an infinite loop. Make sure your `dispatch` calls are placed inside event handlers or hooks, not directly inside the component body:
```ts
// 🚩 Wrong: calls dispatch during render
<button onClick={handleClick()}>Click me</button>

// ✅ Correct: passes the handler function
<button onClick={handleClick}>Click me</button>
```

## Key Takeaways
- Use `useReducer` when you have complex state logic involving multiple sub-values or when the next state depends on the previous one.
- Always keep reducer functions pure and avoid mutating state directly.
- Use TypeScript interfaces or types for your `State` and `Action` to catch bugs early.
