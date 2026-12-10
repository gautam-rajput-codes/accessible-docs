# forwardRef/createRef

> **In this page:**
> - How to pass refs as props in React 19+
> - How to use legacy `forwardRef` and `createRef` in older React versions
> - How to handle refs with generic components in TypeScript

For `useRef`, check the [Hooks section](/docs/basic/getting-started/hooks#useref).

## Passing Refs as Props (Recommended for React 19+)

In React 19 and newer versions, you can access `ref` directly as a regular prop in function components. You do not need the `forwardRef` wrapper anymore.

### Option 1: Inherit All Props from a Native Element

Use `ComponentPropsWithRef` to inherit all standard props from a native element like an input.

```tsx
import { ComponentPropsWithRef, useRef } from "react";

function MyInput(props: ComponentPropsWithRef<"input">) {
  return <input {...props} />;
}

// Usage in parent component
function Parent() {
  const inputRef = useRef<HTMLInputElement>(null);

  return <MyInput ref={inputRef} placeholder="Type here..." />;
}
```

### Option 2: Explicit Typing

If your component has custom props and you want fine-grained control, you can type the ref explicitly:

```tsx
import { Ref, useRef } from "react";

interface MyInputProps {
  placeholder: string;
  ref: Ref<HTMLInputElement>;
}

function MyInput(props: MyInputProps) {
  return <input {...props} />;
}

// Usage in parent component
function Parent() {
  const inputRef = useRef<HTMLInputElement>(null);

  return <MyInput ref={inputRef} placeholder="Type here..." />;
}
```

> **Note:** Read more in [Wrapping/Mirroring a HTML Element](/docs/basic/getting-started/patterns_by_usecase#wrappingmirroring-a-html-element).

## Legacy Approaches (Pre-React 19)

### Using forwardRef

If you are using React 18 or older, you need to use `forwardRef`:

```tsx
import { forwardRef, ReactNode } from "react";

interface Props {
  children?: ReactNode;
  type: "submit" | "button";
}
export type Ref = HTMLButtonElement;

export const FancyButton = forwardRef<Ref, Props>((props, ref) => (
  <button ref={ref} className="MyClassName" type={props.type}>
    {props.children}
  </button>
));
```

> **Note:** The `ref` you receive from `forwardRef` is mutable by default so you can assign to it if needed. This was done [on purpose](https://github.com/DefinitelyTyped/DefinitelyTyped/pull/43265/).
> 
> If you want to make it immutable, you can use `React.Ref` explicitly:

```tsx
import { forwardRef, ReactNode, Ref } from "react";

interface Props {
  children?: ReactNode;
  type: "submit" | "button";
}

export const FancyButton = forwardRef(
  (
    props: Props,
    ref: Ref<HTMLButtonElement>, // <-- explicit immutable ref type
  ) => (
    <button ref={ref} className="MyClassName" type={props.type}>
      {props.children}
    </button>
  ),
);
```

If you need to grab props from a component that forwards refs, use [`ComponentPropsWithRef`](https://github.com/DefinitelyTyped/DefinitelyTyped/blob/a05cc538a42243c632f054e42eab483ebf1560ab/types/react/index.d.ts#L770).

### Using createRef

`createRef` is mostly used for class components. Function components should use `useRef` instead.

```tsx
import { createRef, PureComponent } from "react";

class CssThemeProvider extends PureComponent<Props> {
  private rootRef = createRef<HTMLDivElement>();

  render() {
    return <div ref={this.rootRef}>{this.props.children}</div>;
  }
}
```

## Generic Components with Refs

Generic components usually need manual ref handling because TypeScript cannot automatically infer their types. Here are the main approaches:

Read more context in [this article](https://fettblog.eu/typescript-react-generic-forward-refs/).

### Option 1: Wrapper Component

The simplest approach is to handle refs manually through regular props:

```tsx
interface ClickableListProps<T> {
  items: T[];
  onSelect: (item: T) => void;
  mRef?: React.Ref<HTMLUListElement> | null;
}

export function ClickableList<T>(props: ClickableListProps<T>) {
  return (
    <ul ref={props.mRef}>
      {props.items.map((item, i) => (
        <li key={i}>
          <button onClick={() => props.onSelect(item)}>Select</button>
          {item}
        </li>
      ))}
    </ul>
  );
}
```

### Option 2: Redeclare forwardRef

To use true `forwardRef` behavior with generics, you can extend the module declaration:

```tsx
// Redeclare forwardRef to support generics
declare module "react" {
  function forwardRef<T, P = {}>(
    render: (props: P, ref: React.Ref<T>) => React.ReactElement | null,
  ): (props: P & React.RefAttributes<T>) => React.ReactElement | null;
}

// Now you can use forwardRef with generics normally
import { forwardRef, ForwardedRef } from "react";

interface ClickableListProps<T> {
  items: T[];
  onSelect: (item: T) => void;
}

function ClickableListInner<T>(
  props: ClickableListProps<T>,
  ref: ForwardedRef<HTMLUListElement>,
) {
  return (
    <ul ref={ref}>
      {props.items.map((item, i) => (
        <li key={i}>
          <button onClick={() => props.onSelect(item)}>Select</button>
          {item}
        </li>
      ))}
    </ul>
  );
}

export const ClickableList = forwardRef(ClickableListInner);
```

### Option 3: Call Signature

If you need both generic support and proper `forwardRef` behavior with full type inference, use a call signature:

```tsx
// Add to your type definitions (e.g. in `index.d.ts` file)
interface ForwardRefWithGenerics extends React.FC<WithForwardRefProps<Option>> {
  <T extends Option>(
    props: WithForwardRefProps<T>,
  ): ReturnType<React.FC<WithForwardRefProps<T>>>;
}

export const ClickableListWithForwardRef: ForwardRefWithGenerics =
  forwardRef(ClickableList);
```

Credits: [https://stackoverflow.com/a/73795494](https://stackoverflow.com/a/73795494)

> **Note:** Option 1 is usually enough and easier to read. Use Option 2 when you specifically need `forwardRef` behavior. Use Option 3 for advanced library scenarios that need both generics and full type inference.

## Additional Resources

- [React refs with TypeScript](https://medium.com/@martin_hotell/react-refs-with-typescript-a32d56c4d315)
- [Conditional rendering with forwardRef](https://github.com/typescript-cheatsheets/react/issues/167)

---

[Something to add? File an issue](https://github.com/typescript-cheatsheets/react/issues/new)
