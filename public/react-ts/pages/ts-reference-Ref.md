# Ref, RefObject, RefCallback

> **In this page:**
> - Learn the three ref types in React and TypeScript: `RefObject`, `RefCallback`, and `Ref`.
> - See how to type ref objects and callback refs cleanly.
> - Understand how to accept and forward refs as props in React 19.

The `@types/react` library provides three closely related ref types. Understanding how they work together helps you type your refs correctly in React 19, where `ref` is a regular prop on function components.

| Type | What it is | When to use |
| --- | --- | --- |
| `RefObject<T>` | An object with a `current: T` field. | The return type of `useRef` and `createRef`. Pass it as `ref={…}` to read or write `.current`. |
| `RefCallback<T>` | A function that receives the instance (or `null` when it unmounts). | Inline `ref={node => …}` callbacks. Can return a cleanup function in React 19+. |
| `Ref<T>` | `RefCallback<T> \| RefObject<T \| null> \| null`. | Use this as the **prop type** when accepting a ref from a parent component. The parent might pass either form. |

```ts
interface RefObject<T> {
  current: T;
}

type RefCallback<T> = (instance: T | null) => void | (() => void);

type Ref<T> = RefCallback<T> | RefObject<T | null> | null;
```

## `RefObject<T>`

`RefObject<T>` is what `useRef` and `createRef` return. TypeScript types its `.current` property based on the initial value you pass:

```tsx
import { useRef } from "react";

const inputRef = useRef<HTMLInputElement>(null);
//    ^? RefObject<HTMLInputElement | null>

const idRef = useRef(0);
//    ^? RefObject<number>
```

When you pass `null` as the initial value with a generic type, React manages `.current` for you. TypeScript types it as `T | null`, so you must check for null before using it:

```tsx
useEffect(() => {
  inputRef.current?.focus();
}, []);
```

> **Note:** `MutableRefObject<T>` still exists in `@types/react` for backwards compatibility, but it is deprecated. Use `RefObject<T>` instead.

## `RefCallback<T>`

Callback refs are useful when you need to run code the exact moment a DOM node is attached or detached. React calls the callback function with the node when it mounts, and with `null` when it unmounts:

```tsx
<div
  ref={(node) => {
    if (node) console.log("mounted", node);
    else console.log("unmounted");
  }}
/>
```

### Cleanup function in React 19

In React 19, a ref callback can return a cleanup function. React calls this cleanup function instead of calling the callback again with `null`. This makes ref callbacks work just like `useEffect`:

```tsx
<div
  ref={(node) => {
    const observer = new IntersectionObserver(/* ... */);
    observer.observe(node);
    return () => observer.disconnect();
  }}
/>
```

If your ref callback returns nothing, React uses the traditional behavior and calls it with `null` when the component unmounts.

## `Ref<T>` (The Union Type)

`Ref<T>` is the type you should use when your component **accepts** a ref as a prop. This is because a parent component might pass either a `RefObject` or a callback function.

```tsx
import { Ref } from "react";

type FancyInputProps = {
  ref?: Ref<HTMLInputElement>;
  placeholder?: string;
};

function FancyInput({ ref, placeholder }: FancyInputProps) {
  return <input ref={ref} placeholder={placeholder} className="fancy" />;
}
```

In React 19, this is all you need. The `ref` is a regular prop, so you do not need `forwardRef`.

### Forwarding a ref to a different element

If the ref you receive does not belong on your root element, you can pass it down to a child element. `Ref<T>` can be assigned to any element's `ref` prop as long as the type `T` matches:

```tsx
type LabelledInputProps = {
  label: string;
  ref?: Ref<HTMLInputElement>;
};

function LabelledInput({ label, ref }: LabelledInputProps) {
  return (
    <label>
      {label}
      <input ref={ref} />
    </label>
  );
}
```

## Related Types

- **`ForwardedRef<T>`**: The older `ref` parameter type used with `forwardRef` render functions. Only use this if you still rely on `forwardRef`; prefer `Ref<T>` on props instead.
- **`LegacyRef<T>`**: A deprecated alias for `Ref<T>`. String refs are no longer supported.
- **`ComponentRef<T>`**: The ref type accepted by a given component or element. For example, `ComponentRef<"input">` is `HTMLInputElement`. This helps you get the correct ref type without writing it out by hand.
- **`RefAttributes<T>`**: The prop object shape `{ ref?: Ref<T> }`. You rarely need this directly, as it is included inside `ComponentPropsWithRef`.
