# Synchronizing with Effects

> **In this page:**
> - What Effects are and how they differ from event handlers.
> - How to write an Effect with dependencies and cleanup.
> - How to handle development mode and common synchronization patterns.

> **Introduction:**
> Some components need to talk to outside systems. For example, you might want to control a non-React video player, connect to a chat server, or send analytics when a component appears. *Effects* let you run code after rendering to synchronize your component with systems outside of React.

## What are Effects and how are they different from events?

Before learning Effects, you should know two types of logic in React components:

- **Rendering code**: Lives at the top level of your component. It takes props and state, transforms them, and returns JSX. Rendering code must be pure—like a math formula, it should only calculate the result without side effects.
- **Event handlers**: Nested functions that *do* things when triggered by a user action (like clicking a button or typing). They change program state or submit data.

Sometimes, rendering and events are not enough. For example, a `ChatRoom` component needs to connect to a chat server whenever it is visible. Connecting to a server is a side effect, but there is no single user click that triggers it.

> **Key Difference:**
> **Effects let you run side effects caused by rendering itself, rather than by a specific user interaction.** Events happen because a user clicked a button. Effects happen because the component appeared on the screen.

> **Note:**
> In React documentation, capitalized "Effect" refers to a side effect caused by rendering (`useEffect`). The general programming term is lowercase "side effect".

## You might not need an Effect

Don't rush to add Effects to your components. Effects are meant for stepping outside React to synchronize with external systems (browser APIs, network, widgets). If your Effect only updates state based on other state, you probably do not need an Effect.

## How to write an Effect

To write an Effect, follow these three steps:

1. **Declare an Effect**: By default, your Effect runs after every render.
2. **Specify dependencies**: Most Effects should only re-run when needed, rather than after every render.
3. **Add cleanup if needed**: Some Effects need to undo or stop what they did (like disconnecting from a server or cancelling a fetch).

Let's examine each step in detail.

### Step 1: Declare an Effect

First, import `useEffect` from React:

```ts
import { useEffect } from 'react';
```

Call it at the top level of your component:

```tsx
function MyComponent() {
  useEffect(() => {
    // Code here runs after every render
  });
  return <div />;
}
```

`useEffect` delays a piece of code from running until the render is finished and shown on the screen.

Consider a `VideoPlayer` component that receives an `isPlaying` boolean prop:

```tsx
function VideoPlayer({ src, isPlaying }: { src: string; isPlaying: boolean }) {
  return <video src={src} />;
}
```

The browser `<video>` tag does not have an `isPlaying` prop. You must manually call `.play()` or `.pause()` on the DOM element to control playback. 

If you try to call `play()` or `pause()` during rendering, it will fail because rendering must be pure:

```tsx
import { useState, useRef, useEffect } from 'react';

function VideoPlayer({ src, isPlaying }: { src: string; isPlaying: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  if (isPlaying) {
    ref.current?.play(); // Error: Cannot call during render!
  } else {
    ref.current?.pause();
  }

  return <video ref={ref} src={src} loop playsInline />;
}
```

The solution is to wrap the DOM update in an Effect:

```tsx
import { useEffect, useRef } from 'react';

function VideoPlayer({ src, isPlaying }: { src: string; isPlaying: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isPlaying) {
      ref.current?.play();
    } else {
      ref.current?.pause();
    }
  });

  return <video ref={ref} src={src} loop playsInline />;
}
```

By wrapping the DOM update in an Effect, React updates the screen first, and then runs your Effect to keep the video player synchronized.

> **Common Pitfall:**
> By default, Effects run after *every* render. Setting state inside an Effect without dependencies creates an **infinite loop**:
> ```tsx
> const [count, setCount] = useState(0);
> useEffect(() => {
>   setCount(count + 1); // Triggers re-render -> Effect runs again -> Infinite loop!
> });
> ```

### Step 2: Specify the Effect dependencies

Running an Effect after every render can be slow or incorrect. You can tell React to skip re-running an Effect by providing an array of **dependencies** as the second argument:

```tsx
useEffect(() => {
  if (isPlaying) {
    ref.current?.play();
  } else {
    ref.current?.pause();
  }
}, [isPlaying]); // Only re-run if isPlaying changes
```

React compares dependency values using `Object.is`. If all dependencies are the same as the previous render, React skips the Effect.

> **Deep Dive: Why omit refs from dependencies?**
> `useRef` returns a stable object identity that never changes across renders. Therefore, you do not need to include `ref` in the dependency array. State setter functions from `useState` are also stable and can be omitted.

### Step 3: Add cleanup if needed

Some Effects need to clean up after themselves when a component unmounts or re-renders. For example, connecting to a chat server requires disconnecting when the component leaves the screen:

```tsx
useEffect(() => {
  const connection = createConnection();
  connection.connect();
  
  return () => {
    connection.disconnect();
  };
}, []);
```

When you return a cleanup function, React runs it before the Effect runs again and when the component unmounts.

> **Note on Development Mode:**
> In development, React mounts components twice to stress-test your code and ensure cleanup functions work properly. You might see connect -> disconnect -> connect logs in development. In production, it connects only once.

---

## Common Effect Patterns

### 1. Controlling non-React widgets
For widget libraries or browser APIs like `<dialog>`, use cleanup to close or reset when necessary:
```tsx
useEffect(() => {
  const dialog = dialogRef.current;
  dialog?.showModal();
  return () => dialog?.close();
}, []);
```

### 2. Subscribing to events
If your Effect adds an event listener, remove it in the cleanup:
```tsx
useEffect(() => {
  function handleScroll() {
    console.log(window.scrollX, window.scrollY);
  }
  window.addEventListener('scroll', handleScroll);
  return () => window.removeEventListener('scroll', handleScroll);
}, []);
```

### 3. Fetching data
When fetching data inside an Effect, use an `ignore` flag to prevent race conditions:
```tsx
useEffect(() => {
  let ignore = false;

  async function loadData() {
    const result = await fetchTodos(userId);
    if (!ignore) {
      setTodos(result);
    }
  }

  loadData();

  return () => {
    ignore = true;
  };
}, [userId]);
```

---

## Key Takeaways

- Effects let you synchronize a component with external systems (network, browser APIs, third-party libraries).
- By default, Effects run after every render.
- Use dependency arrays to control when an Effect runs.
- Return a cleanup function if your Effect starts a subscription, connection, or timer that needs stopping.
- In development, React runs setup and cleanup twice to help you spot missing cleanup logic.

---

## Practice

### 1. Focus a field on mount
Make `MyInput` automatically focus when it appears on screen using an Effect:

```tsx
import { useEffect, useRef } from 'react';

export default function MyInput({ value, onChange }: { value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return <input ref={ref} value={value} onChange={onChange} />;
}
```

### 2. Fix an interval cleanup
Ensure intervals are properly cleared to prevent duplicate ticking:

```tsx
import { useState, useEffect } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCount(c => c + 1);
    }, 1000);

    return () => clearInterval(intervalId);
  }, []);

  return <h1>{count}</h1>;
}
```
