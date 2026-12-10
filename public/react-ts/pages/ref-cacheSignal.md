# cacheSignal

> **In this page:**
> - Learn how `cacheSignal()` lets you know when a React cache lifetime ends using an `AbortSignal`.
> - See how to cancel in-flight requests during React Server Component rendering.
> - Learn how to ignore expected cancellation errors cleanly.

`cacheSignal` is currently only used with [React Server Components](/blog/2023/03/22/react-labs-what-we-have-been-working-on-march-2023#react-server-components).

`cacheSignal` allows you to know when the `cache()` lifetime is over.

```js
const signal = cacheSignal();
```

---

## Reference

### `cacheSignal`

Call `cacheSignal` to get an `AbortSignal`.

```js
import {cacheSignal} from 'react';
async function Component() {
  await fetch(url, { signal: cacheSignal() });
}
```

When React finishes rendering, the `AbortSignal` will abort. This lets you cancel any work that is still running but no longer needed.

Rendering is finished when:
- React successfully completes rendering.
- The render is aborted.
- The render fails.

#### Parameters

This function does not accept any parameters.

#### Returns

`cacheSignal` returns an `AbortSignal` if you call it during rendering. Otherwise, it returns `null`.

#### Caveats

- `cacheSignal` is currently for use in [React Server Components](/reference/rsc/server-components) only. In Client Components, it currently returns `null`. In the future, it may also be used in Client Components when a client cache refreshes or invalidates. Do not assume it will always be `null` on the client.
- If called outside of rendering, `cacheSignal` returns `null` to show that the current scope is not cached forever.

---

## Usage

### Cancel in-flight requests

Call `cacheSignal` to abort in-flight requests.

```js
import {cache, cacheSignal} from 'react';
const dedupedFetch = cache(fetch);
async function Component() {
  await dedupedFetch(url, { signal: cacheSignal() });
}
```

> **Common Pitfall:** You cannot use `cacheSignal` to abort async work started outside of rendering. For example:
> 
> ```js
> import {cacheSignal} from 'react';
> // 🚩 Pitfall: The request will not be aborted if the rendering of `Component` is finished.
> const response = fetch(url, { signal: cacheSignal() });
> async function Component() {
>   await response;
> }
> ```

### Ignore errors after React has finished rendering

If a function throws an error, it might be due to cancellation (for example, if the database connection was closed). You can use the `aborted` property to check if an error happened because of cancellation or if it is a real error. You can then ignore errors caused by cancellation.

```js
import {cacheSignal} from "react";
import {queryDatabase, logError} from "./database";

async function getData(id) {
  try {
     return await queryDatabase(id);
  } catch (x) {
     if (!cacheSignal()?.aborted) {
        // Only log if it's a real error and not due to cancellation
        logError(x);
      }
      return null;
   }
}

async function Component({id}) {
  const data = await getData(id);
  if (data === null) {
    return <div>No data available</div>;
  }
  return <div>{data.name}</div>;
}
```
