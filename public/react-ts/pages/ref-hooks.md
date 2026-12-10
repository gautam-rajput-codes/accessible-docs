# Built-in React Hooks

> **In this page:**
> - Learn about React's built-in Hooks for state, context, refs, and effects.
> - Discover performance optimization Hooks and other advanced tools.
> - See how to combine them or build your own custom Hooks.

> **Note:** Hooks let you use different React features inside your components. You can use the built-in Hooks or combine them to create your own.

---

## State Hooks

State lets a component remember information, such as user input. For example, a form can store an input value, and an image gallery can store the active image index.

To add state, use one of these Hooks:

* `useState`: Declares a state variable that you can update directly.
* `useReducer`: Declares a state variable with update logic inside a reducer function.
* `useOptimistic`: Lets you show temporary state while an async action is pending.

```tsx
function ImageGallery() {
  const [index, setIndex] = useState(0);
  // ...
}
```

---

## Context Hooks

Context lets a component receive information from distant parent components without passing props down manually. For example, your app can pass a UI theme to all nested components.

* `useContext`: Reads and subscribes to a context.

```tsx
function Button() {
  const theme = useContext(ThemeContext);
  // ...
}
```

---

## Ref Hooks

Refs let a component hold information that does not trigger a re-render when changed, such as a DOM node or a timeout ID. Refs act as an escape hatch to work with non-React systems or browser APIs.

* `useRef`: Declares a ref to hold any value, most commonly a DOM node.
* `useImperativeHandle`: Customizes the ref exposed by your component. This is rarely used.

```tsx
function Form() {
  const inputRef = useRef(null);
  // ...
}
```

---

## Effect Hooks

Effects let a component connect to and synchronize with external systems, such as network connections, browser DOM elements, animations, or non-React widgets.

* `useEffect`: Connects a component to an external system.

```tsx
function ChatRoom({ roomId }) {
  useEffect(() => {
    const connection = createConnection(roomId);
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]);
  // ...
}
```

> **Common Pitfall:** Effects are an escape hatch from the React paradigm. Do not use Effects to manage your app's normal data flow. If you are not interacting with an external system, you might not need an Effect.

There are two rarely used variations of `useEffect` with different timing:

* `useLayoutEffect`: Fires before the browser repaints the screen. Use this to measure layout.
* `useInsertionEffect`: Fires before React makes changes to the DOM. Libraries use this to insert dynamic CSS.

You can also separate events from Effects:

* `useEffectEvent`: Creates a non-reactive event to call from inside an Effect.

---

## Performance Hooks

You can optimize rendering performance by skipping unnecessary work, such as reusing cached calculations or skipping re-renders when data has not changed.

To skip calculations and re-renders:

* `useMemo`: Caches the result of an expensive calculation.
* `useCallback`: Caches a function definition before passing it to an optimized component.

```tsx
function TodoList({ todos, tab, theme }) {
  const visibleTodos = useMemo(() => filterTodos(todos, tab), [todos, tab]);
  // ...
}
```

To prioritize rendering and keep the UI responsive:

* `useTransition`: Marks a state update as non-blocking so other updates can interrupt it.
* `useDeferredValue`: Defers updating a non-critical part of the user interface.

---

## Other Hooks

These advanced Hooks are mainly for library authors and are rarely needed in regular application code:

* `useDebugValue`: Customizes the label shown in React DevTools for custom Hooks.
* `useId`: Associates a unique ID with a component, often used for accessibility attributes.
* `useSyncExternalStore`: Lets a component subscribe to an external data store.
* `useActionState`: Manages state updates for actions.

---

## Custom Hooks

You can also create your own custom Hooks as regular JavaScript or TypeScript functions to share logic between components.
