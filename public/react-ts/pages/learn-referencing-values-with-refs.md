# Referencing Values with Refs

> **In this page:**
> - How to add a ref to your component using `useRef`
> - How refs differ from state variables
> - When and how to use refs safely

When you want a component to remember some information, but you don't want that information to trigger new renders, you can use a **ref**.

---

## Adding a Ref to Your Component

You can add a ref to your component by importing the `useRef` Hook from React:

```ts
import { useRef } from 'react';
```

Inside your component, call `useRef` and pass the initial value you want to reference. For example, here is a ref with an initial value of `0`:

```ts
const ref = useRef<number>(0);
```

`useRef` returns an object with a `current` property:

```ts
{
  current: 0 // The value you passed to useRef
}
```

You can access or change this value using `ref.current`. 

> **Note:** Changing a ref does not trigger a re-render. This makes refs a secret pocket of data that React does not track or display on the screen.

Here is an example where a button increments `ref.current` on every click:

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

---

## Example: Building a Stopwatch

You can combine refs and state in a single component. Let's build a stopwatch. 

To show the elapsed time on the screen, we need state so the component re-renders and updates the display:

```ts
const [startTime, setStartTime] = useState<number | null>(null);
const [now, setNow] = useState<number | null>(null);
```

When the user clicks "Start", we use `setInterval` to update the current time every 10 milliseconds:

```tsx
import { useState } from 'react';

export default function Stopwatch() {
  const [startTime, setStartTime] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);

  function handleStart() {
    setStartTime(Date.now());
    setNow(Date.now());

    setInterval(() => {
      setNow(Date.now());
    }, 10);
  }

  let secondsPassed = 0;
  if (startTime != null && now != null) {
    secondsPassed = (now - startTime) / 1000;
  }

  return (
    <>
      <h1>Time passed: {secondsPassed.toFixed(3)}</h1>
      <button onClick={handleStart}>
        Start
      </button>
    </>
  );
}
```

To stop the stopwatch, we need to clear the interval using `clearInterval`. We need to store the interval ID so we can clear it later. Since the interval ID is not displayed on the screen, we can store it in a **ref**:

```tsx
import { useState, useRef } from 'react';

export default function Stopwatch() {
  const [startTime, setStartTime] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  function handleStart() {
    setStartTime(Date.now());
    setNow(Date.now());

    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
    }
    intervalRef.current = window.setInterval(() => {
      setNow(Date.now());
    }, 10);
  }

  function handleStop() {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
    }
  }

  let secondsPassed = 0;
  if (startTime != null && now != null) {
    secondsPassed = (now - startTime) / 1000;
  }

  return (
    <>
      <h1>Time passed: {secondsPassed.toFixed(3)}</h1>
      <button onClick={handleStart}>
        Start
      </button>
      <button onClick={handleStop}>
        Stop
      </button>
    </>
  );
}
```

---

## Differences Between Refs and State

| Refs | State |
| :--- | :--- |
| `useRef(initialValue)` returns `{ current: initialValue }` | `useState(initialValue)` returns a state variable and a setter function `[value, setValue]` |
| Changing a ref **does not** trigger a re-render. | Changing state **triggers** a re-render. |
| Mutable: you can modify `current` at any time. | Immutable: you must use the state setter function to update state. |
| You should not read or write `current` during rendering. | You can read state during rendering. |

If you try to build a visible counter using only a ref, the screen will never update because React does not re-render when a ref changes:

```tsx
import { useRef } from 'react';

export default function Counter() {
  const countRef = useRef<number>(0);

  function handleClick() {
    // This updates the ref, but does NOT re-render the component!
    countRef.current = countRef.current + 1;
  }

  return (
    <button onClick={handleClick}>
      You clicked {countRef.current} times
    </button>
  );
}
```

> **Deep Dive:**
> 
> #### How does useRef work inside?
> 
> You can imagine `useRef` is built on top of `useState` inside React like this:
> 
> ```ts
> function useRef<T>(initialValue: T): { current: T } {
>   const [ref] = useState<{ current: T }>({ current: initialValue });
>   return ref;
> }
> ```
> 
> On the first render, `useRef` creates and stores the object `{ current: initialValue }`. On future renders, it returns the exact same object.

---

## When to Use Refs

Use a ref when your component needs to interact with something outside of React's rendering flow, such as:
- Storing timer IDs from `setTimeout` or `setInterval`.
- Storing and accessing DOM elements (like form inputs).
- Storing values that do not affect what appears on the screen.

---

## Best Practices for Refs

- **Treat refs as an escape hatch.** Rely on state for normal data flow. Only use refs for browser APIs or non-rendering values.
- **Do not read or write `ref.current` during rendering.** If you need data to calculate what appears on the screen, use state instead.

---

## Key Takeaways

- Refs are an escape hatch for holding values that do not affect rendering.
- A ref is a regular JavaScript object with a `current` property.
- Call `useRef` to create a ref in your component.
- Refs survive between re-renders, just like state.
- Changing a ref's `current` value does not trigger a re-render.
- Never read or write `ref.current` while rendering your component.

---

## Practice

### Fix a broken chat input

In this example, clicking "Send" starts a 3-second delay before showing an alert. Clicking "Undo" should cancel the timeout, but it currently fails because `timeoutID` is a regular variable that resets on every render. Fix it using a ref.

```tsx
import { useState, useRef } from 'react';

export default function Chat() {
  const [text, setText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const timeoutRef = useRef<number | null>(null);

  function handleSend() {
    setIsSending(true);
    timeoutRef.current = window.setTimeout(() => {
      alert('Sent!');
      setIsSending(false);
    }, 3000);
  }

  function handleUndo() {
    setIsSending(false);
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
    }
  }

  return (
    <>
      <input
        disabled={isSending}
        value={text}
        onChange={e => setText(e.target.value)}
      />
      <button disabled={isSending} onClick={handleSend}>
        {isSending ? 'Sending...' : 'Send'}
      </button>
      {isSending &&
        <button onClick={handleUndo}>
          Undo
        </button>
      }
    </>
  );
}
```

---

### Fix a component failing to re-render

This toggle component uses a ref to store its "on/off" state, but the button text never updates because refs do not trigger re-renders. Fix it by using state instead.

```tsx
import { useState } from 'react';

export default function Toggle() {
  const [isOn, setIsOn] = useState<boolean>(false);

  return (
    <button onClick={() => {
      setIsOn(!isOn);
    }}>
      {isOn ? 'On' : 'Off'}
    </button>
  );
}
```

---

### Fix debouncing

In this dashboard, clicking multiple buttons quickly causes them to interfere with each other because they share a single global `timeoutID` variable. Fix it so each button has its own independent timeout using a ref.

```tsx
import { useRef } from 'react';

interface DebouncedButtonProps {
  onClick: () => void;
  children: React.ReactNode;
}

function DebouncedButton({ onClick, children }: DebouncedButtonProps) {
  const timeoutRef = useRef<number | null>(null);

  return (
    <button onClick={() => {
      if (timeoutRef.current !== null) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = window.setTimeout(() => {
        onClick();
      }, 1000);
    }}>
      {children}
    </button>
  );
}

export default function Dashboard() {
  return (
    <>
      <DebouncedButton onClick={() => alert('Spaceship launched!')}>
        Launch the spaceship
      </DebouncedButton>
      <DebouncedButton onClick={() => alert('Soup boiled!')}>
        Boil the soup
      </DebouncedButton>
      <DebouncedButton onClick={() => alert('Sing a lullaby!')}>
        Sing a lullaby
      </DebouncedButton>
    </>
  );
}
```

---

### Read the latest state

When you click "Send", there is a 3-second delay before the alert shows. If you change the input text during that delay, the alert still shows the old text. Fix it by using a ref to track the latest input value so the timeout can read it.

```tsx
import { useState, useRef } from 'react';

export default function Chat() {
  const [text, setText] = useState<string>('');
  const textRef = useRef<string>(text);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setText(e.target.value);
    textRef.current = e.target.value;
  }

  function handleSend() {
    setTimeout(() => {
      alert('Sending: ' + textRef.current);
    }, 3000);
  }

  return (
    <>
      <input
        value={text}
        onChange={handleChange}
      />
      <button onClick={handleSend}>
        Send
      </button>
    </>
  );
}
```
