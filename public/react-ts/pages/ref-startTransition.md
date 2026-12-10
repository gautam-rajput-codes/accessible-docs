# startTransition

> **In this page:**
> - What `startTransition` is and how it marks state updates as non-blocking transitions.
> - Parameters, return value, and important caveats when using `startTransition`.
> - Code examples for keeping your user interface responsive during heavy updates.

`startTransition` lets you render a part of the UI in the background.

```tsx
startTransition(action)
```

---

## Reference

### `startTransition(action)`

The `startTransition` function lets you mark a state update as a Transition.

```tsx {7,9}
import { startTransition } from 'react';

function TabContainer() {
  const [tab, setTab] = useState('about');

  function selectTab(nextTab) {
    startTransition(() => {
      setTab(nextTab);
    });
  }
  // ...
}
```

[See more examples below.](#usage)

#### Parameters

* `action`: A function that updates some state by calling one or more `set` functions. React calls `action` immediately with no parameters. It marks all state updates scheduled during the `action` function call as Transitions. Any async calls awaited in the `action` will be included in the transition, but currently require wrapping any `set` functions after the `await` in an additional `startTransition`. State updates marked as Transitions are non-blocking and will not display unwanted loading indicators.

#### Returns

`startTransition` does not return anything.

#### Caveats

* `startTransition` does not provide a way to track whether a Transition is pending. To show a loading indicator while the Transition runs, use [`useTransition`](/reference/react/useTransition) instead.
* You can wrap an update into a Transition only if you have access to the `set` function for that state. If you want to start a Transition based on a prop or custom Hook return value, use [`useDeferredValue`](/reference/react/useDeferredValue) instead.
* The function you pass to `startTransition` runs immediately. It marks all state updates that happen while it runs as Transitions. State updates inside asynchronous timers like `setTimeout` are not marked as Transitions automatically.
* You must wrap any state updates after asynchronous requests in another `startTransition` to keep them marked as Transitions.
* State updates marked as Transitions can be interrupted by other state updates. For example, if you update a chart inside a Transition and then start typing into an input, React will pause the chart update, handle your typing first, and then restart the chart update.
* Transition updates cannot be used to control text inputs.
* If there are multiple ongoing Transitions, React batches them together.

---

## Usage

### Marking a state update as a non-blocking Transition

You can mark a state update as a Transition by wrapping it in a `startTransition` call:

```tsx {7,9}
import { startTransition } from 'react';

function TabContainer() {
  const [tab, setTab] = useState('about');

  function selectTab(nextTab) {
    startTransition(() => {
      setTab(nextTab);
    });
  }
  // ...
}
```

Transitions let you keep your user interface responsive, even on slow devices. 

Your app stays interactive while re-rendering. For example, if a user clicks a tab and then immediately clicks another tab, they do not have to wait for the first tab's re-render to finish.

> **Note:**
> `startTransition` is very similar to [`useTransition`](/reference/react/useTransition), but it does not provide an `isPending` flag to track progress. Because it is a standalone function, it can be used outside components—such as in data libraries. If the function passed to it throws an error or rejects a Promise, React reports it using `reportError`.
> 
> [Learn more about Transitions and see examples on the `useTransition` page.](/reference/react/useTransition)
