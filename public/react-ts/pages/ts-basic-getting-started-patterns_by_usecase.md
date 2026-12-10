# Useful Patterns by Use Case

> **In this page:**
> - Learn how to wrap HTML elements and components with correct TypeScript types.
> - Explore advanced patterns like polymorphic components, generic components, and prop narrowing.
> - Handle component children, exceptions, and props with clarity and safety.

## Wrapping and Mirroring

### Wrapping an HTML Element

If you want to build a custom `<Button>` component that takes all standard HTML button props plus some extra custom props, extend `React.ComponentPropsWithoutRef<'button'>`.

```tsx
// usage
function App() {
  // TypeScript will catch invalid attribute types
  return <Button type="button"> text </Button>;
}

// implementation
export interface ButtonProps extends React.ComponentPropsWithoutRef<"button"> {
  specialProp?: string;
}

export function Button(props: ButtonProps) {
  const { specialProp, ...rest } = props;
  // do something with specialProp
  return <button {...rest} />;
}
```

> **Note:** For most use cases, you do not need refs. When building reusable component libraries, use `forwardRef` and `ComponentPropsWithRef` to expose the underlying DOM node.

<details>
<summary>Why use ComponentProps instead of other approaches?</summary>

You can use `ComponentProps` to be explicit about refs. Alternatively, `React.ButtonHTMLAttributes<HTMLButtonElement>` works well too. Avoid `React.HTMLProps` because it infers too-wide types like `string` for button types.

</details>

### Wrapping a Component

If you want to wrap another React component whose underlying props are not directly exposed, you can infer them.

```tsx
import { CSSProperties } from "react";

const Box = (props: CSSProperties) => <div style={props} />;

const Card = (
  { title, children, ...props }: { title: string } & $ElementProps<typeof Box>,
) => (
  <Box {...props}>
    {title}: {children}
  </Box>
);
```

In React 19, `ref` is a regular prop on function components, so `forwardRef` is no longer needed:

```tsx
import { Ref, ReactNode } from "react";

type Props = {
  children: ReactNode;
  type: "submit" | "button";
  ref?: Ref<HTMLButtonElement>;
};

export const FancyButton = ({ ref, children, type }: Props) => (
  <button ref={ref} className="MyCustomButtonClass" type={type}>
    {children}
  </button>
);
```

## Polymorphic Components (Using `as` Props)

Polymorphic components allow you to pass a component or HTML tag to be rendered using an `as` prop. `React.ElementType` is useful here.

```tsx
function PassThrough(props: { as: React.ElementType<any> }) {
  const { as: Component } = props;

  return <Component />;
}
```

## Generic Components

You can create generic components in TypeScript to gain reusable type safety for props, state, and internal variables.

```tsx
import { ReactNode, useState } from "react";

interface Props<T> {
  items: T[];
  renderItem: (item: T) => ReactNode;
}

function List<T>(props: Props<T>) {
  const { items, renderItem } = props;
  const [state, setState] = useState<T[]>([]);
  return (
    <div>
      {items.map(renderItem)}
      <button onClick={() => setState(items)}>Clone</button>
      {JSON.stringify(state, null, 2)}
    </div>
  );
}
```

You can use arrow functions with generics too. Make sure to use `<T extends unknown>` or `<T,>` to avoid confusing the TSX parser:

```tsx
const List = <T extends unknown>(props: Props<T>) => {
  const { items, renderItem } = props;
  const [state, setState] = useState<T[]>([]);
  return (
    <div>
      {items.map(renderItem)}
      <button onClick={() => setState(items)}>Clone</button>
      {JSON.stringify(state, null, 2)}
    </div>
  );
};
```

Classes also support generics, but static members cannot reference class type parameters directly. Convert static functions to use their own type parameters if needed:

```tsx
class List<T> extends React.PureComponent<Props<T>, State<T>> {
  static getDerivedStateFromProps<T>(props: Props<T>, state: State<T>) {
    return { items: props.items };
  }
}
```

## Typing Component Children

You can type the structure of children (such as a single child or a fixed tuple of children):

```ts
type OneChild = React.ReactNode;
type TwoChildren = [React.ReactNode, React.ReactNode];
type NumbersChildren = number[];
```

> **Note:** TypeScript cannot easily restrict children to exact component types (like ensuring only `<Route>` goes inside `<Routes>`), because JSX expressions evaluate to a generic `React.JSX.Element`.

## Type Narrowing Based on Props

You can use function overloads and type guards so that passing certain props (like `href`) correctly changes the allowed attributes.

```tsx
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  href?: undefined;
};

type AnchorProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href?: string;
};

type Overload = {
  (props: ButtonProps): React.JSX.Element;
  (props: AnchorProps): React.JSX.Element;
};

const hasHref = (props: ButtonProps | AnchorProps): props is AnchorProps =>
  "href" in props;

const Button: Overload = (props: ButtonProps | AnchorProps) => {
  if (hasHref(props)) return <a {...props} />;
  return <button {...props} />;
};
```

### Discriminated Unions

Discriminated unions let you handle different event shapes or prop sets safely using a shared literal property like `type` or `isArray`:

```tsx
type UserTextEvent = {
  type: "TextEvent";
  value: string;
  target: HTMLInputElement;
};
type UserMouseEvent = {
  type: "MouseEvent";
  value: [number, number];
  target: HTMLElement;
};
type UserEvent = UserTextEvent | UserMouseEvent;

function handle(event: UserEvent) {
  if (event.type === "TextEvent") {
    event.value; // string
    event.target; // HTMLInputElement
    return;
  }
  event.value; // [number, number]
  event.target; // HTMLElement
}
```

## Props Patterns

### One or the Other (Exclusive Props)

To allow either `foo` or `bar`, but not both at the same time, use `never`:

```tsx
type Props1 = { foo: string; bar?: never };
type Props2 = { bar: string; foo?: never };

const OneOrTheOther = (props: Props1 | Props2) => {
  if ("foo" in props && typeof props.foo === "string") {
    return <>{props.foo}</>;
  }
  return <>{props.bar}</>;
};
```

Alternatively, use a discriminant prop like `type`:

```tsx
type Props1 = { type: "foo"; foo: string };
type Props2 = { type: "bar"; bar: string };

const OneOrTheOther = (props: Props1 | Props2) => {
  if (props.type === "foo") {
    return <>{props.foo}</>;
  }
  return <>{props.bar}</>;
};
```

### Pass All or Nothing

To require either all key props or none at all, you can use `Record<string, never>` or group required props into an optional object:

```tsx
interface Props {
  obj?: {
    a: string;
    b: string;
  };
}

const AllOrNothing = (props: Props) => {
  if (props.obj) {
    return <>{props.obj.a}</>;
  }
  return <>Nothing</>;
};
```

### Pass One Only If Another Is Passed

To make a prop like `expanded` available only when `truncate` is also passed, use function overloads:

```tsx
import { ReactNode } from "react";

interface CommonProps {
  children?: ReactNode;
}

type NoTruncateProps = CommonProps & { truncate?: false };
type TruncateProps = CommonProps & { truncate: true; expanded?: boolean };

function Text(props: NoTruncateProps): React.JSX.Element;
function Text(props: TruncateProps): React.JSX.Element;
function Text(props: CommonProps & { truncate?: boolean; expanded?: boolean }) {
  const { children, truncate, expanded, ...otherProps } = props;
  const classNames = truncate ? "truncate" : "";
  return (
    <div className={classNames} aria-expanded={!!expanded} {...otherProps}>
      {children}
    </div>
  );
}
```

### Omitting Props

When extending HTML elements, you can use `Omit` to remove conflicting props:

```tsx
export interface Props {
  label: React.ReactNode;
}

export const Checkbox = (
  props: Props & Omit<React.HTMLProps<HTMLInputElement>, "label">,
) => {
  const { label } = props;
  return (
    <div className="Checkbox">
      <label className="Checkbox-label">
        <input type="checkbox" {...props} />
      </label>
      <span>{label}</span>
    </div>
  );
};
```

### Extracting Prop Types

You can extract the prop types of a component using `React.ComponentProps`:

```tsx
const defaultProps: React.ComponentProps<typeof Modal> = {
  title: "Hello World",
  visible: true,
};
```

### Render Props

Where possible, prefer using Hooks instead of render props. If you use render props or elements, `ReactNode` is ideal:

```tsx
import { ReactNode } from "react";

interface Props {
  label?: ReactNode;
  children?: ReactNode;
}

const Card = ({ children, label }: Props) => {
  return (
    <div>
      {label && <div>{label}</div>}
      {children}
    </div>
  );
};
```

## Handling Exceptions

Instead of throwing errors, you can return error objects or result types so that callers are forced to handle them safely:

```ts
class InvalidDateFormatError extends RangeError {}
class DateIsInFutureError extends RangeError {}

function parse(
  date: string,
): Date | InvalidDateFormatError | DateIsInFutureError {
  if (!isValid(date))
    return new InvalidDateFormatError("not a valid date format");
  if (isInFuture(date)) return new DateIsInFutureError("date is in the future");
  // ...
}

let result = parse("mydate");

if (result instanceof InvalidDateFormatError) {
  console.error("invalid date format", result.message);
} else if (result instanceof DateIsInFutureError) {
  console.warn("date is in future", result.message);
} else {
  // use result safely
}
```
