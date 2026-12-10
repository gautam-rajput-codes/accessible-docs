# Using TypeScript

> **In this page:**
> * Learn how to set up TypeScript in a React project.
> * Type your React components, props, and built-in Hooks.
> * Use helpful React types for DOM events, children, and styles.

TypeScript is a popular tool that adds type definitions to JavaScript code. TypeScript supports JSX out of the box. You can get full React support by adding `@types/react` and `@types/react-dom` to your project.

## Installation

All production-grade React frameworks support TypeScript. Follow your framework's guide to get started:

- [Next.js](https://nextjs.org/docs/app/building-your-application/configuring/typescript)
- [Remix](https://remix.run/docs/en/1.19.2/guides/typescript)
- [Gatsby](https://www.gatsbyjs.com/docs/how-to/custom-configuration/typescript/)
- [Expo](https://docs.expo.dev/guides/typescript/)

### Adding TypeScript to an existing React project

To install React's type definitions in an existing project, run:

```bash
npm install --save-dev @types/react @types/react-dom
```

Next, make sure these two compiler options are set in your `tsconfig.json` file:

1. `dom` must be included in `lib`. (If no `lib` option is specified, `dom` is included by default).
2. `jsx` must be set to a valid option. `preserve` works for most applications. If you publish a library, check the `jsx` documentation for guidance.

## TypeScript with React Components

> **Note:** Every file with JSX must use the `.tsx` file extension. This tells TypeScript that the file contains JSX.

Writing TypeScript with React is very similar to writing JavaScript. The main difference is that you can add types to your component props. This helps catch bugs early and gives you helpful hints in your editor.

Here is how you can type the `title` prop directly inside the component:

```tsx
function MyButton({ title }: { title: string }) {
  return (
    <button>{title}</button>
  );
}

export default function MyApp() {
  return (
    <div>
      <h1>Welcome to my app</h1>
      <MyButton title="I'm a button" />
    </div>
  );
}
```

> **Note:** Online sandboxes can display TypeScript code, but they do not run the background type-checker. To test type errors, use the TypeScript Playground or a fully-featured local editor.

For components with multiple props, inline types can get messy. Instead, you can use an `interface` or a `type` to describe your props:

```tsx
interface MyButtonProps {
  /** The text to display inside the button */
  title: string;
  /** Whether the button can be interacted with */
  disabled: boolean;
}

function MyButton({ title, disabled }: MyButtonProps) {
  return (
    <button disabled={disabled}>{title}</button>
  );
}

export default function MyApp() {
  return (
    <div>
      <h1>Welcome to my app</h1>
      <MyButton title="I'm a disabled button" disabled={true} />
    </div>
  );
}
```

You can describe props using simple or complex object types. Learn more in the [Object Types](https://www.typescriptlang.org/docs/handbook/2/objects.html) guide. You can also use [Union Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#union-types) when a prop can be one of several different types.

## Example Hooks

The `@types/react` package includes built-in types for React Hooks. TypeScript automatically infers the types in most cases, so you rarely need to write them out manually. 

Here are examples of how to type common Hooks.

### `useState`

The `useState` Hook looks at your initial state value to figure out its type. For example:

```ts
// Infers the type as boolean
const [enabled, setEnabled] = useState(false);
```

Here, `enabled` is a `boolean`, and `setEnabled` accepts a boolean or a function that returns one. If you want to be explicit, you can pass a type argument:

```ts
// Explicitly sets the type to boolean
const [enabled, setEnabled] = useState<boolean>(false);
```

Explicit types are especially helpful when using union types. For example, when a state can be one of several strings:

```ts
type Status = "idle" | "loading" | "success" | "error";

const [status, setStatus] = useState<Status>("idle");
```

You can also group related state into an object type:

```ts
type RequestState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success', data: any }
  | { status: 'error', error: Error };

const [requestState, setRequestState] = useState<RequestState>({ status: 'idle' });
```

### `useReducer`

The `useReducer` Hook takes a reducer function and an initial state. TypeScript infers the reducer types from the initial state, but you can also provide explicit types:

```tsx
import { useReducer } from 'react';

interface State {
   count: number;
};

type CounterAction =
  | { type: "reset" }
  | { type: "setCount"; value: State["count"] };

const initialState: State = { count: 0 };

function stateReducer(state: State, action: CounterAction): State {
  switch (action.type) {
    case "reset":
      return initialState;
    case "setCount":
      return { ...state, count: action.value };
    default:
      throw new Error("Unknown action");
  }
}

export default function App() {
  const [state, dispatch] = useReducer(stateReducer, initialState);

  const addFive = () => dispatch({ type: "setCount", value: state.count + 5 });
  const reset = () => dispatch({ type: "reset" });

  return (
    <div>
      <h1>Welcome to my counter</h1>
      <p>Count: {state.count}</p>
      <button onClick={addFive}>Add 5</button>
      <button onClick={reset}>Reset</button>
    </div>
  );
}
```

Key parts of this example:
- `interface State` describes the state shape.
- `type CounterAction` describes the possible actions.
- `const initialState: State` provides the initial state type.
- `stateReducer(state: State, action: CounterAction): State` types the function arguments and return value.

### `useContext`

The `useContext` Hook passes data down the component tree without passing props manually. TypeScript infers the context value type from what you pass to `createContext`:

```tsx
import { createContext, useContext, useState } from 'react';

type Theme = "light" | "dark" | "system";
const ThemeContext = createContext<Theme>("system");

const useGetTheme = () => useContext(ThemeContext);

export default function MyApp() {
  const [theme, setTheme] = useState<Theme>('light');

  return (
    <ThemeContext value={theme}>
      <MyComponent />
    </ThemeContext>
  );
}

function MyComponent() {
  const theme = useGetTheme();

  return (
    <div>
      <p>Current theme: {theme}</p>
    </div>
  );
}
```

If your context does not have a sensible default and starts as `null`, you must include `null` in the type definition:

```ts
type ComplexObject = {
  kind: string;
};

const Context = createContext<ComplexObject | null>(null);
```

To make it easy to use without checking for `null` everywhere, write a custom Hook that throws an error if the context is missing:

```ts
const useGetComplexObject = () => {
  const object = useContext(Context);
  if (!object) {
    throw new Error("useGetComplexObject must be used within a Provider");
  }
  return object;
};
```

### `useMemo` and `useCallback`

> **Note:** The [React Compiler](https://react.dev/learn/react-compiler) automatically memoizes values and functions, which reduces the need for manual `useMemo` and `useCallback` calls.

Both Hooks infer their return types from the function you pass them. For `useMemo`:

```ts
const visibleTodos = useMemo(() => filterTodos(todos, tab), [todos, tab]);
```

For `useCallback`:

```ts
const handleClick = useCallback(() => {
  // ...
}, [todos]);
```

In TypeScript strict mode, you may need to add types to your event handler parameters inside `useCallback`:

```tsx
import { useState, useCallback } from 'react';

export default function Form() {
  const [value, setValue] = useState("Change me");

  const handleChange = useCallback<React.ChangeEventHandler<HTMLInputElement>>((event) => {
    setValue(event.currentTarget.value);
  }, [setValue]);

  return (
    <>
      <input value={value} onChange={handleChange} />
      <p>Value: {value}</p>
    </>
  );
}
```

## Useful Types

The `@types/react` package provides many useful types. You can explore them in [React's DefinitelyTyped folder](https://github.com/DefinitelyTyped/DefinitelyTyped/blob/master/types/react/index.d.ts).

### DOM Events

When working with DOM events, TypeScript often infers the event type automatically. If you extract an event handler function, you should type the event explicitly:

```tsx
import { useState } from 'react';

export default function Form() {
  const [value, setValue] = useState("Change me");

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    setValue(event.currentTarget.value);
  }

  return (
    <>
      <input value={value} onChange={handleChange} />
      <p>Value: {value}</p>
    </>
  );
}
```

If you need an event type not covered by standard helpers, use `React.SyntheticEvent`, which is the base type for all React events.

### Children

To describe component children, you can use two common types:

1. `React.ReactNode`: Covers all possible values that can be passed as children in JSX (elements, strings, numbers, fragments, etc.).
   ```ts
   interface ModalRendererProps {
     title: string;
     children: React.ReactNode;
   }
   ```

2. `React.ReactElement`: Covers only JSX elements (excluding primitive values like strings or numbers).
   ```ts
   interface ModalRendererProps {
     title: string;
     children: React.ReactElement;
   }
   ```

### Style Props

When writing inline styles, use `React.CSSProperties` to ensure you are passing valid CSS property names and values with editor auto-complete:

```ts
interface MyComponentProps {
  style: React.CSSProperties;
}
```

## Further Learning

- [The TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/) - Official documentation for TypeScript features.
- [TypeScript Release Notes](https://devblogs.microsoft.com/typescript/) - In-depth updates on new features.
- [React TypeScript Cheatsheet](https://react-typescript-cheatsheet.netlify.app/) - Community-maintained guide for edge cases.
- [TypeScript Community Discord](https://discord.com/invite/typescript) - A place to ask questions and get help.
