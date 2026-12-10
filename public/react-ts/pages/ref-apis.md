# Built-in React APIs

> **In this page:**
> - Learn about core React APIs like `createContext`, `lazy`, `memo`, and `startTransition`.
> - Discover Resource APIs and how to use the `use` hook with Promises and Context.
> - Understand how to use these APIs clearly with TypeScript.

In addition to [Hooks](/reference/react/hooks) and [Components](/reference/react/components), the `react` package exports a few other APIs that are useful for defining components. This page lists all the remaining modern React APIs.

* [`createContext`](/reference/react/createContext) lets you define and provide context to the child components. Used with [`useContext`.](/reference/react/useContext)
* [`lazy`](/reference/react/lazy) lets you defer loading a component's code until it is rendered for the first time.
* [`memo`](/reference/react/memo) lets your component skip re-renders when it receives the same props. Used with [`useMemo`](/reference/react/useMemo) and [`useCallback`.](/reference/react/useCallback)
* [`startTransition`](/reference/react/startTransition) lets you mark a state update as non-urgent. Similar to [`useTransition`.](/reference/react/useTransition)
* [`addTransitionType`](/reference/react/addTransitionType) lets you specify the cause of a Transition. Used with [`startTransition`](/reference/react/startTransition) and [`<ViewTransition>`.](/reference/react/ViewTransition)
* [`act`](/reference/react/act) lets you wrap renders and interactions in tests to make sure all updates finish before you check the results.
* [`cache`](/reference/react/cache) lets you cache the result of a data fetch or a heavy calculation.
* [`cacheSignal`](/reference/react/cacheSignal) lets you know when the `cache()` lifetime has ended.
* [`captureOwnerStack`](/reference/react/captureOwnerStack) reads the current Owner Stack while you are developing and returns it as a text string if available.

---

## Resource APIs

*Resources* are things a component can access without keeping them in its state. For example, a component can read a message straight from a Promise, or read styling information from a context.

You can pass these types of resources to the [`use`](/reference/react/use) API:

* A [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) to read its resolved value.
* A [context](/learn/passing-data-deeply-with-context) to read its current value.
* The value returned by [`browser`](/reference/react-dom/browser) to mark a component as browser-only during server rendering.

```tsx
function MessageComponent({ messagePromise }: { messagePromise: Promise<string> }) {
  const message = use(messagePromise);
  const theme = use(ThemeContext);
  use(browser());
  // ...
}
```
