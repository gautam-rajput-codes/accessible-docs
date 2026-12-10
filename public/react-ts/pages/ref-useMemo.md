# useMemo

> **In this page:**
> - What `useMemo` is and how it caches calculations between re-renders.
> - When to use `useMemo` to skip expensive calculations or child component re-renders.
> - Common pitfalls, troubleshooting tips, and best practices.

`useMemo` is a React Hook that lets you cache the result of a calculation between re-renders.

```ts
const cachedValue = useMemo(calculateValue, dependencies)
```

> **Note:** [React Compiler](/learn/react-compiler) automatically memoizes values and functions, reducing the need for manual `useMemo` calls.

---

## Reference

### `useMemo(calculateValue, dependencies)`

Call `useMemo` at the top level of your component to cache a calculation between re-renders:

```ts
import { useMemo } from 'react';

function TodoList({ todos, tab }) {
  const visibleTodos = useMemo(
    () => filterTodos(todos, tab),
    [todos, tab]
  );
  // ...
}
```

#### Parameters

* `calculateValue`: The function calculating the value that you want to cache. It should take no arguments and return any type of value. React calls your function during the initial render. On next renders, React returns the same value if the `dependencies` have not changed. Otherwise, it calls `calculateValue`, stores the new result, and returns it.
* `dependencies`: The list of all reactive values referenced inside `calculateValue`. Reactive values include props, state, and all variables and functions declared directly inside your component body. React compares each dependency with its previous value using [`Object.is`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is).

#### Returns

On initial render, `useMemo` returns the result of calling `calculateValue` with no arguments. On next renders, it returns either the stored value from the previous render or the new result from calling `calculateValue` again.

#### Caveats

* Call `useMemo` only at the **top level of your component**. Do not call it inside loops or conditions.
* In Strict Mode, React **calls your calculation function twice** in development to help find accidental impurities.
* React **does not throw away the cached value unless there is a specific reason**, such as editing component files in development or component suspension. Rely on `useMemo` only as a performance optimization.

> **Note:** Caching return values like this is called [*memoization*](https://en.wikipedia.org/wiki/Memoization), which is why this Hook is named `useMemo`.

---

## Usage

### Skipping expensive recalculations

To cache a calculation between re-renders, wrap it in a `useMemo` call at the top level of your component:

```ts
import { useMemo } from 'react';

function TodoList({ todos, tab, theme }) {
  const visibleTodos = useMemo(() => filterTodos(todos, tab), [todos, tab]);
  // ...
}
```

You pass two things to `useMemo`:
1. A calculation function that takes no arguments and returns what you want to calculate.
2. A list of dependencies containing every value from your component used inside your calculation.

On initial render, you get the result of your calculation function. On every subsequent render, React compares the current dependencies with the previous ones. If none have changed, `useMemo` returns the cached value. Otherwise, it re-runs your calculation.

> **Common Pitfall:** **You should only rely on `useMemo` as a performance optimization.** If your code does not work without it, fix the underlying problem first.

> **Deep Dive:** **How to tell if a calculation is expensive?**
>
> Unless you create or loop over thousands of objects, a calculation is usually not expensive. You can measure time using `console.time`:
>
> ```ts
> console.time('filter array');
> const visibleTodos = filterTodos(todos, tab);
> console.timeEnd('filter array');
> ```
>
> If the logged time is significant (such as `1ms` or more), memoization might help. Test performance using CPU throttling in your browser and build your app for production.

---

### Skipping re-rendering of components

`useMemo` can also help optimize child component re-renders. If you pass a calculated array or object to a child component wrapped in [`memo`](/reference/react/memo), the child component will skip re-rendering when the props do not change.

Without `useMemo`, creating a new array or object on every render causes child props to change every time, breaking the `memo` optimization:

```ts
export default function TodoList({ todos, tab, theme }) {
  // Without useMemo, this creates a new array on every render
  const visibleTodos = filterTodos(todos, tab);
  return (
    <div className={theme}>
      {/* List's props will never be the same, so it re-renders every time */}
      <List items={visibleTodos} />
    </div>
  );
}
```

With `useMemo`, the array reference stays the same between re-renders, allowing the memoized child component to skip re-rendering:

```ts
export default function TodoList({ todos, tab, theme }) {
  const visibleTodos = useMemo(
    () => filterTodos(todos, tab),
    [todos, tab]
  );
  return (
    <div className={theme}>
      {/* List receives the same props reference and skips re-rendering */}
      <List items={visibleTodos} />
    </div>
  );
}
```

---

### Preventing an Effect from firing too often

If you use an object or function as a dependency in an [`useEffect`](/reference/react/useEffect), recreating it on every render can cause the Effect to re-run constantly. You can wrap the object in `useMemo` so its reference remains stable:

```ts
function ChatRoom({ roomId }) {
  const [message, setMessage] = useState('');

  const options = useMemo(() => {
    return {
      serverUrl: 'https://localhost:1234',
      roomId: roomId
    };
  }, [roomId]); // ✅ Only changes when roomId changes

  useEffect(() => {
    const connection = createConnection(options);
    connection.connect();
    return () => connection.disconnect();
  }, [options]);
  // ...
}
```

> **Note:** An even cleaner solution is often to move the object creation *inside* the Effect itself so you do not need `useMemo` at all.

---

### Memoizing a function

While you can use `useMemo` to return a function, React provides a dedicated Hook called [`useCallback`](/reference/react/useCallback) for this purpose:

```ts
export default function Page({ productId, referrer }) {
  const handleSubmit = useCallback((orderDetails) => {
    post('/product/' + productId + '/buy', {
      referrer,
      orderDetails
    });
  }, [productId, referrer]);

  return <Form onSubmit={handleSubmit} />;
}
```

---

## Troubleshooting

### My calculation runs twice on every re-render

In Strict Mode, React calls your calculation functions twice in development to help verify that your functions are pure. This is normal and does not happen in production.

### My `useMemo` call returns `undefined`

If you use an arrow function with curly braces `() => {`, you must include an explicit `return` statement:

```ts
// ✅ Correct and explicit
const searchOptions = useMemo(() => {
  return {
    matchMode: 'whole-word',
    text: text
  };
}, [text]);
```

### Every time my component renders, the calculation re-runs

Make sure you passed the dependency array as the second argument to `useMemo`. If you omit the dependency array, the calculation runs on every render.

---

## Key Takeaways

- `useMemo` caches calculation results between re-renders.
- Use it primarily as a performance optimization for expensive computations or stable prop references.
- Always provide a correct dependency array.
