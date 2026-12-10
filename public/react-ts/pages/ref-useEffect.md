# useEffect

> **In this page:**
> - Learn how to use `useEffect` to synchronize your React components with external systems (such as chat servers, browser events, and animations).
> - Understand setup functions, cleanup functions, and dependency arrays.
> - Explore best practices, custom Hooks, and common pitfalls.

`useEffect` is a React Hook that lets you synchronize a component with an external system.

```tsx
useEffect(setup, dependencies?)
```

## Reference

### `useEffect(setup, dependencies?)`

Call `useEffect` at the top level of your component to declare an Effect:

```tsx
import { useState, useEffect } from 'react';
import { createConnection } from './chat.js';

function ChatRoom({ roomId }: { roomId: string }) {
  const [serverUrl, setServerUrl] = useState('https://localhost:1234');

  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => {
      connection.disconnect();
    };
  }, [serverUrl, roomId]);
  // ...
}
```

[See more examples below.](#usage)

#### Parameters

* `setup`: A function containing your Effect's logic. It can optionally return a *cleanup* function. When your component is added to the DOM, React runs your setup function. After every re-render where dependencies have changed, React first runs your cleanup function with the old values, then runs your setup function with the new values. When your component is removed from the DOM, React runs your cleanup function one last time.

* **optional** `dependencies`: A list of all reactive values referenced inside the `setup` code. Reactive values include props, state, and all variables and functions declared directly inside your component body. React compares each dependency with its previous value using `Object.is`. If you omit this argument, your Effect re-runs after every re-render of the component.

#### Returns

`useEffect` returns `undefined`.

#### Caveats

* `useEffect` is a Hook, so you can only call it **at the top level of your component** or inside your own custom Hooks. You cannot call it inside loops or conditions.
* If you are **not trying to synchronize with an external system**, you probably do not need an Effect.
* In development mode, React runs one extra development-only setup and cleanup cycle before the first real setup to test your cleanup logic.
* If some dependencies are objects or functions defined inside the component, they can cause the Effect to re-run too often.

---

## Usage

### Connecting to an external system

Some components need to stay connected to the network, browser APIs, or third-party libraries while displayed on the page. These systems are outside React's control, so they are called *external systems*.

To connect your component to an external system, call `useEffect` at the top level of your component:

```tsx
import { useState, useEffect } from 'react';
import { createConnection } from './chat.js';

function ChatRoom({ roomId }: { roomId: string }) {
  const [serverUrl, setServerUrl] = useState('https://localhost:1234');

  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => {
      connection.disconnect();
    };
  }, [serverUrl, roomId]);
  // ...
}
```

You pass two arguments to `useEffect`:
1. A **setup function** that connects to the system and optionally returns a cleanup function.
2. A **dependency list** containing every value from your component used inside the setup and cleanup functions.

> **Note:**
> An Effect keeps your component synchronized with an external system, such as:
> - A timer managed with `setInterval()` and `clearInterval()`.
> - An event subscription using `window.addEventListener()` and `window.removeEventListener()`.
> - A third-party animation library.
> 
> If you are not connecting to an external system, you probably do not need an Effect.

### Examples of Connecting to an External System

#### Connecting to a chat server

```tsx
import { useState, useEffect } from 'react';
import { createConnection } from './chat.js';

function ChatRoom({ roomId }: { roomId: string }) {
  const [serverUrl, setServerUrl] = useState('https://localhost:1234');

  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => {
      connection.disconnect();
    };
  }, [roomId, serverUrl]);

  return (
    <>
      <label>
        Server URL:{' '}
        <input
          value={serverUrl}
          onChange={e => setServerUrl(e.target.value)}
        />
      </label>
      <h1>Welcome to the {roomId} room!</h1>
    </>
  );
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

```ts src/chat.js
export function createConnection(serverUrl: string, roomId: string) {
  return {
    connect() {
      console.log('✅ Connecting to "' + roomId + '" room at ' + serverUrl + '...');
    },
    disconnect() {
      console.log('❌ Disconnected from "' + roomId + '" room at ' + serverUrl);
    }
  };
}
```

#### Listening to a global browser event

```tsx
import { useState, useEffect } from 'react';

export default function App() {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    function handleMove(e: PointerEvent) {
      setPosition({ x: e.clientX, y: e.clientY });
    }
    window.addEventListener('pointermove', handleMove);
    return () => {
      window.removeEventListener('pointermove', handleMove);
    };
  }, []);

  return (
    <div style={{
      position: 'absolute',
      backgroundColor: 'pink',
      borderRadius: '50%',
      opacity: 0.6,
      transform: `translate(${position.x}px, ${position.y}px)`,
      pointerEvents: 'none',
      left: -20,
      top: -20,
      width: 40,
      height: 40,
    }} />
  );
}
```

---

## Wrapping Effects in Custom Hooks

Effects are an escape hatch. You use them when you need to step outside React. If you often write Effects, consider extracting custom Hooks for common behaviors.

```tsx
import { useEffect } from 'react';
import { createConnection } from './chat.js';

interface UseChatRoomProps {
  serverUrl: string;
  roomId: string;
}

export function useChatRoom({ serverUrl, roomId }: UseChatRoomProps) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => {
      connection.disconnect();
    };
  }, [roomId, serverUrl]);
}
```

You can then use this custom Hook in any component cleanly and declaratively.

---

## Key Takeaways

- `useEffect` synchronizes your component with an external system.
- It takes a setup function (which can return a cleanup function) and a dependency array.
- React runs setup when mounting (and when dependencies change after cleanup), and runs cleanup when unmounting or before re-running setup.
- Only use Effects when interacting with non-React systems or browser APIs; avoid using them for data transformation during render.
- Extract complex Effect logic into custom Hooks to keep components clean and readable.
