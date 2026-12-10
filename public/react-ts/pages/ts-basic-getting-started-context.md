# Context

> **In this page:**
> - How to create and use React context with TypeScript.
> - Handling contexts that allow `null` values.
> - Using custom hooks and type assertions for clean code.

## Basic example

Here is how to create a context that holds the active theme.

```tsx
import { createContext } from "react";

type ThemeContextType = "light" | "dark";

const ThemeContext = createContext<ThemeContextType>("light");
```

To provide the context to child components, render the context component directly. In React 19, you do not need `<ThemeContext.Provider>`:

```tsx
import { useState } from "react";

const App = () => {
  const [theme, setTheme] = useState<ThemeContextType>("light");

  return (
    <ThemeContext value={theme}>
      <MyComponent />
    </ThemeContext>
  );
};
```

> **Note:** `<ThemeContext.Provider value={theme}>` still works the same way. It is just the legacy spelling.

To read the context, use the `use` hook:

```tsx
import { use } from "react";

const MyComponent = () => {
  const theme = use(ThemeContext);

  return <p>The current theme is {theme}.</p>;
};
```

> **Note:** `useContext(ThemeContext)` also works. The main difference is that `use` can also unwrap a promise, and it can be called inside conditions and loops.

## Without a default context value

If you do not have a default value, specify `null`:

```tsx
import { createContext } from "react";

interface CurrentUserContextType {
  username: string;
}

const CurrentUserContext = createContext<CurrentUserContextType | null>(null);
```

```tsx
const App = () => {
  const [currentUser, setCurrentUser] = useState<CurrentUserContextType>({
    username: "filiptammergard",
  });

  return (
    <CurrentUserContext value={currentUser}>
      <MyComponent />
    </CurrentUserContext>
  );
};
```

When the context can be `null`, TypeScript gives an error if you try to access `username` because `'currentUser' is possibly 'null'`. You can use optional chaining to access `username`:

```tsx
import { use } from "react";

const MyComponent = () => {
  const currentUser = use(CurrentUserContext);

  return <p>Name: {currentUser?.username}.</p>;
};
```

Often, you know the context will never be `null` inside your components. To avoid checking for `null`, you can provide a custom hook that throws an error if the context is missing:

```tsx
import { createContext, use } from "react";

interface CurrentUserContextType {
  username: string;
}

const CurrentUserContext = createContext<CurrentUserContextType | null>(null);

const useCurrentUser = () => {
  const currentUserContext = use(CurrentUserContext);

  if (!currentUserContext) {
    throw new Error(
      "useCurrentUser has to be used within <CurrentUserContext>",
    );
  }

  return currentUserContext;
};
```

This runtime check prints a clear error message in the console when a provider is missing. It lets you access `currentUser.username` without checking for `null`:

```tsx
const MyComponent = () => {
  const currentUser = useCurrentUser();

  return <p>Username: {currentUser.username}.</p>;
};
```

### Type assertion as an alternative

Another way to avoid checking for `null` is to use type assertion to tell TypeScript you know the context is not `null`:

```tsx
import { use } from "react";

const MyComponent = () => {
  const currentUser = use(CurrentUserContext);

  return <p>Name: {currentUser!.username}.</p>;
};
```

You can also use an empty object as a default value and cast it:

```tsx
const CurrentUserContext = createContext<CurrentUserContextType>(
  {} as CurrentUserContextType,
);
```

Or use a non-null assertion:

```tsx
const CurrentUserContext = createContext<CurrentUserContextType>(null!);
```

> **Tip:** When you are unsure what to choose, prefer runtime checks and throwing errors over type assertions.
