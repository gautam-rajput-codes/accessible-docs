# useInsertionEffect

> **In this page:**
> - Learn why `useInsertionEffect` is built for CSS-in-JS library authors.
> - Understand how to insert dynamic styles before layout effects run.
> - Review reference parameters, returns, caveats, and usage examples.

> **Common Pitfall:**
> 
> `useInsertionEffect` is meant for CSS-in-JS library authors. Unless you are writing a CSS-in-JS library and need a place to inject styles into the DOM, you should use [`useEffect`](/reference/react/useEffect) or [`useLayoutEffect`](/reference/react/useLayoutEffect) instead.

> **Introduction**
> 
> `useInsertionEffect` lets you insert elements into the DOM before any layout effects fire.
> 
> ```ts
> useInsertionEffect(setup, dependencies?)
> ```

---

## Reference

### `useInsertionEffect(setup, dependencies?)`

Call `useInsertionEffect` to insert styles before any effects fire that need to read layout:

```ts
import { useInsertionEffect } from 'react';

// Inside your CSS-in-JS library
function useCSS(rule: string): string {
  useInsertionEffect(() => {
    // ... inject <style> tags here ...
  });
  return rule;
}
```

[See more examples below.](#usage)

#### Parameters

* `setup`: The function containing your effect's logic. 
  - Your setup function can optionally return a *cleanup* function.
  - When your component is added to the DOM—before layout effects fire—React runs your setup function.
  - After re-renders with changed dependencies, React first runs the cleanup function with old values, then runs the setup function with new values.
  - When your component is removed from the DOM, React runs your cleanup function.

* **optional** `dependencies`: A list of all reactive values referenced inside the `setup` code.
  - Reactive values include props, state, and all variables and functions declared directly inside your component body.
  - If your linter is configured for React, it verifies that every reactive value is correctly specified.
  - The list of dependencies must have a constant number of items and be written inline like `[dep1, dep2, dep3]`.
  - React compares each dependency using [`Object.is`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is).
  - If you omit dependencies, your effect re-runs after every re-render of the component.

#### Returns

`useInsertionEffect` returns `undefined`.

#### Caveats

* Effects only run on the client. They do not run during server rendering.
* You cannot update state from inside `useInsertionEffect`.
* When `useInsertionEffect` runs, refs are not attached yet.
* `useInsertionEffect` may run either before or after the DOM has been updated. You should not rely on the DOM being updated at any particular time.
* Unlike other effects (which run all cleanups and then all setups), `useInsertionEffect` fires both cleanup and setup one component at a time. This interleaves the cleanup and setup functions.

---

## Usage

### Injecting dynamic styles from CSS-in-JS libraries

Traditionally, you style React components using plain CSS:

```tsx
// In your JS/TS file:
<button className="success" />

// In your CSS file:
.success { color: green; }
```

Some teams prefer to author styles directly in JavaScript or TypeScript code instead of writing CSS files. This usually requires using a CSS-in-JS library. There are three common approaches to CSS-in-JS:

1. Static extraction to CSS files with a compiler.
2. Inline styles, such as `<div style={{ opacity: 1 }}>`.
3. Runtime injection of `<style>` tags.

If you use CSS-in-JS, we recommend combining the first two approaches (CSS files for static styles, inline styles for dynamic styles). **We do not recommend runtime `<style>` tag injection for two reasons:**

1. Runtime injection forces the browser to recalculate styles a lot more often.
2. Runtime injection can be very slow if it happens at the wrong time in the React lifecycle.

While the first problem cannot be solved, `useInsertionEffect` helps you solve the second problem.

Call `useInsertionEffect` to insert the styles before any layout effects fire:

```ts
// Inside your CSS-in-JS library
const isInserted = new Set<string>();

function useCSS(rule: string): string {
  useInsertionEffect(() => {
    // Runtime injection of <style> tags is not recommended.
    // But if you must do it, do it in useInsertionEffect.
    if (!isInserted.has(rule)) {
      isInserted.add(rule);
      document.head.appendChild(getStyleForRule(rule));
    }
  });
  return rule;
}

function Button() {
  const className = useCSS('...');
  return <div className={className} />;
}
```

Like `useEffect`, `useInsertionEffect` does not run on the server. If you need to collect used CSS rules on the server, you can do it during rendering:

```ts
const collectedRulesSet = new Set<string>();

function useCSS(rule: string): string {
  if (typeof window === 'undefined') {
    collectedRulesSet.add(rule);
  }
  useInsertionEffect(() => {
    // ...
  });
  return rule;
}
```

[Read more about upgrading CSS-in-JS libraries with runtime injection to `useInsertionEffect`.](https://github.com/reactwg/react-18/discussions/110)

> **Deep Dive:**
> 
> #### How is this better than injecting styles during rendering or useLayoutEffect?
> 
> If you insert styles during rendering and React is processing a [non-blocking update](/reference/react/useTransition#perform-non-blocking-updates-with-actions), the browser will recalculate styles every single frame while rendering a component tree. This can be **extremely slow**.
> 
> `useInsertionEffect` is better than [`useLayoutEffect`](/reference/react/useLayoutEffect) or [`useEffect`](/reference/react/useEffect) because it ensures that by the time other effects run in your components, the `<style>` tags have already been inserted. Otherwise, layout calculations in regular effects would be wrong due to outdated styles.
