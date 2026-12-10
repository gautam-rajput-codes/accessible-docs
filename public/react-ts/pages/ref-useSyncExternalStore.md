# useSyncExternalStore

> **In this page:**
> - Learn how `useSyncExternalStore` connects React components to external data stores or browser APIs.
> - See how to manage subscriptions, snapshots, and custom hooks.
> - Handle server-side rendering and troubleshoot common caching or re-subscription errors.

`useSyncExternalStore` is a React Hook that lets you subscribe to an external store.

```tsx
const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)
```

---

## Reference

### `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot?)`

Call `useSyncExternalStore` at the top level of your component to read a value from an external data store.

```tsx
import { useSyncExternalStore } from 'react';
import { todosStore } from './todoStore.js';

function TodosApp() {
  const todos = useSyncExternalStore(todosStore.subscribe, todosStore.getSnapshot);
  // ...
}
```

It returns the snapshot of the data in the store. You need to pass two functions as arguments:

1. The `subscribe` function should subscribe to the store and return a function that unsubscribes.
2. The `getSnapshot` function should read a snapshot of the data from the store.

[See more examples below.](#usage)

#### Parameters

* `subscribe`: A function that takes a single `callback` argument and subscribes it to the store. When the store changes, it should invoke the provided `callback`. This causes React to re-call `getSnapshot` and re-render the component if needed. The `subscribe` function must return a function that cleans up the subscription.

* `getSnapshot`: A function that returns a snapshot of the data needed by the component. While the store has not changed, repeated calls to `getSnapshot` must return the same value. If the store changes and the returned value is different (compared by `Object.is`), React re-renders the component.

* **optional** `getServerSnapshot`: A function that returns the initial snapshot of the store data. It is used only during server rendering and during hydration of server-rendered content on the client. The server snapshot must match between client and server. If you omit this argument, rendering on the server throws an error.

#### Returns

The current snapshot of the store for your rendering logic.

#### Caveats

* The store snapshot returned by `getSnapshot` must be immutable. If your store has mutable data, return a new immutable snapshot when data changes, or return the cached last snapshot otherwise.
* If a different `subscribe` function is passed during re-render, React re-subscribes to the store using the new function. Declare `subscribe` outside the component to prevent this.
* If the store is mutated during a non-blocking Transition update, React falls back to a blocking update. It calls `getSnapshot` a second time before applying DOM changes. If the value differs, React restarts the update from scratch.
* Suspending a render based on a store value returned by `useSyncExternalStore` is not recommended. External store mutations cannot be marked as non-blocking transitions, so they trigger the nearest Suspense fallback and replace already-rendered content with a loading spinner.

---

## Usage

### Subscribing to an external store

Most React components read data from props, state, and context. However, sometimes a component needs data from an external store that changes over time, such as:

* Third-party state management libraries.
* Browser APIs that expose mutable values and change events.

Call `useSyncExternalStore` at the top level of your component to read from an external data store.

```tsx
import { useSyncExternalStore } from 'react';
import { todosStore } from './todoStore.js';

function TodosApp() {
  const todos = useSyncExternalStore(todosStore.subscribe, todosStore.getSnapshot);
  // ...
}
```

It returns the snapshot of data in the store. You provide two functions:

1. The `subscribe` function subscribes to the store and returns an unsubscribe cleanup function.
2. The `getSnapshot` function reads the current snapshot of data.

React uses these functions to keep your component subscribed and re-render it when data changes.

Here is an example where `todosStore` is an external store outside of React, and `TodosApp` connects to it:

```tsx
import { useSyncExternalStore } from 'react';
import { todosStore } from './todoStore.js';

export default function TodosApp() {
  const todos = useSyncExternalStore(todosStore.subscribe, todosStore.getSnapshot);
  return (
    <>
      <button onClick={() => todosStore.addTodo()}>Add todo</button>
      <hr />
      <ul>
        {todos.map(todo => (
          <li key={todo.id}>{todo.text}</li>
        ))}
      </ul>
    </>
  );
}
```

```tsx
let nextId = 0;
let todos = [{ id: nextId++, text: 'Todo #1' }];
let listeners: (() => void)[] = [];

export const todosStore = {
  addTodo() {
    todos = [...todos, { id: nextId++, text: 'Todo #' + nextId }]
    emitChange();
  },
  subscribe(listener: () => void) {
    listeners = [...listeners, listener];
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  },
  getSnapshot() {
    return todos;
  }
};

function emitChange() {
  for (let listener of listeners) {
    listener();
  }
}
```

> **Note:** When possible, we recommend using built-in React state with `useState` and `useReducer` instead. `useSyncExternalStore` is mainly useful for integrating with existing non-React code.

---

### Subscribing to a browser API

You can also use `useSyncExternalStore` to subscribe to browser values that change over time, such as network connection status (`navigator.onLine`).

```tsx
import { useSyncExternalStore } from 'react';

function ChatIndicator() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot);
  // ...
}

function getSnapshot() {
  return navigator.onLine;
}

function subscribe(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}
```

---

### Extracting the logic to a custom Hook

Usually, you wrap `useSyncExternalStore` inside your own custom Hook so multiple components can share the same store logic.

```tsx
import { useSyncExternalStore } from 'react';

export function useOnlineStatus() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot);
  return isOnline;
}

function getSnapshot() {
  return navigator.onLine;
}

function subscribe(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}
```

Now different components can use `useOnlineStatus()` cleanly:

```tsx
import { useOnlineStatus } from './useOnlineStatus.js';

function StatusBar() {
  const isOnline = useOnlineStatus();
  return <h1>{isOnline ? '✅ Online' : '❌ Disconnected'}</h1>;
}
```

---

### Adding support for server rendering

If your React app uses server rendering, components run outside the browser to generate initial HTML. To support this, pass `getServerSnapshot` as the third argument:

```tsx
import { useSyncExternalStore } from 'react';

export function useOnlineStatus() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return isOnline;
}

function getSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true; // Always show "Online" for server-rendered HTML
}

function subscribe(callback: () => void) {
  // ...
}
```

`getServerSnapshot` runs on the server during HTML generation and on the client during hydration.

> **Note:** Make sure `getServerSnapshot` returns the exact same data on the initial client render as it did on the server.

---

## Troubleshooting

### Error: "The result of `getSnapshot` should be cached"

This error happens when `getSnapshot` returns a brand new object every time it is called, causing an infinite re-render loop:

```tsx
function getSnapshot() {
  // 🔴 Do not return a new object every time
  return {
    todos: myStore.todos
  };
}
```

To fix this, return immutable data directly or cache the snapshot object so it only changes when store data actually changes:

```tsx
function getSnapshot() {
  // ✅ Return immutable data directly
  return myStore.todos;
}
```

---

### My `subscribe` function gets called after every re-render

If `subscribe` is defined inside your component, its reference changes on every re-render, causing React to resubscribe repeatedly:

```tsx
function ChatIndicator() {
  // 🚩 New function on every re-render
  function subscribe() {
    // ...
  }

  const isOnline = useSyncExternalStore(subscribe, getSnapshot);
}
```

To fix this, move `subscribe` outside the component or wrap it in `useCallback`:

```tsx
// ✅ Declared outside component
function subscribe() {
  // ...
}

function ChatIndicator() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot);
}
```
