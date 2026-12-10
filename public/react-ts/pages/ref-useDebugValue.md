# useDebugValue

> **In this page:**
> - Learn how to add custom labels to custom hooks in React DevTools.
> - Understand how to pass values and formatting functions to `useDebugValue`.
> - Learn when and why to use `useDebugValue` for shared libraries and complex state.

## Reference

### `useDebugValue(value, format?)`

Call `useDebugValue` at the top level of your custom hook to display a readable debug value in React DevTools.

```tsx
import { useDebugValue } from 'react';

function useOnlineStatus() {
  // ...
  useDebugValue(isOnline ? 'Online' : 'Offline');
  // ...
}
```

#### Parameters

* `value`: The value you want to display in React DevTools. It can be any type.
* **optional** `format`: A formatting function. When you inspect the component, React DevTools runs this function with the `value` as its argument and shows the returned formatted value. If you omit this function, the original `value` is displayed directly.

#### Returns

`useDebugValue` does not return anything.

---

## Usage

### Adding a label to a custom hook

Call `useDebugValue` at the top level of your custom hook to show a clear debug label in React DevTools.

```tsx
import { useDebugValue } from 'react';

function useOnlineStatus() {
  // ...
  useDebugValue(isOnline ? 'Online' : 'Offline');
}
```

When you inspect a component that uses `useOnlineStatus`, React DevTools shows a label like `OnlineStatus: "Online"`.

Without `useDebugValue`, DevTools would only show the raw underlying data (such as `true` or `false`).

```tsx
import { useOnlineStatus } from './useOnlineStatus.js';

function StatusBar() {
  const isOnline = useOnlineStatus();
  return <h1>{isOnline ? '✅ Online' : '❌ Disconnected'}</h1>;
}

export default function App() {
  return <StatusBar />;
}
```

```tsx src/useOnlineStatus.js
import { useSyncExternalStore, useDebugValue } from 'react';

export function useOnlineStatus() {
  const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  useDebugValue(isOnline ? 'Online' : 'Offline');
  return isOnline;
}

function subscribe(callback) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}
```

> **Note:**
> Do not add debug values to every single custom hook. They are most useful for custom hooks inside shared libraries that have complex internal data structures which are hard to inspect.

---

### Deferring formatting of a debug value

You can pass a formatting function as the second argument to `useDebugValue`:

```tsx
useDebugValue(date, date => date.toDateString());
```

Your formatting function receives the debug value as its parameter and returns a formatted display value. React DevTools calls this function only when you inspect the component.

This helps you avoid running expensive formatting logic on every render. For example, if `date` is a Date object, this avoids calling `toDateString()` repeatedly unless the component is actually being inspected.
