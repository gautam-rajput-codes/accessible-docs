# useId

> **In this page:**
> - Learn how to generate unique IDs for accessibility attributes using `useId`.
> - Discover how to combine IDs for multiple related elements in a form.
> - Understand how to set app prefixes when running multiple React apps on one page.

`useId` is a React Hook for generating unique IDs. You can pass these IDs to accessibility attributes to help screen readers and assistive technologies.

```tsx
const id = useId();
```

---

## Reference

### `useId()`

Call `useId` at the top level of your component to generate a unique ID:

```tsx
import { useId } from 'react';

function PasswordField() {
  const passwordHintId = useId();
  // ...
}
```

#### Parameters

`useId` does not take any parameters.

#### Returns

`useId` returns a unique ID string. This string is tied to that specific `useId` call inside that component.

#### Caveats

* `useId` is a Hook. Call it only at the **top level of your component** or your own custom Hooks. Do not call it inside loops or conditions.
* Do **not** use `useId` to generate cache keys. Cache keys should come from your data.
* Do **not** use `useId` to generate keys in a list. Keys should come from your data.
* `useId` cannot be used in async Server Components right now.

---

## Usage

> **Common Pitfall:**
> Do not call `useId` to generate keys in a list. Keys should be generated from your data.

### Generating unique IDs for accessibility attributes

Call `useId` at the top level of your component to get a unique ID:

```tsx
import { useId } from 'react';

function PasswordField() {
  const passwordHintId = useId();
  // ...
}
```

You can pass this generated ID to HTML attributes:

```tsx
<>
  <input type="password" aria-describedby={passwordHintId} />
  <p id={passwordHintId}>Password hint</p>
</>
```

### Why use unique IDs?

Accessibility attributes like `aria-describedby` connect two related elements together. For example, they tell the browser that an input field is described by a helper paragraph.

In standard HTML, you might write:

```html
<label>
  Password:
  <input
    type="password"
    aria-describedby="password-hint"
  />
</label>
<p id="password-hint">
  The password should contain at least 18 characters
</p>
```

However, hardcoding IDs causes problems if you render the same component multiple times on a page, because IDs must be unique across the entire page.

Instead, generate a unique ID with `useId`:

```tsx
import { useId } from 'react';

function PasswordField() {
  const passwordHintId = useId();
  return (
    <>
      <label>
        Password:
        <input
          type="password"
          aria-describedby={passwordHintId}
        />
      </label>
      <p id={passwordHintId}>
        The password should contain at least 18 characters
      </p>
    </>
  );
}
```

Now, even if `PasswordField` appears multiple times on the screen, their IDs will never clash.

```tsx
import { useId } from 'react';

function PasswordField() {
  const passwordHintId = useId();
  return (
    <>
      <label>
        Password:
        <input
          type="password"
          aria-describedby={passwordHintId}
        />
      </label>
      <p id={passwordHintId}>
        The password should contain at least 18 characters
      </p>
    </>
  );
}

export default function App() {
  return (
    <>
      <h2>Choose password</h2>
      <PasswordField />
      <h2>Confirm password</h2>
      <PasswordField />
    </>
  );
}
```

```css
input { margin: 5px; }
```

> **Common Pitfall:**
> With server rendering, `useId` requires an identical component tree on both the server and the client. If the trees do not match, the generated IDs will not match.

> **Deep Dive:**
> #### Why is `useId` better than an incrementing counter?
> 
> You might wonder why `useId` is better than a simple global counter like `nextId++`.
> 
> The main benefit is that `useId` works correctly with server rendering and hydration. During server rendering, components generate HTML. Later, the client attaches event handlers (hydration). For hydration to work, the client HTML must match the server HTML.
> 
> With a global counter, hydration can easily fail if client components hydrate in a different order than they were rendered on the server. `useId` avoids this by generating IDs based on the component's "parent path" in the React tree. As long as the tree is identical, the IDs match regardless of rendering or hydration order.

---

### Generating IDs for several related elements

If you need IDs for multiple related elements inside one component, you can call `useId` once and add suffixes:

```tsx
import { useId } from 'react';

export default function Form() {
  const id = useId();
  return (
    <form>
      <label htmlFor={id + '-firstName'}>First Name:</label>
      <input id={id + '-firstName'} type="text" />
      <hr />
      <label htmlFor={id + '-lastName'}>Last Name:</label>
      <input id={id + '-lastName'} type="text" />
    </form>
  );
}
```

```css
input { margin: 5px; }
```

This lets you create unique IDs for multiple fields without calling `useId` multiple times.

---

### Specifying a shared prefix for all generated IDs

If you render multiple independent React apps on the same page, pass an `identifierPrefix` option to `createRoot` or `hydrateRoot`. 

This ensures that IDs generated by different apps never clash.

```html public/index.html
<!DOCTYPE html>
<html>
  <head><title>My app</title></head>
  <body>
    <div id="root1"></div>
    <div id="root2"></div>
  </body>
</html>
```

```tsx
import { useId } from 'react';

function PasswordField() {
  const passwordHintId = useId();
  console.log('Generated identifier:', passwordHintId);
  return (
    <>
      <label>
        Password:
        <input
          type="password"
          aria-describedby={passwordHintId}
        />
      </label>
      <p id={passwordHintId}>
        The password should contain at least 18 characters
      </p>
    </>
  );
}

export default function App() {
  return (
    <>
      <h2>Choose password</h2>
      <PasswordField />
    </>
  );
}
```

```tsx src/index.tsx
import { createRoot } from 'react-dom/client';
import App from './App.js';
import './styles.css';

const root1 = createRoot(document.getElementById('root1')!, {
  identifierPrefix: 'my-first-app-'
});
root1.render(<App />);

const root2 = createRoot(document.getElementById('root2')!, {
  identifierPrefix: 'my-second-app-'
});
root2.render(<App />);
```

```css
#root1 {
  border: 5px solid blue;
  padding: 10px;
  margin: 5px;
}

#root2 {
  border: 5px solid green;
  padding: 10px;
  margin: 5px;
}

input { margin: 5px; }
```

---

### Using the same ID prefix on the client and the server

If you render multiple independent React apps on the same page and some are server-rendered, make sure the `identifierPrefix` matches on both client and server:

```tsx
// Server
import { renderToPipeableStream } from 'react-dom/server';

const { pipe } = renderToPipeableStream(
  <App />,
  { identifierPrefix: 'react-app1' }
);
```

```tsx
// Client
import { hydrateRoot } from 'react-dom/client';

const domNode = document.getElementById('root')!;
const root = hydrateRoot(
  domNode,
  <App />,
  { identifierPrefix: 'react-app1' }
);
```

You do not need an `identifierPrefix` if you only have one React app on the page.
