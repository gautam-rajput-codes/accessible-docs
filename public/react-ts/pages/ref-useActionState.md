# useActionState

> **In this page:**
> - Learn how to update component state using asynchronous Actions and side effects.
> - Understand parameters like `reducerAction`, `initialState`, and `permalink`.
> - See practical examples with forms, optimistic updates, and error handling.

`useActionState` is a React Hook that lets you update state based on the result of an Action. It is especially useful when handling asynchronous operations like server requests and side effects.

```ts
const [state, dispatchAction, isPending] = useActionState<State, Payload>(
  reducerAction,
  initialState,
  permalink?
);
```

---

## Reference

### `useActionState(reducerAction, initialState, permalink?)`

Call `useActionState` at the top level of your component to create state for the result of an Action.

```tsx
import { useActionState } from 'react';

type State = {
  count: number;
};

type ActionPayload = {
  type: string;
};

function reducerAction(previousState: State, actionPayload: ActionPayload): State {
  return { count: previousState.count + 1 };
}

function MyCart({ initialState }: { initialState: State }) {
  const [state, dispatchAction, isPending] = useActionState(reducerAction, initialState);
  // ...
}
```

#### Parameters

- `reducerAction`: The function called when the Action is triggered. It receives the `previousState` and an `actionPayload`, and returns the next state.
- `initialState`: The starting value of your state. React ignores this after the first time `dispatchAction` is called.
- **optional** `permalink`: A unique page URL string that this form modifies. Used with Server Components for progressive enhancement.

#### Returns

`useActionState` returns an array with three items:
1. **The current state**: Matches `initialState` on the first render, and the returned value of `reducerAction` afterwards.
2. **`dispatchAction`**: A function used to trigger the action.
3. **`isPending`**: A boolean flag indicating whether the action is currently in progress.

#### Caveats

- Call `useActionState` only at the top level of your component. Do not call it inside loops or conditions.
- React queues and executes multiple calls to `dispatchAction` sequentially. Each call receives the result of the previous call.
- `dispatchAction` must be called from inside a Transition (such as `startTransition` or an Action prop). Otherwise, React logs a development error.
- When using Server Functions, both `initialState` and `actionPayload` must be serializable (such as plain objects, arrays, strings, and numbers).
- If `dispatchAction` throws an error, React cancels all queued actions and triggers the nearest Error Boundary.

---

## Usage

### Adding state to an Action

Call `useActionState` at the top level of your component to track state and pending status during an Action.

```tsx
import { useActionState, startTransition } from 'react';
import { addToCart } from './api';
import Total from './Total';

export default function Checkout() {
  const [count, dispatchAction, isPending] = useActionState(
    async (prevCount: number) => {
      return await addToCart(prevCount);
    },
    0
  );

  function handleClick() {
    startTransition(() => {
      dispatchAction();
    });
  }

  return (
    <div className="checkout">
      <h2>Checkout</h2>
      <div className="row">
        <span>Eras Tour Tickets</span>
        <span>Qty: {count}</span>
      </div>
      <div className="row">
        <button onClick={handleClick}>
          Add Ticket{isPending ? ' 🌀' : '  '}
        </button>
      </div>
      <hr />
      <Total quantity={count} />
    </div>
  );
}
```

Every time you click "Add Ticket", React queues the action, shows the pending spinner, and updates the count when complete.

> **Deep Dive:**
> 
> **How queuing works:** When you click multiple times, React runs actions sequentially because each call relies on the previous `prevCount`. If you click four times with a 1-second delay each, it will take about 4 seconds to finish. Use `useOptimistic` if you want instant UI updates.

---

### Using multiple Action types

You can pass an argument (payload) to `dispatchAction` to handle different types of user interactions, such as adding or removing items.

```tsx
import { useActionState, startTransition } from 'react';
import { addToCart, removeFromCart } from './api';
import Total from './Total';

type ActionType = { type: 'ADD' } | { type: 'REMOVE' };

async function updateCartAction(prevCount: number, actionPayload: ActionType): Promise<number> {
  switch (actionPayload.type) {
    case 'ADD':
      return await addToCart(prevCount);
    case 'REMOVE':
      return await removeFromCart(prevCount);
    default:
      return prevCount;
  }
}

export default function Checkout() {
  const [count, dispatchAction, isPending] = useActionState(updateCartAction, 0);

  function handleAdd() {
    startTransition(() => {
      dispatchAction({ type: 'ADD' });
    });
  }

  function handleRemove() {
    startTransition(() => {
      dispatchAction({ type: 'REMOVE' });
    });
  }

  return (
    <div className="checkout">
      <h2>Checkout</h2>
      <div className="row">
        <span>Eras Tour Tickets</span>
        <span className="stepper">
          <span className="qty">{isPending ? '🌀' : count}</span>
          <span className="buttons">
            <button onClick={handleAdd}>▲</button>
            <button onClick={handleRemove}>▼</button>
          </span>
        </span>
      </div>
      <hr />
      <Total quantity={count} isPending={isPending} />
    </div>
  );
}
```

---

### Using with `useOptimistic`

Combine `useActionState` with `useOptimistic` to give users immediate feedback before the asynchronous action finishes.

```tsx
import { useActionState, startTransition, useOptimistic } from 'react';
import { addToCart, removeFromCart } from './api';
import Total from './Total';

type ActionType = { type: 'ADD' } | { type: 'REMOVE' };

async function updateCartAction(prevCount: number, actionPayload: ActionType): Promise<number> {
  switch (actionPayload.type) {
    case 'ADD':
      return await addToCart(prevCount);
    case 'REMOVE':
      return await removeFromCart(prevCount);
    default:
      return prevCount;
  }
}

export default function Checkout() {
  const [count, dispatchAction, isPending] = useActionState(updateCartAction, 0);
  const [optimisticCount, setOptimisticCount] = useOptimistic(count);

  function handleAdd() {
    startTransition(() => {
      setOptimisticCount((c) => c + 1);
      dispatchAction({ type: 'ADD' });
    });
  }

  function handleRemove() {
    startTransition(() => {
      setOptimisticCount((c) => Math.max(0, c - 1));
      dispatchAction({ type: 'REMOVE' });
    });
  }

  return (
    <div className="checkout">
      <h2>Checkout</h2>
      <div className="row">
        <span>Eras Tour Tickets</span>
        <span className="stepper">
          <span className="pending">{isPending && '🌀'}</span>
          <span className="qty">{optimisticCount}</span>
          <span className="buttons">
            <button onClick={handleAdd}>▲</button>
            <button onClick={handleRemove}>▼</button>
          </span>
        </span>
      </div>
      <hr />
      <Total quantity={optimisticCount} isPending={isPending} />
    </div>
  );
}
```

---

### Using with `<form>` Action props

You can pass `dispatchAction` directly as the `action` prop of a `<form>`. React automatically wraps form submissions in a Transition.

```tsx
import { useActionState, useOptimistic } from 'react';
import { addToCart, removeFromCart } from './api';
import Total from './Total';

async function updateCartAction(prevCount: number, formData: FormData): Promise<number> {
  const type = formData.get('type');
  switch (type) {
    case 'ADD':
      return await addToCart(prevCount);
    case 'REMOVE':
      return await removeFromCart(prevCount);
    default:
      return prevCount;
  }
}

export default function Checkout() {
  const [count, dispatchAction, isPending] = useActionState(updateCartAction, 0);
  const [optimisticCount, setOptimisticCount] = useOptimistic(count);

  async function formAction(formData: FormData) {
    const type = formData.get('type');
    if (type === 'ADD') {
      setOptimisticCount((c) => c + 1);
    } else {
      setOptimisticCount((c) => Math.max(0, c - 1));
    }
    return dispatchAction(formData);
  }

  return (
    <form action={formAction} className="checkout">
      <h2>Checkout</h2>
      <div className="row">
        <span>Eras Tour Tickets</span>
        <span className="stepper">
          <span className="pending">{isPending && '🌀'}</span>
          <span className="qty">{optimisticCount}</span>
          <span className="buttons">
            <button type="submit" name="type" value="ADD">▲</button>
            <button type="submit" name="type" value="REMOVE">▼</button>
          </span>
        </span>
      </div>
      <hr />
      <Total quantity={count} isPending={isPending} />
    </form>
  );
}
```

#### Displaying validation errors and preserving form values

You can return validation errors and submitted form data from your action so form inputs aren't unexpectedly cleared on error.

```tsx
import { useActionState } from 'react';
import { updateName } from './api.ts';

type FormState = {
  error: string | null;
  submitted: FormData | null;
};

const initialState: FormState = {
  error: null,
  submitted: null,
};

export default function UpdateName() {
  const [state, submitAction, isPending] = useActionState<FormState, FormData>(
    updateName,
    initialState
  );

  return (
    <form action={submitAction}>
      <label>
        Name:{' '}
        <input
          name="name"
          defaultValue={state.submitted?.get('name')?.toString() ?? ''}
          disabled={isPending}
        />
      </label>
      <button type="submit" disabled={isPending}>Save</button>
      {state.error && <p>{state.error}</p>}
    </form>
  );
}
```

---

### Handling errors

There are two ways to handle errors with `useActionState`:
1. **Known errors (validation):** Return the error message inside your state object so the UI can display it inline.
2. **Unknown errors (crashes):** Throw an error inside the action. React will catch it and propagate it to the nearest Error Boundary.

```tsx
import { useActionState, startTransition } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { addToCart } from './api';
import Total from './Total';

type CheckoutState = {
  count: number;
  error: string | null;
};

function Checkout() {
  const [state, dispatchAction, isPending] = useActionState<CheckoutState, number>(
    async (prevState, quantity) => {
      const result = await addToCart(prevState.count, quantity);
      if (result.error) {
        return { ...prevState, error: `Could not add ${quantity}: ${result.error}` };
      }
      return { count: result.count, error: null };
    },
    { count: 0, error: null }
  );

  function handleAdd(quantity: number) {
    startTransition(() => {
      dispatchAction(quantity);
    });
  }

  return (
    <div className="checkout">
      <h2>Checkout</h2>
      <div className="row">
        <span>Eras Tour Tickets</span>
        <span>
          {isPending && '🌀 '}Qty: {state.count}
        </span>
      </div>
      <div className="buttons">
        <button onClick={() => handleAdd(1)}>Add 1</button>
        <button onClick={() => handleAdd(10)}>Add 10</button>
        <button onClick={() => handleAdd(NaN)}>Add NaN</button>
      </div>
      {state.error && <div className="error">{state.error}</div>}
      <hr />
      <Total quantity={state.count} isPending={isPending} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary
      fallbackRender={({ resetErrorBoundary }) => (
        <div className="checkout">
          <h2>Something went wrong</h2>
          <p>The action could not be completed.</p>
          <button onClick={resetErrorBoundary}>Try again</button>
        </div>
      )}
    >
      <Checkout />
    </ErrorBoundary>
  );
}
```

---

## Troubleshooting

### My `isPending` flag is not updating

Make sure you wrap manual calls to `dispatchAction` inside `startTransition`:

```tsx
import { useActionState, startTransition } from 'react';

function MyComponent() {
  const [state, dispatchAction, isPending] = useActionState(myAction, null);

  function handleClick() {
    // ✅ Correct: wrap in startTransition
    startTransition(() => {
      dispatchAction();
    });
  }
}
```

### My Action cannot read form data

When using `useActionState`, the `reducerAction` receives `previousState` as its first argument and the submitted data (like `FormData`) as its second argument.

```tsx
// With useActionState
function action(prevState: State, formData: FormData) {
  const name = formData.get('name');
}
```

### My actions are being skipped

If an earlier `dispatchAction` throws an error, React skips all subsequently queued actions. Catch errors inside your `reducerAction` and return an error state instead of throwing unhandled exceptions:

```tsx
async function myReducerAction(prevState: State, data: Payload) {
  try {
    const result = await submitData(data);
    return { success: true, data: result };
  } catch (error: any) {
    // ✅ Return error state instead of throwing
    return { success: false, error: error.message };
  }
}
```

### I'm getting an error: "An async function with useActionState was called outside of a transition."

This error happens when `dispatchAction` is called without being wrapped in `startTransition` or passed to an Action prop. Wrap the call in `startTransition`:

```tsx
function handleClick() {
  startTransition(() => {
    dispatchAction();
  });
}
```

---

## Key Takeaways

- `useActionState` manages state for asynchronous Actions that perform side effects.
- It returns the current state, a `dispatchAction` function, and an `isPending` flag.
- Always wrap manual `dispatchAction` calls in `startTransition` to update `isPending` correctly.
- Combine with `useOptimistic` for instant UI feedback before server confirmation.
