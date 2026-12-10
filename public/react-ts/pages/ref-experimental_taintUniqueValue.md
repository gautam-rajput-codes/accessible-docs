# experimental_taintUniqueValue

> **In this page:**
> - Learn how `taintUniqueValue` protects sensitive secrets like passwords, keys, and tokens from reaching Client Components.
> - Understand parameters, lifetime scoping, and caveats for using this experimental API.
> - See code examples and best practices for securing data in React Server Components.

`taintUniqueValue` prevents unique sensitive values—such as passwords, keys, or tokens—from being passed to Client Components.

```js
taintUniqueValue(errMessage, lifetime, value)
```

To prevent passing an object containing sensitive data instead of a unique value, see [`taintObjectReference`](/reference/react/experimental_taintObjectReference).

---

## Reference

### `taintUniqueValue(message, lifetime, value)`

Call `taintUniqueValue` with a sensitive secret to register it with React. React will block this value from being passed to any Client Component.

```js
import {experimental_taintUniqueValue} from 'react';

experimental_taintUniqueValue(
  'Do not pass secret keys to the client.',
  process,
  process.env.SECRET_KEY
);
```

#### Parameters

* `message`: The message to display if someone tries to pass `value` to a Client Component. This message appears inside the error thrown by React.
* `lifetime`: An object that indicates how long the value should remain tainted. The value is blocked as long as this object exists. For example, passing `globalThis` taints the value for the entire app lifetime. Usually, this is the object that holds the value.
* `value`: A string, bigint, or `TypedArray`. It must be a unique, high-entropy sequence of characters or bytes (like a cryptographic token, private key, hash, or long password).

#### Returns

`experimental_taintUniqueValue` returns `undefined`.

#### Caveats

* Deriving new values from tainted values removes the protection. Operations like converting to uppercase, concatenating strings, converting to base64, or taking substrings create new untainted values unless you explicitly call `taintUniqueValue` on them.
* Do not use `taintUniqueValue` to protect low-entropy values like PIN codes or short numbers. An attacker could guess the value by trying all possible options.

---

## Usage

### Prevent a token from being passed to Client Components

To ensure sensitive information does not accidentally reach Client Components, use `taintUniqueValue`. If anyone tries to pass a tainted value to the client, React throws an error.

The `lifetime` argument defines how long the value stays tainted. For values that stay tainted forever, you can use `globalThis` or `process`.

```js
import {experimental_taintUniqueValue} from 'react';

experimental_taintUniqueValue(
  'Do not pass a user password to the client.',
  globalThis,
  process.env.SECRET_KEY
);
```

If the secret belongs to a specific record, use that record object as the `lifetime`.

```js
import {experimental_taintUniqueValue} from 'react';

export async function getUser(id) {
  const user = await db`SELECT * FROM users WHERE id = ${id}`;
  experimental_taintUniqueValue(
    'Do not pass a user session token to the client.',
    user,
    user.session.token
  );
  return user;
}
```

> **Common Pitfall:** **Do not rely solely on tainting for security.** Tainting does not protect derived values. For example, converting a tainted password to uppercase creates a brand new, untainted string.
> 
> ```js
> import {experimental_taintUniqueValue} from 'react';
> 
> const password = 'correct horse battery staple';
> 
> experimental_taintUniqueValue(
>   'Do not pass the password to the client.',
>   globalThis,
>   password
> );
> 
> const uppercasePassword = password.toUpperCase() // `uppercasePassword` is not tainted
> ```
> 
> Concatenating strings, encoding to base64, or taking substrings also yields untainted values. Tainting is only one layer of protection; secure apps combine well-designed APIs, isolation patterns, and multiple security layers.

> **Deep Dive:** **Using `server-only` and `taintUniqueValue` to prevent leaking secrets**
> 
> When running Server Components with access to private database passwords or API keys, make sure you never pass them to Client Components.
> 
> ```js
> export async function Dashboard(props) {
>   // DO NOT DO THIS
>   return <Overview password={process.env.API_PASSWORD} />;
> }
> ```
> 
> ```js
> "use client";
> 
> import {useEffect} from 'react';
> 
> export async function Overview({ password }) {
>   useEffect(() => {
>     const headers = { Authorization: password };
>     fetch(url, { headers }).then(...);
>   }, [password]);
>   // ...
> }
> ```
> 
> This mistake leaks the API token to the client, which can cause a security breach.
> 
> Ideally, isolate secrets inside a utility file marked with [`server-only`](https://www.npmjs.com/package/server-only) so it can never be imported on the client.
> 
> ```js
> import "server-only";
> 
> export function fetchAPI(url) {
>   const headers = { Authorization: process.env.API_PASSWORD };
>   return fetch(url, { headers });
> }
> ```
> 
> To protect against accidental refactoring mistakes by team members, taint the actual password:
> 
> ```js
> import "server-only";
> import {experimental_taintUniqueValue} from 'react';
> 
> experimental_taintUniqueValue(
>   'Do not pass the API token password to the client. ' +
>     'Instead do all fetches on the server.',
>   process,
>   process.env.API_PASSWORD
> );
> ```
> 
> Now, whenever anyone tries to pass this password to a Client Component or through a Server Function, React throws the custom error message you provided.

---
