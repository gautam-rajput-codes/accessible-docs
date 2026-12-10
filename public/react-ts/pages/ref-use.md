# use

> **In this page:**
> - What the `use` API is and how to use it with React Context.
> - How to read Promises and handle loading with Suspense.
> - Common caveats, caching patterns, and troubleshooting tips.

`use` is a React API that lets you read a resource during rendering. You can pass a [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) or a [context](/learn/passing-data-deeply-with-context) to it.

```js
const value = use(resource);
```

## Reference

### `use(context)`

Call `use` with a [context](/learn/passing-data-deeply-with-context) to read its value. Unlike [`useContext`](/reference/react/useContext), `use` can be called inside loops and conditional statements like `if`.

```js
import { use } from 'react';

function Button() {
  const theme = use(ThemeContext);
  // ...
}
```

#### Parameters

* `context`: A [context](/learn/passing-data-deeply-with-context) created with [`createContext`](/reference/react/createContext).

#### Returns

The context value for the passed context. This is determined by the closest context provider above the calling component. If there is no provider, it returns the `defaultValue` passed to [`createContext`](/reference/react/createContext).

#### Caveats

* `use` must be called inside a Component or a Hook.
* Reading context with `use` is not supported in [Server Components](/reference/rsc/server-components).

---

### `use(promise)`

Call `use` with a [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) to read its resolved value. The component calling `use` *suspends* while the Promise is pending. 

Despite its name, `use` is not a Hook. Unlike Hooks, it can be called inside loops and conditional statements like `if`.

```js
import { use } from 'react';

function MessageComponent({ messagePromise }) {
  const message = use(messagePromise);
  // ...
}
```

If the component is wrapped in a [Suspense](/reference/react/Suspense) boundary, a fallback will display while the Promise is pending. Once resolved, the fallback is replaced by the rendered components. If the Promise is rejected, the nearest [Error Boundary](/reference/react/Component#catching-rendering-errors-with-an-error-boundary) fallback is displayed.

#### Parameters

* `promise`: A [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) whose resolved value you want to read. The Promise must be cached so the same instance is reused across re-renders.

#### Returns

The resolved value of the Promise.

#### Caveats

* `use` must be called inside a Component or a Hook.
* `use` cannot be called inside a try-catch block. Wrap your component in an Error Boundary instead.
* Promises passed to `use` must be cached so the same instance is reused across re-renders.
* When passing a Promise from a Server Component to a Client Component, its resolved value must be [serializable](/reference/rsc/use-client#serializable-types).

---

### `use(browser())`

Call `use` with the value returned by [`browser`](/reference/react-dom/browser) in a component that should only render in the browser:

```js
import { use } from 'react';
import { browser } from 'react-dom';

function BrowserOnly() {
  use(browser('This component requires browser APIs.'));
  return <BrowserContent />;
}
```

During server rendering, the component suspends and React includes the closest `<Suspense>` boundary's fallback in the HTML. In the browser, `use(browser())` returns `undefined`, so the component renders normally.

#### Parameters

* `browserValue`: The value returned by [`browser`](/reference/react-dom/browser).

#### Returns

`use(browser())` returns `undefined` in the browser.

#### Caveats

* The component calling `use(browser())` must be inside a `<Suspense>` boundary during server rendering.
* In a React Server Components app, `use(browser())` must be called from a Client Component, not a Server Component.

---

## Usage (Context)

### Reading context with `use`

When a context is passed to `use`, it works similarly to [`useContext`](/reference/react/useContext). While `useContext` must be called at the top level of your component, `use` can be called inside conditionals like `if` and loops.

```js
import { use } from 'react';

function Button() {
  const theme = use(ThemeContext);
  // ...
}
```

`use` returns the context value for the context you passed. React searches the component tree and finds **the closest context provider above** for that particular context.

To pass context to a `Button`, wrap it or one of its parent components into the corresponding context provider.

```js
function MyPage() {
  return (
    <ThemeContext value="dark">
      <Form />
    </ThemeContext>
  );
}

function Form() {
  // ... renders buttons inside ...
}
```

It doesn't matter how many layers of components exist between the provider and the `Button`. When a `Button` anywhere inside `Form` calls `use(ThemeContext)`, it receives `"dark"`.

Unlike `useContext`, `use` can be called in conditionals and loops like `if`.

```js
function HorizontalRule({ show }) {
  if (show) {
    const theme = use(ThemeContext);
    return <hr className={theme} />;
  }
  return false;
}
```

> **Common Pitfall:**
> 
> Like `useContext`, `use(context)` always looks for the closest context provider *above* the component that calls it. It searches upwards and does not consider context providers in the component from which you are calling `use(context)`.

```tsx
import { createContext, use } from 'react';

const ThemeContext = createContext(null);

export default function MyApp() {
  return (
    <ThemeContext value="dark">
      <Form />
    </ThemeContext>
  )
}

function Form() {
  return (
    <Panel title="Welcome">
      <Button show={true}>Sign up</Button>
      <Button show={false}>Log in</Button>
    </Panel>
  );
}

function Panel({ title, children }) {
  const theme = use(ThemeContext);
  const className = 'panel-' + theme;
  return (
    <section className={className}>
      <h1>{title}</h1>
      {children}
    </section>
  )
}

function Button({ show, children }) {
  if (show) {
    const theme = use(ThemeContext);
    const className = 'button-' + theme;
    return (
      <button className={className}>
        {children}
      </button>
    );
  }
  return false
}
```

```css
.panel-light,
.panel-dark {
  border: 1px solid black;
  border-radius: 4px;
  padding: 20px;
}
.panel-light {
  color: #222;
  background: #fff;
}

.panel-dark {
  color: #fff;
  background: rgb(23, 32, 42);
}

.button-light,
.button-dark {
  border: 1px solid #777;
  padding: 5px;
  margin-right: 10px;
  margin-top: 10px;
}

.button-dark {
  background: #222;
  color: #fff;
}

.button-light {
  background: #fff;
  color: #222;
}
```

### Reading a Promise from context

To share asynchronous data without prop drilling, set a Promise as a context value. Then read it with `use(context)` and resolve it with `use(promise)`:

```js
import { use } from 'react';
import { UserContext } from './UserContext';

function Profile() {
  const userPromise = use(UserContext);
  const user = use(userPromise);
  return <h1>{user.name}</h1>;
}
```

Reading the value requires two `use` calls because the context value itself isn't awaited.

> **Common Pitfall:**
> 
> When this pattern is used with Server Components, refetching the Promise requires refetching the Server Component that sets the Promise in context. Avoid setting the Promise high in the tree to prevent refetching large parts of the app unnecessarily.

---

## Usage (Promises)

### Reading a Promise with `use`

Call `use` with a Promise to read its resolved value. The component will suspend while the Promise is pending.

```js
import { use } from 'react';

function Albums({ albumsPromise }) {
  const albums = use(albumsPromise);
  return (
    <ul>
      {albums.map(album => (
        <li key={album.id}>
          {album.title} ({album.year})
        </li>
      ))}
    </ul>
  );
}
```

Wrap the component that calls `use` in a Suspense boundary so React can show a fallback while the Promise is pending. Once resolved, React replaces the fallback with the rendered component.

#### Fetching data with `use`

```tsx
import { use, Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { fetchData } from './data.js';

export default function App() {
  return (
    <ErrorBoundary fallback={<p>Could not fetch albums.</p>}>
      <Suspense fallback={<Loading />}>
        <Albums />
      </Suspense>
    </ErrorBoundary>
  );
}

function Albums() {
  const albums = use(fetchData('/albums'));
  return (
    <ul>
      {albums.map(album => (
        <li key={album.id}>
          {album.title} ({album.year})
        </li>
      ))}
    </ul>
  );
}

function Loading() {
  return <h2>Loading...</h2>;
}
```

```js
let cache = new Map();

export function fetchData(url) {
  if (!cache.has(url)) {
    cache.set(url, getData(url));
  }
  return cache.get(url);
}

async function getData(url) {
  if (url === '/albums') {
    return await getAlbums();
  } else {
    throw Error('Not implemented');
  }
}

async function getAlbums() {
  await new Promise(resolve => {
    setTimeout(resolve, 1000);
  });

  return [{
    id: 13,
    title: 'Let It Be',
    year: 1970
  }, {
    id: 12,
    title: 'Abbey Road',
    year: 1969
  }, {
    id: 11,
    title: 'Yellow Submarine',
    year: 1969
  }, {
    id: 10,
    title: 'The Beatles',
    year: 1968
  }];
}
```

#### Fetching data with `useEffect` (Comparison)

Before `use`, data was typically fetched in an Effect. This approach requires managing loading and error states manually.

```tsx
import { useState, useEffect } from 'react';
import { fetchAlbums } from './data.js';

export default function App() {
  const [albums, setAlbums] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAlbums()
      .then(data => {
        setAlbums(data);
        setIsLoading(false);
      })
      .catch(err => {
        setError(err);
        setIsLoading(false);
      });
  }, []);

  if (isLoading) {
    return <h2>Loading...</h2>;
  }

  if (error) {
    return <p>Error: {error.message}</p>;
  }

  return (
    <ul>
      {albums.map(album => (
        <li key={album.id}>
          {album.title} ({album.year})
        </li>
      ))}
    </ul>
  );
}
```

> **Common Pitfall:**
> 
> ##### Promises passed to `use` must be cached
> 
> Promises created during render are recreated on every render. This causes React to show the Suspense fallback repeatedly and prevents content from appearing.
> 
> ```js
> function Albums() {
>   // 🔴 `fetch` creates a new Promise on every render.
>   const albums = use(fetch('/albums'));
>   // ...
> }
> ```
> 
> Instead, pass a Promise from a cache or Server Component:
> 
> ```js
> // ✅ fetchData reads the Promise from a cache.
> const albums = use(fetchData('/albums'));
> ```

> **Deep Dive:**
> 
> ##### Why are Promises recreated on every render?
> 
> React does not preserve state for renders that suspended before mounting. After each suspension, React retries rendering from scratch, recreating any Promise created during render. Always create Promises before rendering (e.g., in event handlers or server components).

---

### Caching Promises for Client Components

Promises passed to `use` in Client Components must be cached so the same Promise instance is reused across re-renders.

```js
let cache = new Map();

export function fetchData(url) {
  if (!cache.has(url)) {
    cache.set(url, getData(url));
  }
  return cache.get(url);
}
```

When `use` receives the same Promise on a re-render, it reads the already-resolved value synchronously without suspending.

> **Note:**
> 
> The way you cache Promises depends on the framework you use. Frameworks typically provide built-in caching mechanisms.

```tsx
import { use, Suspense, useState } from 'react';

let cache = new Map();

function getData(url) {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve([
        { id: 13, title: 'Let It Be', year: 1970 },
        { id: 12, title: 'Abbey Road', year: 1969 },
        { id: 11, title: 'Yellow Submarine', year: 1969 }
      ]);
    }, 1000);
  });
}

function fetchData(url) {
  if (!cache.has(url)) {
    cache.set(url, getData(url));
  }
  return cache.get(url);
}

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <>
      <button onClick={() => setCount(count + 1)}>
        Re-render
      </button>
      <p>Render count: {count}</p>
      <Suspense fallback={<p>Loading...</p>}>
        <Albums />
      </Suspense>
    </>
  );
}

function Albums() {
  const albums = use(fetchData('/albums'));
  return (
    <ul>
      {albums.map(album => (
        <li key={album.id}>
          {album.title} ({album.year})
        </li>
      ))}
    </ul>
  );
}
```

> **Deep Dive:**
> 
> ##### How to implement a promise cache
> 
> A basic cache stores the Promise keyed by URL. To avoid unnecessary Suspense fallbacks when data is already available, you can set `status` and `value` fields on the Promise. React checks these fields when `use` is called.

> **Common Pitfall:**
> 
> Don't skip calling `use` based on whether a Promise is already settled. Always pass the Promise to `use` and let React handle tracking it.

---

### Re-fetching data in Client Components

To refresh data at the same URL, invalidate the cache entry and start a new fetch inside a [`startTransition`](/reference/react/startTransition). Store the resulting Promise in state to trigger a re-render.

```js
function App() {
  const [albumsPromise, setAlbumsPromise] = useState(fetchData('/albums'));
  const [isPending, startTransition] = useTransition();

  function handleRefresh() {
    startTransition(() => {
      setAlbumsPromise(refetchData('/albums'));
    });
  }
  // ...
}
```

---

### Preloading data on hover

You can start loading data before it is needed by calling `fetchData` during a hover event (`onMouseEnter`). If the Promise resolves by the time `use` reads it, React renders the component immediately without showing a Suspense fallback.

```js
<button
  onMouseEnter={() => fetchData(`/${id}/albums`)}
  onClick={() => {
    startTransition(() => {
      setArtistId(id);
    });
  }}
>
```

---

### Streaming data from server to client

Data can be streamed from the server to the client by passing a Promise as a prop from a Server Component to a Client Component.

```js
export default function App() {
  const messagePromise = fetchMessage();
  return (
    <Suspense fallback={<p>waiting for message...</p>}>
      <Message messagePromise={messagePromise} />
    </Suspense>
  );
}
```

The Client Component then takes the Promise and passes it to `use`:

```js
'use client';

import { use } from 'react';

export function Message({ messagePromise }) {
  const messageContent = use(messagePromise);
  return <p>Here is the message: {messageContent}</p>;
}
```

---

### Displaying an error with an Error Boundary

If the Promise passed to `use` is rejected, the error propagates to the nearest Error Boundary. Wrap the component in an Error Boundary to display a fallback UI.

```tsx
import { use, Suspense, useState, startTransition } from "react";
import { ErrorBoundary } from "react-error-boundary";

export default function App() {
  return (
    <ErrorBoundary
      fallbackRender={() => (
        <p>⚠️ Something went wrong loading the albums.</p>
      )}
    >
      <Suspense fallback={<p>Loading...</p>}>
        <Albums />
      </Suspense>
    </ErrorBoundary>
  );
}

function Albums() {
  // ...
}
```

---

## Usage (Browser)

### Rendering a component only in the browser

Pass the value returned by [`browser`](/reference/react-dom/browser) to `use` inside a component that should only render in the browser.

```tsx
import { Suspense, use, useState } from 'react';
import { browser } from 'react-dom';

function SavedDraft() {
  use(browser('The draft is stored in localStorage.'));
  const [draft, setDraft] = useState(
    () => localStorage.getItem('draft') ?? ''
  );

  function handleChange(event) {
    const nextDraft = event.target.value;
    setDraft(nextDraft);
    localStorage.setItem('draft', nextDraft);
  }

  return (
    <label>
      Draft:
      <textarea
        value={draft}
        onChange={handleChange}
        rows={4}
        cols={30}
      />
    </label>
  );
}

export default function App() {
  return (
    <>
      <h1>Saved draft</h1>
      <Suspense fallback={<p>Loading draft...</p>}>
        <SavedDraft />
      </Suspense>
    </>
  );
}
```

---

## Troubleshooting

### I'm getting an error: "Suspense Exception: This is not a real error!"

You are calling `use` inside a try-catch block. `use` throws internally to integrate with Suspense, so it cannot be wrapped in try-catch. 

> **Solution:**
> 
> Wrap the component in an Error Boundary instead of using try-catch inside the component.

### I'm getting a warning: "A component was suspended by an uncached promise"

The Promise passed to `use` is not cached, so React cannot reuse it across re-renders.

> **Solution:**
> 
> Cache the Promise so the same instance is reused across renders:
> 
> ```js
> const albums = use(fetchData('/albums'));
> ```
