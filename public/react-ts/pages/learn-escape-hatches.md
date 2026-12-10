# Escape Hatches

> **In this page:**
> - How to use refs to remember values without re-rendering your components.
> - How to use Effects to synchronize your React code with external systems.
> - How to create custom Hooks to share and reuse logic across components.

Some of your components may need to control and connect with systems outside of React. For example, you might need to focus a form input using browser APIs, play a video player, or listen to messages from a server. 

In this chapter, you will learn **escape hatches**. These features let you step outside standard React data flow when you need to connect to external systems. 

Most of your application code should not need these features. Use them only when necessary.

---

## Referencing Values with Refs

When you want a component to remember some information without triggering a re-render, use a **ref**:

```ts
const ref = useRef<number>(0);
```

Like state, refs are kept by React between re-renders. However, updating state causes your component to re-render. Changing a ref does **not** cause a re-render. You can read or update the ref's value using its `.current` property.

```tsx
import { useRef } from 'react';

export default function Counter() {
  const ref = useRef<number>(0);

  function handleClick() {
    ref.current = ref.current + 1;
    alert('You clicked ' + ref.current + ' times!');
  }

  return (
    <button onClick={handleClick}>
      Click me!
    </button>
  );
}
```

> **Note:** Think of a ref as a secret pocket in your component that React does not watch or track. You can use refs to store timer IDs, DOM elements, or other data that does not affect what appears on the screen.

> **Deep Dive:** Read [Referencing Values with Refs](/learn/referencing-values-with-refs) to learn more about refs.

---

## Manipulating the DOM with Refs

React updates the DOM automatically to match your render output. Most of the time, you do not need to touch the DOM directly. 

However, you sometimes need access to DOM elements managed by React—such as to focus an input, scroll to an element, or measure its size. You can do this by attaching a ref to a DOM node.

```tsx
import { useRef } from 'react';

export default function Form() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleClick() {
    inputRef.current?.focus();
  }

  return (
    <>
      <input ref={inputRef} />
      <button onClick={handleClick}>
        Focus the input
      </button>
    </>
  );
}
```

> **Deep Dive:** Read [Manipulating the DOM with Refs](/learn/manipulating-the-dom-with-refs) to learn how to access DOM elements safely.

---

## Synchronizing with Effects

Some components need to talk to external systems. For example, you might want to control a non-React video player, connect to a chat server, or send analytics logs. 

An **Effect** lets you run code *after* rendering to synchronize your component with an external system.

Here is how you can synchronize a video player component with an `isPlaying` prop:

```tsx
import { useState, useRef, useEffect } from 'react';

interface VideoPlayerProps {
  src: string;
  isPlaying: boolean;
}

function VideoPlayer({ src, isPlaying }: VideoPlayerProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isPlaying) {
      ref.current?.play();
    } else {
      ref.current?.pause();
    }
  }, [isPlaying]);

  return <video ref={ref} src={src} loop playsInline />;
}

export default function App() {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  return (
    <>
      <button onClick={() => setIsPlaying(!isPlaying)}>
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <VideoPlayer
        isPlaying={isPlaying}
        src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
      />
    </>
  );
}
```

### Cleanup Functions

Many Effects need to clean up after themselves. For example, if your Effect opens a connection to a server, it should return a **cleanup function** so React can disconnect when the component leaves the screen:

```tsx
import { useEffect } from 'react';
import { createConnection } from './chat.js';

export default function ChatRoom() {
  useEffect(() => {
    const connection = createConnection();
    connection.connect();
    
    return () => {
      connection.disconnect();
    };
  }, []);

  return <h1>Welcome to the chat!</h1>;
}
```

> **Common Pitfall:** In development mode, React runs and cleans up your Effects an extra time to verify that your cleanup function works correctly.

> **Deep Dive:** Read [Synchronizing with Effects](/learn/synchronizing-with-effects) to learn more about Effects.

---

## You Might Not Need an Effect

Effects are an escape hatch. If you do not need to connect to an external system, you probably do not need an Effect. 

Removing unnecessary Effects makes your code easier to read, faster, and less prone to bugs.

### Common cases where you don't need Effects:
1. **Transforming data for rendering:** You do not need an Effect to update state based on other state. Calculate values directly during rendering.
2. **Handling user events:** Use event handlers when users perform specific actions.

> **Deep Dive:** Read [You Might Not Need an Effect](/learn/you-might-not-need-an-effect) to learn how to simplify your components.

---

## Lifecycle of Reactive Effects

Effects have a different lifecycle than components. Components mount, update, and unmount. Effects simply start synchronizing and later stop synchronizing. 

If your Effect depends on reactive values (like props or state) that change over time, your Effect will re-synchronize:

```tsx
import { useState, useEffect } from 'react';
import { createConnection } from './chat.js';

const serverUrl = 'https://localhost:1234';

interface ChatRoomProps {
  roomId: string;
}

function ChatRoom({ roomId }: ChatRoomProps) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    
    return () => {
      connection.disconnect();
    };
  }, [roomId]);

  return <h1>Welcome to the {roomId} room!</h1>;
}
```

> **Deep Dive:** Read [Lifecycle of Reactive Effects](/learn/lifecycle-of-reactive-effects) to understand how Effect lifecycles work.

---

## Separating Events from Effects

Event handlers only run when a user performs an interaction. Effects, however, re-run whenever any of their reactive dependencies change. 

Sometimes you want a mix of both: an Effect that only runs when certain values change, but reads other values without re-running. You can do this by moving non-reactive logic into an **Effect Event**.

> **Deep Dive:** Read [Separating Events from Effects](/learn/separating-events-from-effects) to learn how to control when code runs.

---

## Removing Effect Dependencies

The React linter checks that your Effect includes every reactive value it reads in its dependency array. 

If your Effect runs too often or causes infinite loops, do not just delete dependencies from the array. Instead, fix the code around them so those values are no longer needed inside the Effect.

> **Deep Dive:** Read [Removing Effect Dependencies](/learn/removing-effect-dependencies) to learn how to optimize your Effect dependencies.

---

## Reusing Logic with Custom Hooks

You can combine built-in hooks like `useState` and `useEffect` to create your own **custom Hooks**. Custom Hooks let you extract and share component logic across your application.

```tsx
import { useState, useEffect } from 'react';

export function usePointerPosition() {
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    function handleMove(e: PointerEvent) {
      setPosition({ x: e.clientX, y: e.clientY });
    }

    window.addEventListener('pointermove', handleMove);
    return () => window.removeEventListener('pointermove', handleMove);
  }, []);

  return position;
}
```

> **Deep Dive:** Read [Reusing Logic with Custom Hooks](/learn/reusing-logic-with-custom-hooks) to learn how to write your own custom Hooks.

---

## What's Next?

Head over to [Referencing Values with Refs](/learn/referencing-values-with-refs) to start reading this chapter in detail!
