# `<StrictMode>`

> **In this page:**
> - Learn how `<StrictMode>` helps you find bugs early in development.
> - Understand how React checks for pure functions, Effect cleanups, and ref cleanups.
> - See how to enable Strict Mode for your whole app or a part of it.

`<StrictMode>` is a tool for finding common bugs in your components early during development. It does not run in production.

```tsx
<StrictMode>
  <App />
</StrictMode>
```

---

## Reference

### `<StrictMode>`

Use `StrictMode` to enable additional development behaviors and warnings for the component tree inside it:

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const root = createRoot(document.getElementById('root')!);
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

Strict Mode enables these development-only behaviors:
- Your components **re-render an extra time** to find bugs caused by impure rendering.
- Your components **re-run Effects an extra time** to find bugs caused by missing Effect cleanup.
- Your components **re-run ref callbacks an extra time** to find bugs caused by missing ref cleanup.
- Your components are **checked for deprecated APIs**.

#### Props

`StrictMode` accepts no props.

#### Caveats

- You cannot opt out of Strict Mode inside a tree wrapped in `<StrictMode>`. This ensures all components inside are thoroughly checked.

---

## Usage

### Enabling Strict Mode for your entire app

To catch common bugs early, wrap your root component with `<StrictMode>` when you render it:

```tsx {6,8}
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const root = createRoot(document.getElementById('root')!);
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

We recommend wrapping your entire app in Strict Mode, especially for new apps. 

> **Note:**
> Strict Mode checks run **only in development**. They help find bugs that can be tricky to reproduce in production, letting you fix them before users notice.

---

### Enabling Strict Mode for part of the app

You can also enable Strict Mode for just a specific section of your application:

```tsx {7,12}
import { StrictMode } from 'react';

function App() {
  return (
    <>
      <Header />
      <StrictMode>
        <main>
          <Sidebar />
          <Content />
        </main>
      </StrictMode>
      <Footer />
    </>
  );
}
```

In this example, Strict Mode checks will not run on `Header` and `Footer`. However, they will run on `Sidebar`, `Content`, and all components inside them.

---

### Fixing bugs found by double rendering in development

React assumes that every component is a **pure function**. This means a component must always return the exact same JSX given the same props, state, and context.

If a component breaks this rule, it behaves unpredictably. To help you find impure code, Strict Mode calls your component functions **twice in development**. 

If a function is pure, running it twice changes nothing. But if it is impure (for example, if it modifies data it receives), running it twice makes the bug obvious.

#### Example of a bug found by double rendering

Here is a `StoryTray` component that adds a "Create Story" item directly to the `stories` array:

```tsx
export default function StoryTray({ stories }) {
  const items = stories;
  items.push({ id: 'create', label: 'Create Story' });
  return (
    <ul>
      {items.map(story => (
        <li key={story.id}>
          {story.label}
        </li>
      ))}
    </ul>
  );
}
```

Because `StoryTray` directly mutates the `stories` prop array, running it multiple times keeps adding extra "Create Story" items. 

#### The Fix

To fix this, make a copy of the array and modify the copy instead of the original:

```tsx
export default function StoryTray({ stories }) {
  const items = stories.slice(); // Clone the array
  // ✅ Good: Pushing into a new array copy
  items.push({ id: 'create', label: 'Create Story' });
  return (
    <ul>
      {items.map(story => (
        <li key={story.id}>
          {story.label}
        </li>
      ))}
    </ul>
  );
}
```

Strict Mode immediately calls your rendering function twice, showing you mistakes right away so you can fix them before they reach production.

---

### Fixing bugs found by re-running Effects in development

Effects have setup code and optional cleanup code. Normally, React runs setup when a component mounts and cleanup when it unmounts.

When Strict Mode is on, React runs **one extra setup and cleanup cycle in development** for every Effect. This helps reveal subtle bugs like missing cleanups.

#### Example of a missing cleanup bug

Consider a chat connection Effect:

```tsx
export default function ChatRoom({ roomId }) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
  }, [roomId]);

  return <h1>Welcome to the {roomId} room!</h1>;
}
```

#### The Fix

If you switch rooms, connections keep growing because the Effect lacks a cleanup function. Add a cleanup function to disconnect when the room changes:

```tsx
export default function ChatRoom({ roomId }) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]);

  return <h1>Welcome to the {roomId} room!</h1>;
}
```

Strict Mode immediately runs the extra setup and cleanup cycle in development, helping you notice missing cleanup logic right away.

---

### Fixing bugs found by re-running ref callbacks in development

Callback refs also have setup and cleanup logic. When Strict Mode is on, React runs **one extra setup and cleanup cycle in development** for every callback `ref`.

#### Example of a missing ref cleanup bug

Consider a ref callback that adds elements to an array without removing them:

```tsx
<li
  key={cat.src}
  ref={(node) => {
    const list = itemsRef.current;
    const item = { cat, node };
    list.push(item);
    return () => {
      // 🚩 No cleanup! This causes a memory leak.
    };
  }}
>
  <img src={cat.src} />
</li>
```

#### The Fix

Return a cleanup function that removes the item from the list when the element unmounts:

```tsx
<li
  key={cat.src}
  ref={(node) => {
    const list = itemsRef.current;
    const item = { cat, node };
    list.push(item);
    return () => {
      list.splice(list.indexOf(item), 1);
    };
  }}
>
  <img src={cat.src} />
</li>
```

Strict Mode confirms that your ref callbacks clean up correctly, preventing memory leaks in production.

---

### Fixing deprecation warnings enabled by Strict Mode

React warns if any component inside a `<StrictMode>` tree uses deprecated APIs, such as legacy class lifecycle methods (`UNSAFE_componentWillMount`). Updating these to modern standards ensures your app stays up to date.
