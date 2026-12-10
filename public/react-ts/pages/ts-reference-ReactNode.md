# ReactNode

> **In this page:**
> - What `ReactNode` is and what values it can represent.
> - How to use `ReactNode` for component `children` and async Server Components.
> - The differences between `ReactNode`, `ReactElement`, and `JSX.Element`.

`ReactNode` is a TypeScript type. It describes every single value that React is able to render on the screen. 

Think of `ReactNode` as a checklist of all valid children in React. It includes:

- `ReactElement` (created by writing JSX or calling `createElement`)
- `string` (text)
- `number`
- `bigint`
- `boolean` (`true` and `false`, which render as nothing)
- `null`
- `undefined`
- `Iterable<ReactNode>` (such as arrays of nodes)
- `ReactPortal`
- `Promise<ReactNode>` (used for async Server Components, where React unwraps the promise via Suspense)

## Parameters

`ReactNode` does not take any parameters.

## Usage

### Typing `children`

The most common place to use `ReactNode` is when typing component `children`.

```tsx
import { ReactNode } from "react";

interface Props {
  children?: ReactNode;
}

function Component({ children }: Props) {
  return children;
}
```

Because of this, `<Component>` accepts anything that React can render:

```tsx
function Examples() {
  return (
    <>
      <Component>
        <div>Hello</div>
      </Component>
      <Component>Hello</Component>
      <Component>{123}</Component>
      <Component>{42n}</Component>
      <Component>
        <>Hello</>
      </Component>
      <Component>{true}</Component>
      <Component>{null}</Component>
      <Component>{undefined}</Component>
      <Component>{[1, 2, 3]}</Component>
    </>
  );
}
```

### Async Server Components

A Server Component can be `async` and return a `Promise<ReactNode>`. React waits for and unwraps this promise through the nearest `<Suspense>` boundary:

```tsx
// Server Component
async function UserProfile({ userId }: { userId: string }) {
  const user = await fetchUser(userId);
  return <p>{user.name}</p>;
}

function Page() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <UserProfile userId="42" />
    </Suspense>
  );
}
```

You can also pass a bare `Promise<ReactNode>` directly as children. This is useful for streaming patterns where the parent starts the fetch and the child resolves it:

```tsx
function Page() {
  const userPromise = fetchUser(); // Promise<ReactNode>
  return <Suspense fallback={<Loading />}>{userPromise}</Suspense>;
}
```

## `ReactNode` vs `ReactElement` vs `JSX.Element`

People often confuse these three types because they all appear when writing JSX. However, they mean different things:

- **`ReactNode`**: The broadest type. It covers anything React can render, including primitives, `null`, arrays, and elements.
- **`ReactElement`**: Describes an object produced by JSX or `createElement`. It has `type`, `props`, and `key`. A plain `string` is **not** a `ReactElement`.
- **`React.JSX.Element`**: Essentially `ReactElement<any, any>`. This is what the JSX transform automatically infers for a JSX expression.

### Use `ReactNode` for `children`

`ReactNode` is the correct choice for any prop that receives children or general content. This is because users might pass a string, an element, or even `null`:

```tsx
type Props = { content: ReactNode };

<MyComponent content="hello" />          // ✅ string is a ReactNode
<MyComponent content={<span>hi</span>} /> // ✅ element is a ReactNode
<MyComponent content={null} />           // ✅ null is a ReactNode
```

### Don't use `ReactNode` as a component return type

A component's return type should match what React allows components to return, not what they accept as children. 

Returning a plain `ReactNode` includes types like `bigint` or `Promise<ReactNode>`, which are too broad for a standard JSX component return type. Instead, let TypeScript infer the return type automatically, or use `React.JSX.Element` / `ReactElement` if you need an explicit annotation:

```tsx
// 👎 Too broad. This can cause issues in JSX.
const MyComponent = (): ReactNode => "hello";

// 👍 Let TypeScript infer the return type.
const MyComponent = () => "hello";

// 👍 Explicitly typed return.
const MyComponent = (): React.JSX.Element => <span>hello</span>;
```
