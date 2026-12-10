# useTransition

> **In this page:**
> - Learn how to use `useTransition` to update state in the background without blocking the user interface.
> - Understand the `isPending` flag and `startTransition` function.
> - Explore best practices, common pitfalls, and troubleshooting tips.

`useTransition` is a React Hook that lets you render a part of the UI in the background.

```tsx
const [isPending, startTransition] = useTransition();
```

---

## Reference

### `useTransition()`

Call `useTransition` at the top level of your component to mark some state updates as Transitions.

```tsx
import { useTransition } from 'react';

function TabContainer() {
  const [isPending, startTransition] = useTransition();
  // ...
}
```

#### Parameters

`useTransition` does not take any parameters.

#### Returns

`useTransition` returns an array with exactly two items:

1. **`isPending`**: A boolean flag that tells you whether there is a pending Transition.
2. **`startTransition`**: A function that lets you mark state updates as Transitions.

---

### `startTransition(action)`

The `startTransition` function returned by `useTransition` lets you mark updates as a Transition.

```tsx
function TabContainer() {
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState('about');

  function selectTab(nextTab) {
    startTransition(() => {
      setTab(nextTab);
    });
  }
  // ...
}
```

> **Note:** Functions called inside `startTransition` are called "Actions".
> 
> By convention, any callback called inside `startTransition` should be named `action` or include the "Action" suffix:
> 
> ```tsx
> function SubmitButton({ submitAction }) {
>   const [isPending, startTransition] = useTransition();
> 
>   return (
>     <button
>       disabled={isPending}
>       onClick={() => {
>         startTransition(async () => {
>           await submitAction();
>         });
>       }}
>     >
>       Submit
>     </button>
>   );
> }
> ```

#### Parameters

* `action`: A function that updates state by calling one or more `set` functions. React calls `action` immediately with no parameters and marks all state updates scheduled synchronously during the call as Transitions. Any async calls awaited in the `action` are included in the Transition, but currently require wrapping any `set` functions after the `await` in an additional `startTransition`. State updates marked as Transitions are non-blocking and do not display unwanted loading indicators.

#### Returns

`startTransition` does not return anything.

#### Caveats

* `useTransition` is a Hook, so you can only call it inside components or custom Hooks. To start a Transition outside of components (such as in a data library), call the standalone `startTransition` instead.
* You can wrap an update into a Transition only if you have access to the `set` function of that state. If you want to start a Transition in response to a prop or custom Hook value, use `useDeferredValue` instead.
* The function you pass to `startTransition` runs immediately. State updates inside a `setTimeout` will not be marked as Transitions.
* You must wrap any state updates after async requests in another `startTransition` to mark them as Transitions.
* `startTransition` has a stable identity, so you can omit it from Effect dependencies without issues.
* State updates marked as Transitions are interruptible. Other urgent updates (like typing in an input) will pause and restart the Transition render.
* Transition updates cannot be used to control text inputs.
* If there are multiple ongoing Transitions, React currently batches them together.

---

## Usage

### Perform non-blocking updates with Actions

Call `useTransition` at the top of your component to create Actions and access the pending state:

```tsx
import { useState, useTransition } from 'react';

function CheckoutForm() {
  const [isPending, startTransition] = useTransition();
  // ...
}
```

`useTransition` returns two items:
1. The `isPending` flag to check if a Transition is active.
2. The `startTransition` function to create an Action.

To start a Transition, pass a function to `startTransition`:

```tsx
import { useState, useTransition } from 'react';
import { updateQuantity } from './api';

function CheckoutForm() {
  const [isPending, startTransition] = useTransition();
  const [quantity, setQuantity] = useState(1);

  function onSubmit(newQuantity) {
    startTransition(async function () {
      const savedQuantity = await updateQuantity(newQuantity);
      startTransition(() => {
        setQuantity(savedQuantity);
      });
    });
  }
  // ...
}
```

The function passed to `startTransition` is called an "Action". You can update state and perform side effects in the background without blocking user interaction. While a Transition is in progress, your UI stays responsive.

To give feedback to the user, `isPending` switches to `true` when `startTransition` runs and stays `true` until all Actions complete.

#### Example: Updating quantity with an Action

Here is an example where updating item quantity is done inside an Action:

```json package.json hidden
{
  "dependencies": {
    "react": "beta",
    "react-dom": "beta"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test --env=jsdom",
    "eject": "react-scripts eject"
  }
}
```

```tsx src/App.js
import { useState, useTransition } from "react";
import { updateQuantity } from "./api";
import Item from "./Item";
import Total from "./Total";

export default function App() {
  const [quantity, setQuantity] = useState(1);
  const [isPending, startTransition] = useTransition();

  const updateQuantityAction = async newQuantity => {
    startTransition(async () => {
      const savedQuantity = await updateQuantity(newQuantity);
      startTransition(() => {
        setQuantity(savedQuantity);
      });
    });
  };

  return (
    <div>
      <h1>Checkout</h1>
      <Item action={updateQuantityAction}/>
      <hr />
      <Total quantity={quantity} isPending={isPending} />
    </div>
  );
}
```

```tsx src/Item.js
import { startTransition } from "react";

export default function Item({ action }) {
  function handleChange(event) {
    startTransition(async () => {
      await action(event.target.value);
    });
  }
  return (
    <div className="item">
      <span>Eras Tour Tickets</span>
      <label htmlFor="name">Quantity: </label>
      <input
        type="number"
        onChange={handleChange}
        defaultValue={1}
        min={1}
      />
    </div>
  );
}
```

```tsx src/Total.js
const intl = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD"
});

export default function Total({ quantity, isPending }) {
  return (
    <div className="total">
      <span>Total:</span>
      <span>
        {isPending ? "🌀 Updating..." : `${intl.format(quantity * 9999)}`}
      </span>
    </div>
  );
}
```

```ts src/api.js
export async function updateQuantity(newQuantity) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(newQuantity);
    }, 2000);
  });
}
```

```css
.item {
  display: flex;
  align-items: center;
  justify-content: start;
}

.item label {
  flex: 1;
  text-align: right;
}

.item input {
  margin-left: 4px;
  width: 60px;
  padding: 4px;
}

.total {
  height: 50px;
  line-height: 25px;
  display: flex;
  align-content: center;
  justify-content: space-between;
}
```

For common use cases, React provides built-in abstractions such as `useActionState`, `<form>` actions, and Server Functions that handle request ordering automatically.

---

### Exposing `action` prop from components

You can expose an `action` prop from a custom component to allow a parent to call an Action.

```tsx
export default function TabButton({ action, children, isActive }) {
  const [isPending, startTransition] = useTransition();
  if (isActive) {
    return <b>{children}</b>;
  }
  return (
    <button onClick={() => {
      startTransition(async () => {
        await action();
      });
    }}>
      {children}
    </button>
  );
}
```

> **Note:** When exposing an `action` prop, you should `await` it inside the transition so it supports both synchronous and asynchronous callbacks.

---

### Displaying a pending visual state

You can use the `isPending` boolean value to show a pending visual state on your buttons or UI components:

```tsx
function TabButton({ action, children, isActive }) {
  const [isPending, startTransition] = useTransition();
  if (isPending) {
    return <b className="pending">{children}</b>;
  }
  // ...
}
```

---

### Preventing unwanted loading indicators

When components suspend while fetching data, React normally shows the closest loading fallback. By using `useTransition`, you can keep the current UI responsive and avoid jarring fallback spinners.

---

### Building a Suspense-enabled router

If you are building a router or framework, mark page navigations as Transitions:

```tsx
function Router() {
  const [page, setPage] = useState('/');
  const [isPending, startTransition] = useTransition();

  function navigate(url) {
    startTransition(() => {
      setPage(url);
    });
  }
  // ...
}
```

Transitions are recommended for routers because they are interruptible, prevent unwanted loading indicators, and wait for pending actions to complete.

---

### Displaying errors with an error boundary

If a function passed to `startTransition` throws an error or rejects a Promise, you can catch it using an error boundary from `react-error-boundary`.

```tsx
import { useTransition } from "react";
import { ErrorBoundary } from "react-error-boundary";

export function AddCommentContainer() {
  return (
    <ErrorBoundary fallback={<p>⚠️ Something went wrong</p>}>
      <AddCommentButton />
    </ErrorBoundary>
  );
}
```

---

## Troubleshooting

### Updating an input in a Transition doesn't work

You cannot use a Transition for a state variable that directly controls an input (`value={text}`):

```tsx
const [text, setText] = useState('');
function handleChange(e) {
  // ❌ Cannot use Transitions for controlled input state
  startTransition(() => {
    setText(e.target.value);
  });
}
```

Inputs need synchronous updates. Instead, use two states (one synchronous for the input, one in a Transition) or use `useDeferredValue`.

---

### React doesn't treat my state update as a Transition

Ensure the state update happens directly *during* the `startTransition` call, not inside an asynchronous callback like `setTimeout`:

```tsx
// ❌ Incorrect
startTransition(() => {
  setTimeout(() => {
    setPage('/about');
  }, 1000);
});

// ✅ Correct
setTimeout(() => {
  startTransition(() => {
    setPage('/about');
  });
}, 1000);
```

---

### React doesn't treat my state update after `await` as a Transition

State updates after an `await` statement inside an async `startTransition` function require an additional `startTransition` wrapper:

```tsx
startTransition(async () => {
  await someAsyncFunction();
  // ✅ Wrap updates after await in startTransition
  startTransition(() => {
    setPage('/about');
  });
});
```

---

### I want to call `useTransition` from outside a component

Because `useTransition` is a Hook, you cannot call it outside of components. Use the standalone `startTransition` function instead (note that it does not provide an `isPending` flag).

---

### The function I pass to `startTransition` executes immediately

The function passed to `startTransition` runs synchronously and immediately. It does not delay execution like `setTimeout`; rather, it marks any state updates scheduled while it runs as Transitions.

---

### My state updates in Transitions are out of order

If you `await` inside `startTransition` with multiple rapid requests, responses might arrive out of order. For advanced ordering requirements, implement your own queue/abort logic, or use higher-level abstractions like `useActionState`.
