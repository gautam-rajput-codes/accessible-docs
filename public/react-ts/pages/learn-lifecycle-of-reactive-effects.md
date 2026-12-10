# Lifecycle of Reactive Effects

> **In this page:**
> - How an Effect's lifecycle differs from a component's lifecycle
> - Why and when your Effect needs to re-synchronize
> - How dependencies and reactive values work with the linter

## The lifecycle of an Effect

Every React component goes through the same lifecycle:
- A component **mounts** when it is added to the screen.
- A component **updates** when it receives new props or state.
- A component **unmounts** when it is removed from the screen.

This is a good way to think about components, but **not** about Effects. Instead, think about each Effect independently. An Effect describes how to synchronize an external system to the current props and state.

Consider this Effect connecting to a chat server:

```tsx
const serverUrl = 'https://localhost:1234';

function ChatRoom({ roomId }: { roomId: string }) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => {
      connection.disconnect();
    };
  }, [roomId]);
  // ...
}
```

Your Effect's body specifies how to **start synchronizing:**

```tsx
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
```

The cleanup function specifies how to **stop synchronizing:**

```tsx
    return () => {
      connection.disconnect();
    };
```

React may start and stop synchronizing multiple times while the component remains mounted if your dependencies change.

> **Note:** Some Effects do not return a cleanup function. If you don't return one, React behaves as if you returned an empty cleanup function.

### Why synchronization may need to happen more than once

Imagine your `ChatRoom` component receives a `roomId` prop. Initially, the user picks `"general"`. React runs your Effect to connect to the `"general"` room.

Later, the user picks `"travel"`. The `roomId` prop changes, so your Effect needs to:
1. Stop synchronizing with the old `roomId` (disconnect from `"general"`).
2. Start synchronizing with the new `roomId` (connect to `"travel"`).

### How React re-synchronizes your Effect

To stop synchronizing, React calls the cleanup function for the old room (`"general"`). Then React runs your Effect again with the new prop (`"travel"`) to start synchronizing. Every time your component re-renders with a different dependency, your Effect re-synchronizes.

### Thinking from the Effect's perspective

Instead of thinking about mounting, updating, and unmounting, focus on a single start/stop cycle. Describe how to start synchronization and how to stop it. React handles the rest.

### How React verifies that your Effect can re-synchronize

Here is a live example:

```tsx
import { useState, useEffect } from 'react';
import { createConnection } from './chat.js';

const serverUrl = 'https://localhost:1234';

function ChatRoom({ roomId }: { roomId: string }) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]);
  return <h1>Welcome to the {roomId} room!</h1>;
}

export default function App() {
  const [roomId, setRoomId] = useState('general');
  const [show, setShow] = useState(false);
  return (
    <>
      <label>
        Choose the chat room:{' '}
        <select
          value={roomId}
          onChange={e => setRoomId(e.target.value)}
        >
          <option value="general">general</option>
          <option value="travel">travel</option>
          <option value="music">music</option>
        </select>
      </label>
      <button onClick={() => setShow(!show)}>
        {show ? 'Close chat' : 'Open chat'}
      </button>
      {show && <hr />}
      {show && <ChatRoom roomId={roomId} />}
    </>
  );
}
```

In development, React always remounts each component once to verify that your Effect can re-synchronize properly.

### Each Effect represents a separate synchronization process

Do not combine unrelated logic into a single Effect just because they happen at the same time. Write separate Effects for separate synchronization processes.

## Effects "react" to reactive values

Props, state, and other values declared inside the component are **reactive**. They can change on re-render and participate in the React data flow. Reactive values must be included in your Effect's dependencies.

### What an Effect with empty dependencies means

If your Effect uses no reactive values, its dependency array can be empty (`[]`). This means the Effect connects when the component mounts and disconnects when it unmounts.

### All variables declared in the component body are reactive

Any value calculated during rendering can change on re-render. Therefore, all component body variables used in an Effect must be in its dependency list.

> **Deep Dive:** Can global or mutable values be dependencies?
> 
> Mutable values (like `location.pathname`, `ref.current`, or global variables) are not reactive. Changing them does not trigger a re-render, so React cannot know to re-synchronize your Effect when they change.

### React verifies that you specified every reactive value as a dependency

The React linter checks that every reactive value used inside your Effect is declared in its dependency array. If you miss any, the linter reports an error to prevent stale values and bugs.

> **Common Pitfall:** Never suppress the linter with `eslint-disable-next-line react-hooks/exhaustive-deps`. If the linter suggests a dependency, update your code so the value is non-reactive or properly included in the dependencies.

## Key Takeaways

- Components can mount, update, and unmount.
- Each Effect has a separate lifecycle from the component.
- Each Effect describes a separate synchronization process that can *start* and *stop*.
- Think from each individual Effect's perspective rather than the component's lifecycle.
- Values declared inside the component body are reactive and can change over time.
- Reactive values must be included in the Effect's dependency array.
- The linter verifies that all reactive values used inside the Effect are specified as dependencies.

## Practice

### Fix reconnecting on every keystroke

Fix the component so typing into the input box does not cause the chat to reconnect:

```tsx
import { useState, useEffect } from 'react';
import { createConnection } from './chat.js';

const serverUrl = 'https://localhost:1234';

function ChatRoom({ roomId }: { roomId: string }) {
  const [message, setMessage] = useState('');

  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]);

  return (
    <>
      <h1>Welcome to the {roomId} room!</h1>
      <input
        value={message}
        onChange={e => setMessage(e.target.value)}
      />
    </>
  );
}
```
