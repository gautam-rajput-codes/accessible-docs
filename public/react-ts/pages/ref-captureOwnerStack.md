# captureOwnerStack

> **In this page:**
> - What `captureOwnerStack` does and when to use it in development.
> - The difference between an Owner Stack and a Component Stack.
> - How to troubleshoot common issues like `null` stacks or missing imports in production.

> **Note:**
> 
> `captureOwnerStack` reads the current Owner Stack in development and returns it as a string if available.
> 
> ```ts
> const stack = captureOwnerStack();
> ```

---

## Reference

### `captureOwnerStack()`

Call `captureOwnerStack` to get the current Owner Stack.

```ts {5,5}
import * as React from 'react';

function Component() {
  if (process.env.NODE_ENV !== 'production') {
    const ownerStack = React.captureOwnerStack();
    console.log(ownerStack);
  }
}
```

#### Parameters

`captureOwnerStack` does not take any parameters.

#### Returns

`captureOwnerStack` returns `string | null`.

Owner Stacks are available in:
- Component render
- Effects (such as `useEffect`)
- React's event handlers (such as `<button onClick={...} />`)
- React error handlers ([React Root options](/reference/react-dom/client/createRoot#parameters) `onCaughtError`, `onRecoverableError`, and `onUncaughtError`)

If no Owner Stack is available, `null` is returned (see [Troubleshooting: The Owner Stack is `null`](#the-owner-stack-is-null)).

#### Caveats

- Owner Stacks are only available in development. `captureOwnerStack` will always return `null` outside of development.

> **Deep Dive:**
> 
> #### Owner Stack vs Component Stack
> 
> The Owner Stack is different from the Component Stack available in React error handlers like [`errorInfo.componentStack` in `onUncaughtError`](/reference/react-dom/client/hydrateRoot#error-logging-in-production).
> 
> For example, consider the following code:
> 
> ```tsx src/App.tsx
> import {Suspense} from 'react';
> 
> function SubComponent({disabled}: {disabled: boolean}) {
>   if (disabled) {
>     throw new Error('disabled');
>   }
> }
> 
> export function Component({label}: {label: string}) {
>   return (
>     <fieldset>
>       <legend>{label}</legend>
>       <SubComponent key={label} disabled={label === 'disabled'} />
>     </fieldset>
>   );
> }
> 
> function Navigation() {
>   return null;
> }
> 
> export default function App({children}: {children?: React.ReactNode}) {
>   return (
>     <Suspense fallback="loading...">
>       <main>
>         <Navigation />
>         {children}
>       </main>
>     </Suspense>
>   );
> }
> ```
> 
> ```ts src/index.ts
> import {captureOwnerStack} from 'react';
> import {createRoot} from 'react-dom/client';
> import App, {Component} from './App.js';
> import './styles.css';
> 
> createRoot(document.createElement('div'), {
>   onUncaughtError: (error, errorInfo) => {
>     console.log(errorInfo.componentStack);
>     console.log(captureOwnerStack());
>   },
> }).render(
>   <App>
>     <Component label="disabled" />
>   </App>
> );
> ```
> 
> ```html public/index.html
> <!DOCTYPE html>
> <html lang="en">
>   <head>
>     <meta charset="UTF-8" />
>     <meta name="viewport" content="width=device-width, initial-scale=1.0" />
>     <title>Document</title>
>   </head>
>   <body>
>     <p>Check the console output.</p>
>   </body>
> </html>
> ```
> 
> `SubComponent` throws an error.
> The Component Stack of that error is:
> 
> ```text
> at SubComponent
> at fieldset
> at Component
> at main
> at React.Suspense
> at App
> ```
> 
> However, the Owner Stack only reads:
> 
> ```text
> at Component
> ```
> 
> Neither `App` nor the DOM components (like `fieldset`) are considered Owners in this stack because they did not create the node containing `SubComponent`. They only forwarded the node. `App` rendered `children`, whereas `Component` created a node containing `SubComponent` via `<SubComponent />`.
> 
> Neither `Navigation` nor `legend` appear in the stack at all because they are siblings, not owners of the node containing `<SubComponent />`.
> 
> `SubComponent` is omitted because it is already part of the call stack.

## Usage

### Enhance a custom error overlay

```ts
import { captureOwnerStack } from "react";
import { instrumentedConsoleError } from "./errorOverlay";

const originalConsoleError = console.error;
console.error = function patchedConsoleError(...args) {
  originalConsoleError.apply(console, args);
  const ownerStack = captureOwnerStack();
  onConsoleError({
    consoleMessage: args[0],
    ownerStack,
  });
};
```

If you intercept `console.error` calls to highlight them in an error overlay, you can call `captureOwnerStack` to include the Owner Stack.

```css src/styles.css
* {
  box-sizing: border-box;
}

body {
  font-family: sans-serif;
  margin: 20px;
  padding: 0;
}

h1 {
  margin-top: 0;
  font-size: 22px;
}

h2 {
  margin-top: 0;
  font-size: 20px;
}

code {
  font-size: 1.2em;
}

ul {
  padding-inline-start: 20px;
}

label, button { display: block; margin-bottom: 20px; }
html, body { min-height: 300px; }

#error-dialog {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background-color: white;
  padding: 15px;
  opacity: 0.9;
  text-wrap: wrap;
  overflow: scroll;
}

.text-red {
  color: red;
}

.-mb-20 {
  margin-bottom: -20px;
}

.mb-0 {
  margin-bottom: 0;
}

.mb-10 {
  margin-bottom: 10px;
}

pre {
  text-wrap: wrap;
}

pre.nowrap {
  text-wrap: nowrap;
}

.hidden {
 display: none;
}
```

```html public/index.html
<!DOCTYPE html>
<html>
<head>
  <title>My app</title>
</head>
<body>
<div id="error-dialog" class="hidden">
  <h1 id="error-title" class="text-red">Error</h1>
  <p>
    <pre id="error-body"></pre>
  </p>
  <h2 class="-mb-20">Owner Stack:</h2>
  <pre id="error-owner-stack" class="nowrap"></pre>
  <button
    id="error-close"
    class="mb-10"
    onclick="document.getElementById('error-dialog').classList.add('hidden')"
  >
    Close
  </button>
</div>
<div id="root"></div>
</body>
</html>
```

```ts src/errorOverlay.ts
export function onConsoleError({ consoleMessage, ownerStack }: { consoleMessage: string; ownerStack: string | null }) {
  const errorDialog = document.getElementById("error-dialog");
  const errorBody = document.getElementById("error-body");
  const errorOwnerStack = document.getElementById("error-owner-stack");

  if (errorBody && errorOwnerStack && errorDialog) {
    errorBody.innerText = consoleMessage;
    errorOwnerStack.innerText = ownerStack ?? '';
    errorDialog.classList.remove("hidden");
  }
}
```

```ts src/index.ts
import { captureOwnerStack } from "react";
import { createRoot } from "react-dom/client";
import App from './App';
import { onConsoleError } from "./errorOverlay";
import './styles.css';

const originalConsoleError = console.error;
console.error = function patchedConsoleError(...args) {
  originalConsoleError.apply(console, args);
  const ownerStack = captureOwnerStack();
  onConsoleError({
    consoleMessage: args[0],
    ownerStack,
  });
};

const container = document.getElementById("root");
if (container) {
  createRoot(container).render(<App />);
}
```

```tsx src/App.tsx
function Component() {
  return <button onClick={() => console.error('Some console error')}>Trigger console.error()</button>;
}

export default function App() {
  return <Component />;
}
```

## Troubleshooting

### The Owner Stack is `null`

The call to `captureOwnerStack` happened outside of a React-controlled function—for example, inside a `setTimeout` callback, after a `fetch` call, or in a custom DOM event handler. Owner Stacks are available during render, Effects, React event handlers, and React error handlers (such as `hydrateRoot#options.onCaughtError`).

In the example below, clicking the button logs an empty Owner Stack because `captureOwnerStack` was called inside a custom DOM event handler. The Owner Stack must be captured earlier, such as by moving the call into the Effect body.

```tsx
import {captureOwnerStack, useEffect} from 'react';

export default function App() {
  useEffect(() => {
    function handleEvent() {
      // Calling it in a custom DOM event handler is too late.
      // The Owner Stack will be `null` at this point.
      console.log('Owner Stack: ', captureOwnerStack());
    }

    document.addEventListener('click', handleEvent);

    return () => {
      document.removeEventListener('click', handleEvent);
    };
  }, []);

  return <button>Click me to see that Owner Stacks are not available in custom DOM event handlers</button>;
}
```

### `captureOwnerStack` is not available

`captureOwnerStack` is only exported in development builds. It is `undefined` in production builds. If `captureOwnerStack` is used in files bundled for both production and development, you should access it conditionally using a namespace import.

```ts
// Do not use named imports of `captureOwnerStack` in files bundled for development and production.
// import {captureOwnerStack} from 'react';

// Use a namespace import instead and access `captureOwnerStack` conditionally.
import * as React from 'react';

if (process.env.NODE_ENV !== 'production') {
  const ownerStack = React.captureOwnerStack();
  console.log('Owner Stack', ownerStack);
}
```
