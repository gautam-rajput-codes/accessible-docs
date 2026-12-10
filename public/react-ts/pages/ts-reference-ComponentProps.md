# ComponentProps<ElementType>

> **In this page:**
> - Learn how `ComponentProps<ElementType>` extracts valid props from elements and components.
> - Compare the three utility types: `ComponentProps`, `ComponentPropsWithRef`, and `ComponentPropsWithoutRef`.
> - See code examples for getting element props and inferring component or individual prop types.

`ComponentProps<ElementType>` creates a TypeScript type containing all valid props for an HTML element or a React component.

The `@types/react` library provides three related utilities:

| Type | What it gives you |
| --- | --- |
| `ComponentProps<T>` | The props as declared by the component or element. |
| `ComponentPropsWithRef<T>` | Same as `ComponentProps<T>`, plus `ref` for class components. For function components in React 19, this is identical to `ComponentProps<T>` because `ref` is now a regular prop. |
| `ComponentPropsWithoutRef<T>` | `ComponentProps<T>` with any `ref` prop removed. Use this when you spread props onto a child element and do not want `ref` to leak. |

> **Note:**
> **React 19+:** `ComponentProps<T>` is usually all you need. `ref` acts as a regular prop for function components. Use `ComponentPropsWithoutRef<T>` only when you need to remove `ref` during prop spreading.
> 
> **React ≤18:** Use `ComponentPropsWithRef<T>` when forwarding refs, and `ComponentPropsWithoutRef<T>` when refs are not forwarded.

## Parameters

- `ElementType`: The target element type. This can be:
  - An HTML or SVG element string literal, such as `"div"`, `"h1"`, or `"path"`.
  - A component type, such as `typeof Component`.

## Usage

### Get all valid props of an element

You can use `ComponentProps<ElementType>` to build a type that includes all valid `div` props.

```tsx
interface Props extends ComponentProps<"div"> {
  text: string;
}

function Component({ className, children, text, ...props }: Props) {
  // `props` includes all valid `div` props (minus the ones destructured above)
}
```

### Infer component props type

Sometimes you need to find the prop types of an existing component.

```tsx
interface Props {
  text: string;
}

function Component(props: Props) {
  // ...
}

type MyType = ComponentProps<typeof Component>;
//     ^? type MyType = Props
```

#### Infer a specific prop type

You can also extract the type of a single prop. 

Imagine you use an `<Icon>` component from an external library, and it takes a `name` prop. Instead of guessing or hardcoding the allowed strings, you can infer the type directly from the component:

```tsx
import { Icon } from "component-library";

type IconName = ComponentProps<typeof Icon>["name"];
//       ^? type IconName = "warning" | "checkmark"
```
