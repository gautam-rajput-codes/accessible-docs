# createContext

> **In this page:**
> - What `createContext` is and how it lets components share data without props.
> - How to use context providers to pass dynamic values down your component tree.
> - Best practices for exporting, importing, and updating context values.

`createContext` lets you create a [context](/learn/passing-data-deeply-with-context) that components can provide or read.

```tsx
const SomeContext = createContext(defaultValue);
```

---

## Reference

### `createContext(defaultValue)`

Call `createContext` outside of any components to create a context.

```tsx
import { createContext } from 'react';

const ThemeContext = createContext('light');
```

#### Parameters

* `defaultValue`: The value you want the context to have when there is no matching context provider above the component that reads it. If you have no meaningful default value, use `null`. The default value is a fallback of last resort. It is static and never changes.

#### Returns

`createContext` returns a context object.

**The context object itself does not hold any information.** It represents *which* context other components read or provide. Typically, you use `SomeContext` in parent components to specify the value, and call `useContext(SomeContext)` in child components to read it. The context object has these properties:

* `SomeContext` lets you provide the context value to components.
* `SomeContext.Consumer` is an alternative, rarely used way to read the context value.
* `SomeContext.Provider` is a legacy way to provide the context value before React 19.

---

### `SomeContext` Provider

Wrap your components in a context provider to specify the value for all components inside:

```tsx
function App() {
  const [theme, setTheme] = useState('light');
  
  return (
    <ThemeContext value={theme}>
      <Page />
    </ThemeContext>
  );
}
```

> **Note:**
> Starting in React 19, you can render `<SomeContext>` directly as a provider.
> In older versions of React, use `<SomeContext.Provider>`.

#### Props

* `value`: The value you want to pass to all components reading this context inside the provider, no matter how deep. A component calling `useContext(SomeContext)` inside the provider receives the `value` of the innermost matching provider above it.

---

### `SomeContext.Consumer`

Before `useContext` existed, there was an older way to read context:

```tsx
function Button() {
  // 🟡 Legacy way (not recommended)
  return (
    <ThemeContext.Consumer>
      {theme => (
        <button className={theme} />
      )}
    </ThemeContext.Consumer>
  );
}
```

Although this older way still works, **newly written code should read context with `useContext()` instead:**

```tsx
function Button() {
  // ✅ Recommended way
  const theme = useContext(ThemeContext);
  return <button className={theme} />;
}
```

#### Props

* `children`: A function. React calls this function with the current context value and renders the result. React re-runs this function and updates the UI whenever the context changes.

---

## Usage

### Creating context

Context lets components pass information deep down without passing props manually at every level.

Call `createContext` outside any components to create one or more contexts:

```tsx
import { createContext } from 'react';

const ThemeContext = createContext('light');
const AuthContext = createContext(null);
```

`createContext` returns a context object. Components can read context by passing it to `useContext()`:

```tsx
function Button() {
  const theme = useContext(ThemeContext);
  // ...
}

function Profile() {
  const currentUser = useContext(AuthContext);
  // ...
}
```

By default, components receive the default values you specified when creating the contexts. However, this alone is not very useful because default values never change.

Context becomes powerful when you **provide dynamic values from your components:**

```tsx
function App() {
  const [theme, setTheme] = useState('dark');
  const [currentUser, setCurrentUser] = useState({ name: 'Taylor' });

  return (
    <ThemeContext value={theme}>
      <AuthContext value={currentUser}>
        <Page />
      </AuthContext>
    </ThemeContext>
  );
}
```

Now the `Page` component and any components inside it, no matter how deep, will "see" the passed context values. If the passed context values change, React will re-render the components reading the context.

---

### Importing and exporting context from a file

Often, components in different files need access to the same context. It is common to declare contexts in a separate file and export them:

```tsx
// Contexts.ts
import { createContext } from 'react';

export const ThemeContext = createContext('light');
export const AuthContext = createContext(null);
```

Components in other files can then import them to read or provide the context:

```tsx
// Button.js
import { ThemeContext } from './Contexts.js';

function Button() {
  const theme = useContext(ThemeContext);
  // ...
}
```

```tsx
// App.js
import { ThemeContext, AuthContext } from './Contexts.js';

function App() {
  const [theme, setTheme] = useState('light');
  const [currentUser, setCurrentUser] = useState(null);

  return (
    <ThemeContext value={theme}>
      <AuthContext value={currentUser}>
        <Page />
      </AuthContext>
    </ThemeContext>
  );
}
```

---

## Troubleshooting

### I can't find a way to change the context value

Code like this specifies the *default* context value:

```tsx
const ThemeContext = createContext('light');
```

This value never changes. React only uses this value as a fallback if it cannot find a matching provider above.

To make context change over time, add state and wrap your components in a context provider.
