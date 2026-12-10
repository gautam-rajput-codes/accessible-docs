# Concurrent React

> **In this page:**
> - How Concurrent React APIs keep your user interface responsive during heavy background work or data loading.
> - Using `Suspense` and `use` to handle data fetching smoothly.
> - Managing non-urgent updates and expensive rendering with `useTransition` and `useDeferredValue`.

Concurrent React APIs (`Suspense`, `useTransition`, `useDeferredValue`, `startTransition`, and `use`) help keep your app responsive. They let React render work in the background or wait for data without freezing typing, scrolling, or clicks. These features are stable since React 18 and have extra powers in React 19.

## `Suspense`

`Suspense` lets you show a temporary loading fallback while child components wait for data. This data is typically unwrapped with `use(promise)`, loaded as a lazy component, or streamed from a server.

```tsx
import { Suspense } from "react";

const UserProfile = ({ userPromise }: { userPromise: Promise<User> }) => {
  const user = use(userPromise);
  return <p>Hello, {user.name}!</p>;
};

const App = ({ userPromise }: { userPromise: Promise<User> }) => (
  <Suspense fallback={<p>Loading...</p>}>
    <UserProfile userPromise={userPromise} />
  </Suspense>
);
```

TypeScript types `SuspenseProps` as `{ children?: ReactNode; fallback?: ReactNode }`. Your fallback can be any valid `ReactNode`, including `null`.

## `use`

The `use` hook reads the value of a context or a promise. Unlike `useContext`, you can call `use` inside conditions and loops. When used with promises, it works directly with `Suspense`.

```tsx
import { use } from "react";

const Comments = ({
  commentsPromise,
}: {
  commentsPromise: Promise<Comment[]>;
}) => {
  // Suspends until the promise resolves; throws to the nearest <Suspense>.
  const comments = use(commentsPromise);
  return (
    <ul>
      {comments.map((c) => (
        <li key={c.id}>{c.text}</li>
      ))}
    </ul>
  );
};
```

> **Note:** Always create the promise in a parent component and pass it down. Do not create the promise inside the component itself, or React will create a brand new promise on every single render.

## `useTransition`

`useTransition` marks a state update as non-urgent. This allows React to keep urgent inputs like typing and scrolling responsive while the heavy state update renders.

```tsx
import { useState, useTransition } from "react";

const TabSwitcher = () => {
  const [isPending, startTransition] = useTransition();
  const [tab, setTab] = useState<"posts" | "comments">("posts");

  const selectTab = (next: "posts" | "comments") => {
    startTransition(() => {
      setTab(next);
    });
  };

  return (
    <>
      <button disabled={isPending} onClick={() => selectTab("posts")}>
        Posts
      </button>
      <button disabled={isPending} onClick={() => selectTab("comments")}>
        Comments
      </button>
      {tab === "posts" ? <Posts /> : <Comments />}
    </>
  );
};
```

### Async transitions (React 19)

In React 19, the function you pass to `startTransition` can be asynchronous. This is the foundation for Actions. It is how `useActionState` and `<form action>` handle their pending states.

```tsx
const [isPending, startTransition] = useTransition();

const onSubmit = () => {
  startTransition(async () => {
    await saveDraft(content);
    setSavedAt(new Date());
  });
};
```

The `isPending` flag stays `true` for the entire duration of the async callback, including any awaited work.

## `useDeferredValue`

`useDeferredValue` lets you defer re-rendering parts of your UI that are expensive to compute. This ensures urgent updates, like typing into an input field, happen immediately without lag.

```tsx
import { useDeferredValue, useState } from "react";

const SearchPage = () => {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      {/* SearchResults re-renders with deferredQuery, lagging behind input */}
      <SearchResults query={deferredQuery} />
    </>
  );
};
```

### `initialValue` (React 19)

React 19 added an optional second argument to `useDeferredValue`: an initial value to use before the deferred value catches up. This is useful for Server-Side Rendering (SSR) and streaming when you want a known initial value instead of the latest one right away.

```tsx
const deferredQuery = useDeferredValue(query, "");
```

## `startTransition` (standalone)

You can import `startTransition` directly from `react` for use outside of React components. For example, you can use it inside event handlers in non-React code or third-party state stores.

```tsx
import { startTransition } from "react";

store.subscribe(() => {
  startTransition(() => {
    forceRender();
  });
});
```

> **Note:** The standalone version does not provide an `isPending` flag. Use the `useTransition` hook if you need `isPending`.

## See also

- [`useActionState`, `useFormStatus`, `useOptimistic`](https://react.dev/reference/react) — built on top of transitions
- [Server Components and `'use server'`](https://react.dev/reference/rsc/server-components)
