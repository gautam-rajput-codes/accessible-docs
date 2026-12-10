# useCallback

> **In this page:**
> - What `useCallback` is and how it caches function definitions between re-renders.
> - When you should use it for performance optimization alongside `memo`.
> - Common patterns, troubleshooting, and when you can avoid using it.

`useCallback` is a React Hook that lets you cache a function definition between re-renders.

```tsx
const cachedFn = useCallback(fn, dependencies);
```

> **Note:** The [React Compiler](/learn/react-compiler) automatically handles memoization for values and functions, reducing the need for manual `useCallback` calls.

---

## Reference

### `useCallback(fn, dependencies)`

Call `useCallback` at the top level of your component to cache a function definition between re-renders:

```tsx
import { useCallback } from 'react';

export default function ProductPage({ productId, referrer, theme }: { productId: string; referrer: string; theme: string }) {
  const handleSubmit = useCallback((orderDetails: object) => {
    post('/product/' + productId + '/buy', {
      referrer,
      orderDetails,
    });
  }, [productId, referrer]);
  
  // ...
}
```

[See more examples below.](#usage)

#### Parameters

* `fn`: The function value that you want to cache. It can take any arguments and return any values. React returns your function back to you during the initial render without calling it. On later renders, React gives you the same function again if your `dependencies` have not changed. Otherwise, it stores and returns the new function you passed during the current render.
* `dependencies`: The list of all reactive values used inside `fn`. Reactive values include props, state, and all variables and functions declared directly inside your component body. React compares each dependency with its previous value using the [`Object.is`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is) comparison.

#### Returns

On initial render, `useCallback` returns the `fn` function you passed.

On later renders, it returns either the previously cached function (if dependencies haven't changed) or the new `fn` function passed during this render.

#### Caveats

* `useCallback` is a Hook, so you can only call it **at the top level of your component** or your own custom Hooks. You cannot call it inside loops or conditions.
* React **will not throw away the cached function unless there is a specific reason.** For example, development mode throws away the cache when you edit component files.

---

## Usage

### Skipping re-rendering of components

When you optimize performance, you sometimes need to cache functions that you pass down to child components. Wrap your function definition in `useCallback` to cache it:

```tsx
import { useCallback } from 'react';

function ProductPage({ productId, referrer }: { productId: string; referrer: string }) {
  const handleSubmit = useCallback((orderDetails: object) => {
    post('/product/' + productId + '/buy', {
      referrer,
      orderDetails,
    });
  }, [productId, referrer]);

  return <ShippingForm onSubmit={handleSubmit} />;
}
```

#### Why is this useful?

In JavaScript, every time a component re-renders, any functions defined inside it are newly created. This means child components receiving these functions will think their props have changed, causing them to re-render.

By wrapping your function in `useCallback` and wrapping the child component in [`memo`](/reference/react/memo), the child component can skip unnecessary re-renders when props remain unchanged.

> **Common Pitfall:** Only use `useCallback` as a performance optimization. If your code breaks without it, find and fix the underlying bug first.

---

### Deep Dive: How is `useCallback` related to `useMemo`?

You will often see [`useMemo`](/reference/react/useMemo) and `useCallback` used together. Both help optimize child components by caching values:

* **`useMemo` caches the *result* of calling a function.** It calls your function during rendering and caches the returned value.
* **`useCallback` caches *the function itself*.** It does not call your function; it stores the function reference so it does not change between renders unless dependencies change.

You can think of `useCallback` conceptually like this:

```tsx
function useCallback(fn, dependencies) {
  return useMemo(() => fn, dependencies);
}
```

---

### Examples

#### Skipping re-rendering with `useCallback` and `memo`

In this example, `ShippingForm` is artificially slowed down. Toggling dark mode remains fast because `handleSubmit` is wrapped in `useCallback`, allowing `ShippingForm` to skip re-renders.

```tsx
import { useState, useCallback, memo } from 'react';

export default function App() {
  const [isDark, setIsDark] = useState(false);
  return (
    <div className={isDark ? 'dark' : 'light'}>
      <label>
        <input
          type="checkbox"
          checked={isDark}
          onChange={e => setIsDark(e.target.checked)}
        />
        Dark mode
      </label>
      <hr />
      <ProductPage productId="123" referrer="wizard_of_oz" />
    </div>
  );
}

function ProductPage({ productId, referrer }: { productId: string; referrer: string }) {
  const handleSubmit = useCallback((orderDetails: object) => {
    console.log('Buying product', productId, orderDetails, referrer);
  }, [productId, referrer]);

  return <ShippingForm onSubmit={handleSubmit} />;
}

const ShippingForm = memo(function ShippingForm({ onSubmit }: { onSubmit: (data: any) => void }) {
  const [count, setCount] = useState(1);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({ count });
  }

  return (
    <form onSubmit={handleFormSubmit}>
      <p><b>Number of items: {count}</b></p>
      <button type="button" onClick={() => setCount(count - 1)}>-</button>
      <button type="button" onClick={() => setCount(count + 1)}>+</button>
      <button type="submit">Submit</button>
    </form>
  );
});
```

---

### Updating state from a memoized callback

When a memoized callback computes new state based on existing state, you can avoid listing the state variable as a dependency by passing an updater function:

```tsx
function TodoList() {
  const [todos, setTodos] = useState<string[]>([]);

  // ✅ No need for the todos dependency when using an updater function
  const handleAddTodo = useCallback((text: string) => {
    setTodos(todos => [...todos, text]);
  }, []); 

  // ...
}
```

---

### Preventing an Effect from firing too often

If you need to call a function inside an [Effect](/reference/react/useEffect), wrapping that function in `useCallback` prevents it from triggering the Effect on every render:

```tsx
function ChatRoom({ roomId }: { roomId: string }) {
  const [message, setMessage] = useState('');

  const createOptions = useCallback(() => {
    return {
      serverUrl: 'https://localhost:1234',
      roomId: roomId
    };
  }, [roomId]); // ✅ Only changes when roomId changes

  useEffect(() => {
    const options = createOptions();
    // Connect to chat...
  }, [createOptions]);

  // ...
}
```

Even better, you can often move the function directly inside the Effect to eliminate dependencies entirely.

---

## Troubleshooting

### `useCallback` returns a different function on every render

Make sure you passed the **dependency array** as the second argument. If you omit the array, `useCallback` returns a new function on every single render.

```tsx
// 🔴 Missing dependency array returns a new function every time
const handleSubmit = useCallback((orderDetails) => {
  post(orderDetails);
});

// ✅ Correct usage with dependencies
const handleSubmit = useCallback((orderDetails) => {
  post(orderDetails);
}, [productId, referrer]);
```

### I need `useCallback` in a loop, but hooks cannot be called in loops

You cannot call hooks inside loops. Instead, extract a separate child component for each item and put `useCallback` inside that component:

```tsx
function ReportList({ items }: { items: any[] }) {
  return (
    <div>
      {items.map(item =>
        <Report key={item.id} item={item} />
      )}
    </div>
  );
}

function Report({ item }: { item: any }) {
  const handleClick = useCallback(() => {
    sendReport(item);
  }, [item]);

  return <Chart onClick={handleClick} />;
}
```
