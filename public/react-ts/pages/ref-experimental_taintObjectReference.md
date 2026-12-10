# experimental_taintObjectReference

> **In this page:**
> - Learn how `taintObjectReference` protects sensitive objects from being passed to Client Components.
> - Understand parameters, return values, and important caveats for security.
> - See practical code examples for data fetching on React Server Components.

> **Note:** **This API is experimental and is not available in a stable version of React yet.**
> 
> You can try it by upgrading React packages to the most recent experimental version:
> 
> - `react@experimental`
> - `react-dom@experimental`
> - `eslint-plugin-react-hooks@experimental`
> 
> Experimental versions of React may contain bugs. Don't use them in production.
> 
> This API is only available inside React Server Components.

`taintObjectReference` lets you prevent a specific object instance from being passed to a Client Component, such as a sensitive `user` object.

```tsx
experimental_taintObjectReference(message, object);
```

To prevent passing a key, hash, or token, see [`taintUniqueValue`](/reference/react/experimental_taintUniqueValue).

---

## Reference

### `taintObjectReference(message, object)`

Call `taintObjectReference` with an object to register it with React. This tells React that the object should not be passed to the Client as-is.

```tsx
import {experimental_taintObjectReference} from 'react';

experimental_taintObjectReference(
  'Do not pass ALL environment variables to the client.',
  process.env
);
```

[See more examples below.](#usage)

#### Parameters

* `message`: The message you want to display if the object gets passed to a Client Component. This message becomes part of the error thrown when the object is passed.
* `object`: The object to be tainted. Functions and class instances can also be passed to `taintObjectReference`. Functions and classes are already blocked from being passed to Client Components, but this function lets you replace React's default error message with your own custom `message`. When a specific instance of a Typed Array is passed, other copies of the Typed Array are not tainted.

#### Returns

`experimental_taintObjectReference` returns `undefined`.

#### Caveats

- Recreating or cloning a tainted object creates a new, untainted object that may still contain sensitive data. For example, if you have a tainted `user` object, `const userInfo = {name: user.name, ssn: user.ssn}` or `{...user}` creates new objects that are **not** tainted. `taintObjectReference` only protects against simple mistakes where the original object is passed through to a Client Component unchanged.

> **Common Pitfall:** **Do not rely on just tainting for security.** Tainting an object does not prevent leaking every possible derived value. For example, cloning a tainted object creates a new untainted object. Using data from a tainted object (such as `{secret: taintedObj.secret}`) creates a new value or object that is not tainted. Tainting is only one layer of protection. A secure app needs multiple layers of protection, well-designed APIs, and good isolation patterns.

---

## Usage

### Prevent user data from unintentionally reaching the client

A Client Component should never accept objects that carry sensitive data. Ideally, data-fetching functions should not expose data that the current user lacks permission to access. Mistakes can happen during refactoring. To protect against these mistakes down the line, we can "taint" the user object in our data API.

```tsx
import {experimental_taintObjectReference} from 'react';

export async function getUser(id: string) {
  const user = await db`SELECT * FROM users WHERE id = ${id}`;
  experimental_taintObjectReference(
    'Do not pass the entire user object to the client. ' +
      'Instead, pick off the specific properties you need for this use case.',
    user,
  );
  return user;
}
```

Now, whenever anyone tries to pass this object to a Client Component, React throws an error with your custom error message.

> **Deep Dive:** **Protecting against leaks in data fetching**
> 
> If you run a Server Components environment with access to sensitive data, you must be careful not to pass objects straight through:
> 
> ```tsx
> // api.ts
> export async function getUser(id: string) {
>   const user = await db`SELECT * FROM users WHERE id = ${id}`;
>   return user;
> }
> ```
> 
> ```tsx
> // Profile.tsx
> import { getUser } from './api.ts';
> import { InfoCard } from './components.tsx';
> 
> export async function Profile(props: { userId: string }) {
>   const user = await getUser(props.userId);
>   // DO NOT DO THIS
>   return <InfoCard user={user} />;
> }
> ```
> 
> ```tsx
> // components.tsx
> "use client";
> 
> export async function InfoCard({ user }: { user: any }) {
>   return <div>{user.name}</div>;
> }
> ```
> 
> Ideally, `getUser` should not expose data that the current user should not access. To prevent passing the `user` object to a Client Component down the line, we can taint the user object:
> 
> ```tsx
> // api.ts
> import {experimental_taintObjectReference} from 'react';
> 
> export async function getUser(id: string) {
>   const user = await db`SELECT * FROM users WHERE id = ${id}`;
>   experimental_taintObjectReference(
>     'Do not pass the entire user object to the client. ' +
>       'Instead, pick off the specific properties you need for this use case.',
>     user,
>   );
>   return user;
> }
> ```
> 
> Now, if anyone tries to pass the `user` object to a Client Component, React throws an error with your custom message.
