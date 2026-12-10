# useLayoutEffect

> **In this page:**
> * Learn what `useLayoutEffect` does and how it compares to `useEffect`.
> * See how to measure layout before the browser paints the screen.
> * Troubleshoot common issues like server-side rendering errors.

> **Common Pitfall:**
> `useLayoutEffect` can slow down your app. Prefer [`useEffect`](/reference/react/useEffect) whenever possible.

> **Note:**
> `useLayoutEffect` is a version of `useEffect` that runs before the browser repaints the screen.
> 
> ```ts
> useLayoutEffect(setup, dependencies?)
> ```

---

## Reference

### `useLayoutEffect(setup, dependencies?)`

Call `useLayoutEffect` to measure layout and position elements before the browser repaints the screen:

```tsx
import { useState, useRef, useLayoutEffect } from 'react';

function Tooltip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tooltipHeight, setTooltipHeight] = useState<number>(0);

  useLayoutEffect(() => {
    if (ref.current) {
      const { height } = ref.current.getBoundingClientRect();
      setTooltipHeight(height);
    }
  }, []);
  // ...
}
```

#### Parameters

* `setup`: A function containing your Effect logic. It can optionally return a *cleanup* function. React runs this setup function after your component commits changes to the DOM, but before the browser repaints the screen.
* **optional** `dependencies`: A list of all reactive values used inside the setup code. Reactive values include props, state, and any variables or functions declared inside your component body. React compares each dependency using `Object.is`. If omitted, the Effect runs after every commit.

#### Returns

`useLayoutEffect` returns `undefined`.

#### Caveats

* It is a Hook, so you can only call it at the **top level of your component** or inside custom Hooks. You cannot call it inside loops or conditions.
* In Strict Mode, React runs an extra development-only setup and cleanup cycle before the real setup to test your cleanup logic.
* If your dependencies are objects or functions defined inside the component, they can cause the Effect to re-run too often.
* Effects **only run on the client**. They do not run during server rendering.
* The code inside `useLayoutEffect` and any state updates inside it **block the browser from repainting**. Use it sparingly to avoid slowing down your app.
* Triggering a state update inside `useLayoutEffect` causes React to execute remaining Effects (including `useEffect`) immediately.

---

## Usage

### Measuring layout before the browser repaints

Most components do not need to know their position or size on screen before rendering. They simply return JSX, and the browser calculates their layout and repaints the screen.

However, some components need to know their size beforehand. For example, a tooltip needs to appear above a button if there is space, or below if there is not. 

To fix this without visual flicker, you need to:
1. Render the tooltip initially (even with an estimated position).
2. Measure its height using `useLayoutEffect`.
3. Re-render immediately with the correct position before the user sees the screen.

Here is an example:

```tsx
import { useState, useRef, useLayoutEffect } from 'react';

function Tooltip() {
  const ref = useRef<HTMLDivElement>(null);
  const [tooltipHeight, setTooltipHeight] = useState<number>(0);

  useLayoutEffect(() => {
    if (ref.current) {
      const { height } = ref.current.getBoundingClientRect();
      setTooltipHeight(height);
    }
  }, []);

  // Use tooltipHeight to calculate final position...
}
```

#### Complete Tooltip Example

Here is how multiple buttons with tooltips work together:

```tsx
import { useState, useRef, useLayoutEffect, ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps {
  children: ReactNode;
  targetRect: { left: number; top: number; right: number; bottom: number } | null;
}

export default function Tooltip({ children, targetRect }: TooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [tooltipHeight, setTooltipHeight] = useState<number>(0);

  useLayoutEffect(() => {
    if (ref.current) {
      const { height } = ref.current.getBoundingClientRect();
      setTooltipHeight(height);
    }
  }, []);

  let tooltipX = 0;
  let tooltipY = 0;
  if (targetRect !== null) {
    tooltipX = targetRect.left;
    tooltipY = targetRect.top - tooltipHeight;
    if (tooltipY < 0) {
      tooltipY = targetRect.bottom;
    }
  }

  return createPortal(
    <div
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        left: 0,
        top: 0,
        transform: `translate3d(${tooltipX}px, ${tooltipY}px, 0)`
      }}
    >
      <div ref={ref} style={{ color: 'white', background: '#222', borderRadius: '4px', padding: '4px' }}>
        {children}
      </div>
    </div>,
    document.body
  );
}
```

---

## `useLayoutEffect` vs `useEffect`

### `useLayoutEffect` blocks the browser paint

React guarantees that code and state updates inside `useLayoutEffect` run **before the browser repaints the screen**. This allows you to measure and adjust positions instantly without visual flicker.

### `useEffect` does not block the browser paint

When using `useEffect`, the browser paints the screen first, and then the Effect runs. On slower devices, this can cause a noticeable flicker where the tooltip appears in the wrong spot for a split second before jumping to the correct position.

> **Note:**
> Because rendering in two passes and blocking the browser can impact performance, use `useLayoutEffect` only when necessary.

---

## Troubleshooting

### I am getting an error: "`useLayoutEffect` does nothing on the server"

During server-side rendering, your React app renders to HTML on the server where there is no browser layout or DOM measurement available. 

If your component relies on `useLayoutEffect` to measure elements during initial render, server rendering will fail or cause layout jumps on the client.

To fix this issue, you can use one of these approaches:
1. Replace `useLayoutEffect` with `useEffect` if layout measurement is not needed on the initial paint.
2. Render the component only after hydration by tracking an `isMounted` state variable with `useEffect`.
3. Use a library or hook designed for server-rendered external stores like `useSyncExternalStore`.
