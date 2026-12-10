# Function Components

> **In this page:**
> - Learn how to write basic React function components with TypeScript.
> - See different ways to type your component props.
> - Understand the pros and cons of using `React.FC`.

Function components are normal JavaScript functions. They take a `props` argument and return a JSX element.

## Basic Component Syntax

Here is the easiest way to write a function component and type its props:

```tsx
type AppProps = {
  message: string;
};

// Return type is automatically guessed (inferred) by TypeScript
const App = ({ message }: AppProps) => <div>{message}</div>;
```

> **Tip:** You can use [Paul Shen's VS Code Extension](https://marketplace.visualstudio.com/items?itemName=paulshen.paul-typescript-toolkit) to automate creating type definitions from props.

## Adding Explicit Return Types

If you want to make sure your component always returns a React element, you can annotate the return type explicitly:

```tsx
type AppProps = {
  message: string;
};

const App = ({ message }: AppProps): React.JSX.Element => <div>{message}</div>;
```

## Inline Types

You can also inline the prop types directly in the parameter list. This avoids naming a separate type, but can look a bit repetitive if props grow larger:

```tsx
const App = ({ message }: { message: string }) => <div>{message}</div>;
```

## Using `React.FunctionComponent` (`React.FC`)

You can also use `React.FunctionComponent` or its shortcut `React.FC`:

```tsx
const App: React.FunctionComponent<{ message: string }> = ({ message }) => (
  <div>{message}</div>
);

// Or using AppProps
const App: React.FC<AppProps> = ({ message }) => <div>{message}</div>;
```

> **Deep Dive:** Why `React.FC` is often not needed:
> 
> You may see `React.FC` in many older React and TypeScript codebases. However, the general consensus today is that it is not strictly needed. In older versions of React and TypeScript, it was often discouraged.
> 
> Differences between normal functions and `React.FC`:
> - `React.FunctionComponent` explicitly sets the return type. Normal functions infer the return type automatically.
> - It provides type-checking and autocomplete for static properties like `displayName`, `propTypes`, and `defaultProps`.
> - In modern TypeScript (5.1+) and React types, choosing `React.FC` is mostly a matter of personal or team style.
