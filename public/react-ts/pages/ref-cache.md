# cache

> **In this page:**
> - Learn how `cache` stores the results of data fetches and calculations in Server Components.
> - Avoid duplicate work by sharing cached data across multiple components.
> - Compare `cache` with `useMemo` and `memo`.

> **Note:** `cache` is only for use with [React Server Components](/reference/rsc/server-components).

`cache` lets you cache the result of a data fetch or a heavy computation.

```js
const cachedFn = cache(fn);
```

---

## Reference

### `cache(fn)`

Call `cache` outside of any components to create a version of a function with caching enabled.

```js
import {cache} from 'react';
import calculateMetrics from 'lib/metrics';

const getMetrics = cache(calculateMetrics);

function Chart({data}) {
  const report = getMetrics(data);
  // ...
}
```

When you call `getMetrics` with `data` the first time, it runs `calculateMetrics(data)` and stores the result in a cache. If you call `getMetrics` again with the exact same `data`, it returns the cached result right away instead of running `calculateMetrics` again.

#### Parameters

- `fn`: The function whose results you want to cache. It can accept any arguments and return any value.

#### Returns

`cache` returns a new, cached version of your function with the same TypeScript type signature. It does not run your function immediately when created.

When you call the cached function:
1. It checks if a result already exists in the cache for those arguments.
2. If it finds a cached result, it returns it.
3. If not, it runs the original function, saves the result in the cache, and returns it.

> **Note:** Caching return values based on inputs is known as _memoization_. We call the function returned by `cache` a memoized function.

#### Caveats

- React clears the cache for all memoized functions at the end of each server request.
- Each call to `cache` creates a brand new function and cache. Calling `cache` multiple times on the same function gives you separate functions that do not share a cache.
- The cache also stores errors. If your function throws an error for certain arguments, that error is cached and re-thrown whenever you call the function with those same arguments.
- `cache` works only in Server Components.

---

## Usage

### Cache an expensive computation

Use `cache` to prevent doing the same heavy work more than once.

```js
import {cache} from 'react';
import calculateUserMetrics from 'lib/user';

const getUserMetrics = cache(calculateUserMetrics);

function Profile({user}) {
  const metrics = getUserMetrics(user);
  // ...
}

function TeamReport({users}) {
  for (let user in users) {
    const metrics = getUserMetrics(user);
    // ...
  }
  // ...
}
```

If the same `user` object is used in both `Profile` and `TeamReport`, React shares the work and calls `calculateUserMetrics` only once for that user.

When `Profile` runs first, it calls `getUserMetrics` and experiences a cache miss. It calculates and saves the result. When `TeamReport` runs later for the same user, it reads the result instantly from the cache.

> **Note:** If your calculation supports an [`AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal), you can use [`cacheSignal()`](/reference/react/cacheSignal) to cancel work if React finishes rendering early.

> **Common Pitfall:** Calling `cache` inside a component creates a new cache every time the component renders, which means caching will not work across components.
>
> To share a cache between components, define your memoized function in a separate module file and import it:
>
> ```js
> // getWeekReport.js
> import {cache} from 'react';
> import {calculateWeekReport} from './report';
> 
> export default cache(calculateWeekReport);
> ```
>
> Then import that shared function in your components.

### Share a snapshot of data

To share data between components, wrap your data-fetching function with `cache`. When multiple components fetch the same data, React makes only one request and shares the cached result.

```js
import {cache} from 'react';
import {fetchTemperature} from './api.js';

const getTemperature = cache(async (city) => {
	return await fetchTemperature(city);
});

async function AnimatedWeatherCard({city}) {
	const temperature = await getTemperature(city);
	// ...
}

async function MinimalWeatherCard({city}) {
	const temperature = await getTemperature(city);
	// ...
}
```

If both cards request data for the same city, they receive the same data snapshot. If they request different cities, separate fetches happen. The city argument acts as the cache key.

> **Note:** Asynchronous rendering with `async`/`await` is supported in Server Components. For Client Components, use the [`use()` hook](/reference/react/use).

### Preload data

You can start asynchronous data fetching before a component actually renders by calling the memoized function early.

```jsx
const getUser = cache(async (id) => {
  return await db.user.query(id);
});

async function Profile({id}) {
  const user = await getUser(id);
  return (
    <section>
      <img src={user.profilePic} />
      <h2>{user.name}</h2>
    </section>
  );
}

function Page({id}) {
  // Start fetching early
  getUser(id);
  // Do other setup work...
  return (
    <>
      <Profile id={id} />
    </>
  );
}
```

When `Page` calls `getUser(id)` without awaiting it, the database query starts in the background while `Page` renders other things. When `Profile` later calls `getUser(id)` and waits for it, the data is likely already ready or loading, reducing load times.

> **Deep Dive:** Caching asynchronous work
>
> When you call an `async` function, it returns a `Promise`. `cache` stores this Promise in its cache.
>
> When you call a memoized async function twice without awaiting the first call, the second call receives the exact same Promise. If the Promise is still pending when awaited, React pauses until it finishes without blocking other rendering tasks.

> **Common Pitfall:** Calling a memoized function outside of React components will not use the cache because cache access requires React context. Always call memoized functions inside components.

---

## Comparing `cache`, `useMemo`, and `memo`

These three APIs all do memoization, but they serve different purposes:

- **`useMemo`**: Used in Client Components to cache expensive calculations between renders. Its cache is local to a single component instance.
- **`cache`**: Used in Server Components to cache data fetches and computations so they can be shared across multiple components during a server request.
- **`memo`**: Used in Client Components to skip re-rendering a component if its props have not changed.

---

## Troubleshooting

### My memoized function still runs every time

Check for common issues:
1. Did you call `cache` inside a component instead of outside in a module? If so, the cache is recreated on every render.
2. Did you call the memoized function outside of a React component?
3. Are your arguments non-primitive types (like objects, arrays, or functions)?

React checks cache hits using shallow equality (`Object.is`). If you pass a brand-new object or array reference on every render, React will see it as a cache miss.

```js
// 🚩 Wrong: `props` is a new object reference every render
const length = calculateNorm(props);

// ✅ Good: Pass primitive values as arguments
const length = calculateNorm(props.x, props.y, props.z);
```

Or pass a stable object reference that does not change between renders.
