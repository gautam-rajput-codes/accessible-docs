# useDeferredValue

> **In this page:**
> - Learn how `useDeferredValue` lets you defer updating part of your UI to keep user input fast and responsive.
> - See how to show stale content while fresh content or search results load.
> - Understand how to optimize slow components and prevent UI jank.

`useDeferredValue` is a React Hook that lets you defer updating a part of the UI.

```ts
const deferredValue = useDeferredValue(value);
```

---

## Reference

### `useDeferredValue(value, initialValue?)`

Call `useDeferredValue` at the top level of your component to get a deferred version of that value.

```ts
import { useState, useDeferredValue } from 'react';

function SearchPage() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  // ...
}
```

[See more examples below.](#usage)

#### Parameters

* `value`: The value you want to defer. It can be of any type.
* **optional** `initialValue`: A value to use during the initial render of a component. If omitted, `useDeferredValue` will not defer during the initial render because there is no previous version of `value` yet.

#### Returns

- `currentValue`: During the initial render, the returned deferred value is the `initialValue` (or the same as the value you provided). During updates, React first renders with the old value, and then tries a background re-render with the new value.

#### Caveats

- When an update is inside a Transition, `useDeferredValue` always returns the new `value` directly and does not defer, because the update is already deferred.
- Pass primitive values (like strings and numbers) or objects created outside of rendering. If you create a new object during rendering and pass it right away, it will be new on every render, causing unnecessary background re-renders.
- When `useDeferredValue` receives a new value (compared via [`Object.is`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is)), it schedules a background re-render. This background render is interruptible: if the user types again, React restarts the background render from scratch.
- `useDeferredValue` integrates with [`<Suspense>`](/reference/react/Suspense). If a background update suspends, the user sees the old deferred value instead of a sudden fallback loader.
- `useDeferredValue` does not prevent extra network requests by itself.
- There is no fixed time delay. React starts the background re-render immediately after finishing the primary render, and user events can interrupt it.
- Background re-renders do not fire Effects until they are committed to the screen.

---

## Usage

### Showing stale content while fresh content is loading

Call `useDeferredValue` at the top level of your component to defer updating a part of your UI.

```ts
import { useState, useDeferredValue } from 'react';

function SearchPage() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  // ...
}
```

During the initial render, the deferred value is the same as the value you provided. During updates, the deferred value "lags behind" the latest value. React renders once without updating the deferred value, then tries to re-render with the new value in the background.

> **Note:**
> This example assumes a data source that activates a Suspense boundary, such as a Promise read with [`use`](/reference/react/use).
> 
> [Learn more about Suspense.](/reference/react/Suspense)

In this example, the `SearchResults` component suspends while fetching data. Try typing `"a"`, waiting for results, and then editing to `"ab"`. The results for `"a"` get replaced by the loading fallback.

````tsx
import { Suspense, useState } from 'react';
import SearchResults from './SearchResults.js';

export default function App() {
  const [query, setQuery] = useState('');
  return (
    <>
      <label>
        Search albums:
        <input value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <Suspense fallback={<h2>Loading...</h2>}>
        <SearchResults query={query} />
      </Suspense>
    </>
  );
}
````

````tsx
import { use } from 'react';
import { fetchData } from './data.js';

export default function SearchResults({ query }: { query: string }) {
  if (query === '') {
    return null;
  }
  const albums: Array<{ id: number; title: string; year: number }> = use(fetchData(`/search?q=${query}`));
  if (albums.length === 0) {
    return <p>No matches for <i>"{query}"</i></p>;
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
````

````ts
// Note: data fetching depends on your framework.

let cache = new Map();

export function fetchData(url: string) {
  if (!cache.has(url)) {
    cache.set(url, getData(url));
  }
  return cache.get(url);
}

async function getData(url: string) {
  if (url.startsWith('/search?q=')) {
    return await getSearchResults(url.slice('/search?q='.length));
  } else {
    throw Error('Not implemented');
  }
}

async function getSearchResults(query: string) {
  await new Promise(resolve => {
    setTimeout(resolve, 1000);
  });

  const allAlbums = [
    { id: 13, title: 'Let It Be', year: 1970 },
    { id: 12, title: 'Abbey Road', year: 1969 },
    { id: 11, title: 'Yellow Submarine', year: 1969 },
    { id: 10, title: 'The Beatles', year: 1968 },
    { id: 9, title: 'Magical Mystery Tour', year: 1967 },
    { id: 8, title: "Sgt. Pepper's Lonely Hearts Club Band", year: 1967 },
    { id: 7, title: 'Revolver', year: 1966 },
    { id: 6, title: 'Rubber Soul', year: 1965 },
    { id: 5, title: 'Help!', year: 1965 },
    { id: 4, title: 'Beatles For Sale', year: 1964 },
    { id: 3, title: "A Hard Day's Night", year: 1964 },
    { id: 2, title: 'With The Beatles', year: 1963 },
    { id: 1, title: 'Please Please Me', year: 1963 }
  ];

  const lowerQuery = query.trim().toLowerCase();
  return allAlbums.filter(album => {
    const lowerTitle = album.title.toLowerCase();
    return (
      lowerTitle.startsWith(lowerQuery) ||
      lowerTitle.indexOf(' ' + lowerQuery) !== -1
    );
  });
}
````

```css
input { margin: 10px; }
```

A common pattern is to *defer* updating the results list and keep showing previous results until new ones are ready:

```ts
export default function App() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  return (
    <>
      <label>
        Search albums:
        <input value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <Suspense fallback={<h2>Loading...</h2>}>
        <SearchResults query={deferredQuery} />
      </Suspense>
    </>
  );
}
```

The `query` updates immediately so the input stays responsive. Meanwhile, `deferredQuery` holds the old value until new data loads.

````tsx
import { Suspense, useState, useDeferredValue } from 'react';
import SearchResults from './SearchResults.js';

export default function App() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  return (
    <>
      <label>
        Search albums:
        <input value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <Suspense fallback={<h2>Loading...</h2>}>
        <SearchResults query={deferredQuery} />
      </Suspense>
    </>
  );
}
````

> **Deep Dive:**
> #### How does deferring a value work under the hood?
> 
> Think of it in two steps:
> 1. React re-renders with the new `query`, but keeps the old `deferredQuery`. The deferred value lags behind.
> 2. In the background, React tries to re-render with both values updated. If data is still loading, React abandons this attempt until loading finishes. The user continues seeing stale results smoothly.

---

### Indicating that the content is stale

When results take time to load, users might be confused if the list doesn't match the input. You can dim the list slightly when content is stale:

```ts
<div style={{
  opacity: query !== deferredQuery ? 0.5 : 1,
}}>
  <SearchResults query={deferredQuery} />
</div>
```

````tsx
import { Suspense, useState, useDeferredValue } from 'react';
import SearchResults from './SearchResults.js';

export default function App() {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const isStale = query !== deferredQuery;
  return (
    <>
      <label>
        Search albums:
        <input value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <Suspense fallback={<h2>Loading...</h2>}>
        <div style={{
          opacity: isStale ? 0.5 : 1,
          transition: isStale ? 'opacity 0.2s 0.2s linear' : 'opacity 0s 0s linear'
        }}>
          <SearchResults query={deferredQuery} />
        </div>
      </Suspense>
    </>
  );
}
````

---

### Deferring re-rendering for a part of the UI

You can use `useDeferredValue` as a performance optimization when a heavy component (like a long list or chart) is slow to re-render and causes UI jank.

Imagine an input and a slow list:

```ts
function App() {
  const [text, setText] = useState('');
  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} />
      <SlowList text={text} />
    </>
  );
}
```

First, wrap the slow list in `memo` so it skips re-rendering when props don't change:

```ts
const SlowList = memo(function SlowList({ text }: { text: string }) {
  // ...
});
```

However, when props *do* change on every keystroke, the list renders slowly and causes jank. By passing a deferred text value, you prioritize typing smoothness:

```ts
function App() {
  const [text, setText] = useState('');
  const deferredText = useDeferredValue(text);
  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} />
      <SlowList text={deferredText} />
    </>
  );
}
```

## Practice

### Deferred re-rendering of the list

Type into the input below and notice how typing remains snappy while the list lags behind and catches up.

````tsx
import { useState, useDeferredValue } from 'react';
import SlowList from './SlowList.js';

export default function App() {
  const [text, setText] = useState('');
  const deferredText = useDeferredValue(text);
  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} />
      <SlowList text={deferredText} />
    </>
  );
}
````

````tsx
import { memo } from 'react';

const SlowList = memo(function SlowList({ text }: { text: string }) {
  console.log('[ARTIFICIALLY SLOW] Rendering 250 <SlowItem />');

  let items = [];
  for (let i = 0; i < 250; i++) {
    items.push(<SlowItem key={i} text={text} />);
  }
  return (
    <ul className="items">
      {items}
    </ul>
  );
});

function SlowItem({ text }: { text: string }) {
  let startTime = performance.now();
  while (performance.now() - startTime < 1) {
    // Artificial delay
  }

  return (
    <li className="item">
      Text: {text}
    </li>
  );
}

export default SlowList;
````

```css
.items {
  padding: 0;
  max-height: 300px;
  overflow: auto;
}

.item {
  list-style: none;
  display: block;
  height: 40px;
  padding: 5px;
  margin-top: 10px;
  border-radius: 4px;
  border: 1px solid #aaa;
}
```

### Unoptimized re-rendering of the list

Without `useDeferredValue`, typing into the input feels janky because every keystroke forces the entire list to re-render immediately.

````tsx
import { useState } from 'react';
import SlowList from './SlowList.js';

export default function App() {
  const [text, setText] = useState('');
  return (
    <>
      <input value={text} onChange={e => setText(e.target.value)} />
      <SlowList text={text} />
    </>
  );
}
````
