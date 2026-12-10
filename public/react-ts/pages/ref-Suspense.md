# `<Suspense>`

> **In this page:**
> - Learn how to use `<Suspense>` to display loading fallbacks while child components load data or code.
> - Explore how to group content, handle nested loading states, and prevent unwanted fallback flashes.
> - Understand what activates suspense boundaries and how to use transitions and deferred values.

`<Suspense>` lets you display a fallback UI until its children have finished loading.

```tsx
<Suspense fallback={<Loading />}>
  <SomeComponent />
</Suspense>
```

## Reference

### `<Suspense>`

#### Props
- `children`: The actual UI you want to render. If `children` suspends while rendering, the Suspense boundary switches to rendering the `fallback`.
- `fallback`: An alternate placeholder UI (like a loading spinner or skeleton) shown while children load. When data is ready, React switches back to `children`.
- **optional** `defer`: A boolean. When `true`, React may show the `fallback` first and render or stream `children` later, even if nothing suspends. Defaults to `false`.

#### Caveats
- Suspense does not detect data fetching inside an Effect or event handler. It only activates with specific features like `lazy`, `use`, or streaming SSR.
- React does not preserve state for renders that suspend before mounting for the first time. When loaded, React retries rendering from scratch.
- If content suspends again, the `fallback` shows unless the update was triggered by `startTransition` or `useDeferredValue`.
- React reveals suspended content at most once every 300ms to batch boundaries together.
- When hiding visible content that suspended again, React cleans up layout Effects and fires them again when shown.

### What activates a Suspense boundary?

A Suspense boundary waits for its content to be ready before revealing it. The following actions activate a boundary:
- Lazy-loading component code with `lazy`.
- Reading a Promise with `use`, including data from Server Components or frameworks.
- Loading a stylesheet rendered with `<link rel="stylesheet">` and a `precedence` prop.
- Waiting for streaming server rendering HTML.
- Loading fonts or images during a `<ViewTransition>`.

> **Note:**
> A **Suspense-enabled framework** manages caching and calls `use` under the hood. Without a framework, you can read a cached Promise with `use` directly.

---

## Usage

### Displaying a fallback while content is loading

Wrap any part of your application with a Suspense boundary:

```tsx
<Suspense fallback={<Loading />}>
  <Albums />
</Suspense>
```

React shows your loading fallback until all code and data needed by the children has loaded.

Here is an example using `use` and data fetching:

```tsx
// src/ArtistPage.js
import { Suspense } from 'react';
import Albums from './Albums.js';

export default function ArtistPage({ artist }) {
  return (
    <>
      <h1>{artist.name}</h1>
      <Suspense fallback={<Loading />}>
        <Albums artistId={artist.id} />
      </Suspense>
    </>
  );
}

function Loading() {
  return <h2>🌀 Loading...</h2>;
}
```

```tsx
// src/Albums.js
import { use } from 'react';
import { fetchData } from './data.js';

export default function Albums({ artistId }) {
  const albums = use(fetchData(`/${artistId}/albums`));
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

By contrast, data fetching inside an `useEffect` does not activate Suspense boundaries because React cannot see the fetch.

### Revealing content together at once

By default, all children inside a Suspense boundary are treated as a single unit. Even if only one component suspends, all of them are replaced by the loading indicator until everything is ready.

```tsx
<Suspense fallback={<Loading />}>
  <Biography />
  <Panel>
    <Albums />
  </Panel>
</Suspense>
```

### Revealing nested content as it loads

You can nest multiple Suspense boundaries to create a sequential loading experience. Each boundary fills in as its data becomes ready:

```tsx
<Suspense fallback={<BigSpinner />}>
  <Biography />
  <Suspense fallback={<AlbumsGlimmer />}>
    <Panel>
      <Albums />
    </Panel>
  </Suspense>
</Suspense>
```

### Showing stale content while fresh content is loading

Instead of showing a loading fallback when search queries change, you can use `useDeferredValue` to keep showing previous results until new ones are ready:

```tsx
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
        <div style={{ opacity: isStale ? 0.5 : 1 }}>
          <SearchResults query={deferredQuery} />
        </div>
      </Suspense>
    </>
  );
}
```

> **Note:**
> Both deferred values and Transitions help avoid showing full Suspense fallbacks. Transitions mark updates as non-urgent (ideal for router navigation), while deferred values let specific UI parts lag behind the rest of the application.

### Preventing already revealed content from hiding

When a component suspends, the nearest parent boundary normally shows a fallback. If the parent is high up (like a root layout), this can hide your entire page layout.

You can prevent this by wrapping navigation updates in `startTransition`:

```tsx
function navigate(url) {
  startTransition(() => {
    setPage(url);
  });
}
```

This tells React not to hide already revealed content while waiting for the new data.

### Indicating that a transition is happening

You can use `useTransition` to get an `isPending` boolean flag, letting you show visual indicators (like dimming the header) while navigation or loading is in progress:

```tsx
const [isPending, startTransition] = useTransition();
```

### Resetting Suspense boundaries on navigation

When navigating between different items (like different user profiles), you want the boundary to show the fallback instead of the previous user's content. Use a `key` to reset the boundary:

```tsx
<ProfilePage key={user.id} />
```

### Providing a fallback for server errors and client-only content

React uses `<Suspense>` boundaries to handle server errors gracefully. If an error occurs on the server, React renders the suspense fallback instead of crashing the server render. You can also use Suspense with checks like `typeof window === 'undefined'` to force components to render only on the client.

### Waiting for stylesheets, fonts, and images

- **Stylesheets**: `<link rel="stylesheet" precedence="default">` blocks Suspense until the stylesheet loads, preventing unstyled flashes.
- **Fonts & Images**: During a `<ViewTransition>`, React waits up to 500ms for visible fonts and images to load so the animation starts with everything ready.

## Troubleshooting

### How do I prevent the UI from being replaced by a fallback during an update?
Wrap your state update in `startTransition`:
```tsx
startTransition(() => {
  setPage(nextPage);
});
```
This tells React to keep showing existing content until the new content is ready, preventing jarring flashes.

---

## Key Takeaways
- `<Suspense>` lets you specify a loading fallback while child code or data is loading.
- Use `startTransition` or `useDeferredValue` to prevent already revealed content from unexpectedly hiding behind a fallback.
- Nesting Suspense boundaries allows fine-grained, progressive loading sequences.
- Suspense integrates with data fetching (`use`), lazy components, stylesheets, fonts, and view transitions.
