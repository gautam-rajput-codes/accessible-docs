# Reusing Logic with Custom Hooks

> **In this page:**
> - Learn what custom Hooks are and how to write your own.
> - Discover how to share logic cleanly between components without sharing state itself.
> - Follow best practices for naming, structuring, and migrating custom Hooks.

React provides built-in Hooks like `useState`, `useContext`, and `useEffect`. Sometimes you need a Hook for a specific task that React does not provide out of the box—such as checking if the user is online, tracking window size, or connecting to a chat room. You can build your own custom Hooks for your application's needs.

---

## Custom Hooks: Sharing Logic Between Components

Imagine building an app that warns the user if their network connection drops. You need two things in your component:
1. A state variable that tracks whether the network is online.
2. An Effect that listens to browser `online` and `offline` events to update that state.

Here is how you might write this in a `StatusBar` component:

```js
import { useState, useEffect } from 'react';

export default function StatusBar() {
  const [isOnline, setIsOnline] = useState(true);
  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
    }
    function handleOffline() {
      setIsOnline(false);
    }
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return <h1>{isOnline ? '✅ Online' : '❌ Disconnected'}</h1>;
}
```

Now imagine you want to use the exact same logic in a `SaveButton` component. You want the button to disable itself and show "Reconnecting..." when the network is offline.

To start, you might copy and paste the state and Effect into `SaveButton`:

```js
import { useState, useEffect } from 'react';

export default function SaveButton() {
  const [isOnline, setIsOnline] = useState(true);
  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
    }
    function handleOffline() {
      setIsOnline(false);
    }
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  function handleSaveClick() {
    console.log('✅ Progress saved');
  }

  return (
    <button disabled={!isOnline} onClick={handleSaveClick}>
      {isOnline ? 'Save progress' : 'Reconnecting...'}
    </button>
  );
}
```

Both components work, but duplicating logic is unfortunate. Even though their visual appearance is different, you want to share the underlying logic between them.

### Extracting Your Own Custom Hook

Imagine if there was a built-in `useOnlineStatus` Hook. Both components could be simplified like this:

```js
function StatusBar() {
  const isOnline = useOnlineStatus();
  return <h1>{isOnline ? '✅ Online' : '❌ Disconnected'}</h1>;
}

function SaveButton() {
  const isOnline = useOnlineStatus();

  function handleSaveClick() {
    console.log('✅ Progress saved');
  }

  return (
    <button disabled={!isOnline} onClick={handleSaveClick}>
      {isOnline ? 'Save progress' : 'Reconnecting...'}
    </button>
  );
}
```

You can write this Hook yourself! Declare a function named `useOnlineStatus` and move the duplicated state and Effect code into it:

```js
import { useState, useEffect } from 'react';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true);
  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
    }
    function handleOffline() {
      setIsOnline(false);
    }
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  return isOnline;
}
```

At the end of the function, return `isOnline`. Now your components can call `useOnlineStatus()` to read that value.

When you extract logic into custom Hooks, you hide low-level details (like browser event listeners). Your components can express **what they want to do** rather than **how to do it**.

---

### Hook Names Always Start with `use`

React applications are built from components and Hooks. You must follow strict naming conventions:

1. **Component names must start with a capital letter** (e.g., `StatusBar`, `SaveButton`), and they must return JSX.
2. **Hook names must start with `use` followed by a capital letter** (e.g., `useState`, `useOnlineStatus`). Hooks can return any value.

This convention lets you and the React linter know where React state and Effects live. If a function name does not start with `use`, it cannot call other Hooks.

> **Note:**
> If your linter is configured for React, it enforces this naming rule. If you rename `useOnlineStatus` to `getOnlineStatus`, the linter will prevent you from calling `useState` or `useEffect` inside it.

> **Deep Dive: Should all functions called during rendering start with the use prefix?**
> No. Functions that do not call Hooks should not use the `use` prefix. For example, a helper function like `getSorted(items)` does not call Hooks, so it does not need the `use` prefix. This allows you to call regular helper functions conditionally, whereas Hooks cannot be called conditionally. Only name a function with the `use` prefix if it calls at least one Hook inside it.

---

### Custom Hooks Share Stateful Logic, Not State Itself

When two components call `useOnlineStatus()`, they do **not** share a single `isOnline` state variable. They have two completely independent state variables and Effects. They simply happen to show the same value at the same time because they synchronize with the same external browser status.

Consider a form component with two inputs:

```js
import { useState } from 'react';

export default function Form() {
  const [firstName, setFirstName] = useState('Mary');
  const [lastName, setLastName] = useState('Poppins');

  return (
    <>
      <label>
        First name:
        <input value={firstName} onChange={e => setFirstName(e.target.value)} />
      </label>
      <label>
        Last name:
        <input value={lastName} onChange={e => setLastName(e.target.value)} />
      </label>
      <p><b>Good morning, {firstName} {lastName}.</b></p>
    </>
  );
}
```

You can extract the repeating input logic into a `useFormInput` custom Hook:

```js
import { useState } from 'react';

export function useFormInput(initialValue) {
  const [value, setValue] = useState(initialValue);

  function handleChange(e) {
    setValue(e.target.value);
  }

  return {
    value,
    onChange: handleChange
  };
}
```

Then your `Form` component calls `useFormInput` twice:

```js
export default function Form() {
  const firstNameProps = useFormInput('Mary');
  const lastNameProps = useFormInput('Poppins');

  return (
    <>
      <label>
        First name:
        <input {...firstNameProps} />
      </label>
      <label>
        Last name:
        <input {...lastNameProps} />
      </label>
      <p><b>Good morning, {firstNameProps.value} {lastNameProps.value}.</b></p>
    </>
  );
}
```

> **Key Concept:**
> Custom Hooks let you share **stateful logic**, not the state itself. Each call to a custom Hook is completely independent of every other call.

---

## Passing Reactive Values Between Hooks

Custom Hooks re-run during every re-render of your component. Like components, custom Hooks must be pure. 

Because custom Hooks re-render alongside your component, they always receive the latest props and state. For example, consider a chat room connection Hook:

```js
import { useEffect } from 'react';
import { createConnection } from './chat.js';
import { showNotification } from './notifications.js';

export function useChatRoom({ serverUrl, roomId }) {
  useEffect(() => {
    const options = { serverUrl, roomId };
    const connection = createConnection(options);
    connection.connect();
    connection.on('message', (msg) => {
      showNotification('New message: ' + msg);
    });
    return () => connection.disconnect();
  }, [roomId, serverUrl]);
}
```

Your component passes the latest `roomId` and `serverUrl` to the Hook:

```js
export default function ChatRoom({ roomId }) {
  const [serverUrl, setServerUrl] = useState('https://localhost:1234');

  useChatRoom({ roomId, serverUrl });

  return (
    <>
      <label>
        Server URL:
        <input value={serverUrl} onChange={e => setServerUrl(e.target.value)} />
      </label>
      <h1>Welcome to the {roomId} room!</h1>
    </>
  );
}
```

Every time the component re-renders, it feeds updated values into the custom Hook, allowing the Effect to re-synchronize when props or state change.

### Passing Event Handlers to Custom Hooks

You can also pass event handlers into custom Hooks. For example, letting the component decide what to do when a message arrives:

```js
export default function ChatRoom({ roomId }) {
  const [serverUrl, setServerUrl] = useState('https://localhost:1234');

  useChatRoom({
    roomId,
    serverUrl,
    onReceiveMessage(msg) {
      showNotification('New message: ' + msg);
    }
  });

  // ...
}
```

Update your custom Hook to accept `onReceiveMessage`:

```js
import { useEffect, useEffectEvent } from 'react';

export function useChatRoom({ serverUrl, roomId, onReceiveMessage }) {
  const onMessage = useEffectEvent(onReceiveMessage);

  useEffect(() => {
    const options = { serverUrl, roomId };
    const connection = createConnection(options);
    connection.connect();
    connection.on('message', (msg) => {
      onMessage(msg);
    });
    return () => connection.disconnect();
  }, [roomId, serverUrl]);
}
```

Wrapping `onReceiveMessage` into an **Effect Event** (`useEffectEvent`) prevents the chat from unnecessarily reconnecting on every single re-render.

---

## When to Use Custom Hooks

You do not need to extract a custom Hook for every tiny piece of duplicated code. However, whenever you write an Effect, consider whether wrapping it in a custom Hook makes your code clearer. 

For example, if you fetch data in multiple places, you can extract a `useData` Hook:

```js
function useData(url) {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (url) {
      let ignore = false;
      fetch(url)
        .then(res => res.json())
        .then(json => {
          if (!ignore) setData(json);
        });
      return () => { ignore = true; };
    }
  }, [url]);
  return data;
}
```

Now components can fetch data with a clean, declarative call:

```js
function ShippingForm({ country }) {
  const cities = useData(`/api/cities?country=${country}`);
  const [city, setCity] = useState(null);
  const areas = useData(city ? `/api/areas?city=${city}` : null);
  // ...
}
```

> **Deep Dive: Keep Custom Hooks Focused on Concrete Use Cases**
> Choose clear, high-level names for your custom Hooks (e.g., `useData(url)`, `useChatRoom(options)`). Avoid generic "lifecycle" wrapper Hooks like `useMount(fn)` or `useEffectOnce(fn)`, as they hide linter warnings and break the React paradigm.

---

## Custom Hooks Help You Migrate to Better Patterns

Effects are an "escape hatch" when React lacks a built-in solution. When React provides better APIs (such as `useSyncExternalStore`), you can update your custom Hook internally without changing any of your components.

For example, updating `useOnlineStatus` from `useState`/`useEffect` to React's built-in `useSyncExternalStore` requires zero changes to the components that use it:

```js
import { useSyncExternalStore } from 'react';

function subscribe(callback) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

export function useOnlineStatus() {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true
  );
}
```

---

## Key Takeaways

- Custom Hooks let you share stateful logic between components.
- Custom Hook names must start with `use` followed by a capital letter.
- Custom Hooks share logic, not state itself; each call is independent.
- Hooks re-run on every re-render and must remain pure.
- Wrap event handlers passed to custom Hooks into Effect Events.
- Keep custom Hooks focused on concrete, high-level use cases rather than generic lifecycle wrappers.

---

## Practice

### Extract a `useCounter` Hook
Extract the timer counter logic from `Counter` into a custom Hook called `useCounter` inside `useCounter.js`:

```js
import { useState, useEffect } from 'react';

export function useCounter() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      setCount(c => c + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return count;
}
```

### Make the Counter Delay Configurable
Pass the `delay` value from your component into `useCounter(delay)` so the interval timing can be adjusted dynamically.

### Extract `useInterval`
Split the interval setup logic out of `useCounter` into a separate `useInterval` Hook:

```js
import { useEffect, useEffectEvent } from 'react';

export function useInterval(callback, delay) {
  const onTick = useEffectEvent(callback);
  useEffect(() => {
    const id = setInterval(onTick, delay);
    return () => clearInterval(id);
  }, [delay]);
}
```
