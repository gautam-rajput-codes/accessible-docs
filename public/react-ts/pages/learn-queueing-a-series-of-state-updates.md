# Queueing a Series of State Updates

> **In this page:**
> * Learn what state batching is and how React processes multiple state updates.
> * Discover how to apply several updates to the same state variable in a row using updater functions.

## Introduction

Setting a state variable queues another render. But sometimes you want to perform multiple operations on the value before queueing the next render. To do this, it helps to understand how React batches state updates.

## React Batches State Updates

You might expect that clicking the "+3" button will increment the counter three times because it calls `setNumber(number + 1)` three times:

```js
import { useState } from 'react';

export default function Counter() {
  const [number, setNumber] = useState(0);

  return (
    <>
      <h1>{number}</h1>
      <button onClick={() => {
        setNumber(number + 1);
        setNumber(number + 1);
        setNumber(number + 1);
      }}>+3</button>
    </>
  )
}
```

```css
button { display: inline-block; margin: 10px; font-size: 20px; }
h1 { display: inline-block; margin: 10px; width: 30px; text-align: center; }
```

However, each render's state values are fixed. The value of `number` inside the first render's event handler is always `0`, no matter how many times you call `setNumber(number + 1)`:

```js
setNumber(0 + 1);
setNumber(0 + 1);
setNumber(0 + 1);
```

There is another factor at play. **React waits until *all* code in the event handler has run before processing your state updates.** This is why the re-render happens only *after* all these `setNumber()` calls finish.

This is like a waiter taking an order at a restaurant. A waiter doesn't run to the kitchen the moment you mention your first dish. Instead, they let you finish your order, make changes, and even take orders from other people at the table.

This lets you update multiple state variables—even from multiple components—without triggering too many re-renders. But it also means the UI won't update until _after_ your event handler completes. 

This behavior is called **batching**. It makes your React app run much faster and avoids confusing "half-finished" renders where only some variables are updated.

> **Note:** React does not batch across *multiple* intentional events like separate clicks—each click is handled separately. React only batches when it is safe to do so.

## Updating the Same State Multiple Times Before the Next Render

If you want to update the same state variable multiple times before the next render, you can pass a *function* instead of the next state value. For example, pass `setNumber(n => n + 1)` instead of `setNumber(number + 1)`. This tells React to calculate the next state based on the previous one in the queue.

Try incrementing the counter now:

```js
import { useState } from 'react';

export default function Counter() {
  const [number, setNumber] = useState(0);

  return (
    <>
      <h1>{number}</h1>
      <button onClick={() => {
        setNumber(n => n + 1);
        setNumber(n => n + 1);
        setNumber(n => n + 1);
      }}>+3</button>
    </>
  )
}
```

```css
button { display: inline-block; margin: 10px; font-size: 20px; }
h1 { display: inline-block; margin: 10px; width: 30px; text-align: center; }
```

Here, `n => n + 1` is called an **updater function**. When you pass it to a state setter:

1. React queues this function to run after all other code in the event handler finishes.
2. During the next render, React goes through the queue and calculates the final updated state.

Here is how React works through these lines:

```js
setNumber(n => n + 1);
setNumber(n => n + 1);
setNumber(n => n + 1);
```

1. `setNumber(n => n + 1)`: React adds this function to a queue.
2. `setNumber(n => n + 1)`: React adds this function to a queue.
3. `setNumber(n => n + 1)`: React adds this function to a queue.

When `useState` runs during the next render, React goes through the queue. The previous `number` state was `0`, so React passes `0` to the first updater function. Then React takes the return value and passes it to the next updater function, and so on:

| Queued Update | `n` | Returns |
| --- | --- | --- |
| `n => n + 1` | `0` | `0 + 1 = 1` |
| `n => n + 1` | `1` | `1 + 1 = 2` |
| `n => n + 1` | `2` | `2 + 1 = 3` |

React stores `3` as the final result and returns it from `useState`.

### What Happens If You Update State After Replacing It?

Consider this event handler:

```js
<button onClick={() => {
  setNumber(number + 5);
  setNumber(n => n + 1);
}}>
```

```js
import { useState } from 'react';

export default function Counter() {
  const [number, setNumber] = useState(0);

  return (
    <>
      <h1>{number}</h1>
      <button onClick={() => {
        setNumber(number + 5);
        setNumber(n => n + 1);
      }}>Increase the number</button>
    </>
  )
}
```

```css
button { display: inline-block; margin: 10px; font-size: 20px; }
h1 { display: inline-block; margin: 10px; width: 30px; text-align: center; }
```

Here is what React does:

1. `setNumber(number + 5)`: Since `number` is `0`, React adds *"replace with `5`"* to its queue.
2. `setNumber(n => n + 1)`: React adds the updater function to its queue.

During the next render, React processes the queue:

| Queued Update | `n` | Returns |
| --- | --- | --- |
| "replace with `5`" | `0` (unused) | `5` |
| `n => n + 1` | `5` | `5 + 1 = 6` |

React stores `6` as the final result.

> **Note:** `setState(5)` works just like `setState(n => 5)`, where `n` is simply unused!

### What Happens If You Replace State After Updating It?

Let's try another example:

```js
<button onClick={() => {
  setNumber(number + 5);
  setNumber(n => n + 1);
  setNumber(42);
}}>
```

```js
import { useState } from 'react';

export default function Counter() {
  const [number, setNumber] = useState(0);

  return (
    <>
      <h1>{number}</h1>
      <button onClick={() => {
        setNumber(number + 5);
        setNumber(n => n + 1);
        setNumber(42);
      }}>Increase the number</button>
    </>
  )
}
```

```css
button { display: inline-block; margin: 10px; font-size: 20px; }
h1 { display: inline-block; margin: 10px; width: 30px; text-align: center; }
```

Here is how React processes this queue:

1. `setNumber(number + 5)`: Adds *"replace with `5`"* to the queue.
2. `setNumber(n => n + 1)`: Adds the updater function to the queue.
3. `setNumber(42)`: Adds *"replace with `42`"* to the queue.

During the next render, React goes through the queue:

| Queued Update | `n` | Returns |
| --- | --- | --- |
| "replace with `5`" | `0` (unused) | `5` |
| `n => n + 1` | `5` | `5 + 1 = 6` |
| "replace with `42`" | `6` (unused) | `42` |

React stores `42` as the final result.

To summarize how `setNumber` works:
* An **updater function** (e.g., `n => n + 1`) is added to the queue.
* Any **other value** (e.g., `5` or `42`) replaces the queue with that value, ignoring prior updates.

After the event handler completes, React triggers a re-render and processes the queue. Updater functions run during rendering, so **updater functions must be pure** and only *return* the result without side effects. In Strict Mode, React runs each updater function twice (discarding the second result) to help catch mistakes.

### Naming Conventions

It is common to name the updater function parameter using the first letters of the state variable:

```js
setEnabled(e => !e);
setLastName(ln => ln.reverse());
setFriendCount(fc => fc * 2);
```

If you prefer more descriptive code, you can use the full name (`enabled => !enabled`) or a prefix (`prevEnabled => !prevEnabled`).

## Key Takeaways

* Setting state does not change the variable in the current render; it requests a new render.
* React processes state updates after event handlers finish running (batching).
* To update the same state multiple times in one event, pass an updater function like `setNumber(n => n + 1)`.

## Practice

### Fix a Request Counter

You are working on an art marketplace app where users can submit multiple orders for an art item. Each time the user presses "Buy", the "Pending" counter should increase by one. After three seconds, the "Pending" counter should decrease, and the "Completed" counter should increase.

However, the "Pending" counter decreases to `-1` when clicked, and clicking fast leads to unpredictable behavior. Fix both counters.

```js
import { useState } from 'react';

export default function RequestTracker() {
  const [pending, setPending] = useState(0);
  const [completed, setCompleted] = useState(0);

  async function handleClick() {
    setPending(pending + 1);
    await delay(3000);
    setPending(pending - 1);
    setCompleted(completed + 1);
  }

  return (
    <>
      <h3>Pending: {pending}</h3>
      <h3>Completed: {completed}</h3>
      <button onClick={handleClick}>Buy</button>
    </>
  );
}

function delay(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}
```

#### Solution

Inside `handleClick`, `pending` and `completed` refer to their values at the time of the click event. Using updater functions ensures you update state based on the latest value rather than the stale value from the click time:

```js
import { useState } from 'react';

export default function RequestTracker() {
  const [pending, setPending] = useState(0);
  const [completed, setCompleted] = useState(0);

  async function handleClick() {
    setPending(p => p + 1);
    await delay(3000);
    setPending(p => p - 1);
    setCompleted(c => c + 1);
  }

  return (
    <>
      <h3>Pending: {pending}</h3>
      <h3>Completed: {completed}</h3>
      <button onClick={handleClick}>Buy</button>
    </>
  );
}

function delay(ms) {
  return new Promise(resolve => {
    setTimeout(resolve, ms);
  });
}
```

### Implement the State Queue Yourself

In this challenge, you will implement the `getFinalState` function to return the correct result for four test cases.

You receive `baseState` (initial state) and `queue` (an array of numbers and updater functions).

```js
export function getFinalState(baseState, queue) {
  let finalState = baseState;

  // TODO: do something with the queue...

  return finalState;
}
```

```js
import { getFinalState } from './processQueue.js';

function increment(n) {
  return n + 1;
}
increment.toString = () => 'n => n+1';

export default function App() {
  return (
    <>
      <TestCase baseState={0} queue={[1, 1, 1]} expected={1} />
      <hr />
      <TestCase baseState={0} queue={[increment, increment, increment]} expected={3} />
      <hr />
      <TestCase baseState={0} queue={[5, increment]} expected={6} />
      <hr />
      <TestCase baseState={0} queue={[5, increment, 42]} expected={42} />
    </>
  );
}

function TestCase({ baseState, queue, expected }) {
  const actual = getFinalState(baseState, queue);
  return (
    <>
      <p>Base state: <b>{baseState}</b></p>
      <p>Queue: <b>[{queue.join(', ')}]</b></p>
      <p>Expected result: <b>{expected}</b></p>
      <p style={{ color: actual === expected ? 'green' : 'red' }}>
        Your result: <b>{actual}</b> ({actual === expected ? 'correct' : 'wrong'})
      </p>
    </>
  );
}
```

#### Solution

Here is the implementation of `getFinalState`:

```js
export function getFinalState(baseState, queue) {
  let finalState = baseState;

  for (let update of queue) {
    if (typeof update === 'function') {
      finalState = update(finalState);
    } else {
      finalState = update;
    }
  }

  return finalState;
}
```

This matches how React calculates the final state from the update queue.
