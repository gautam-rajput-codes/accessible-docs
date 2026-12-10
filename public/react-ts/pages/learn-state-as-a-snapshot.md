# State as a Snapshot

> **In this page:**
> - How setting state triggers re-renders and takes a snapshot of your UI in time
> - Why state values do not change immediately inside the same render or asynchronous event handlers
> - How event handlers always see the fixed state snapshot from when they were created

<Intro>

State variables might look like regular JavaScript variables that you can read and write to. However, state behaves more like a snapshot. Setting it does not change the state variable you already have, but instead triggers a re-render.

</Intro>

## Setting state triggers renders

You might think of your user interface as changing directly in response to a user event like a click. In React, it works a little differently. Setting state tells React to request a re-render. For an interface to react to an event, you must update the state.

In this example, when you press "Send", `setIsSent(true)` tells React to re-render the UI:

```tsx
import { useState } from 'react';

export default function Form() {
  const [isSent, setIsSent] = useState(false);
  const [message, setMessage] = useState('Hi!');
  
  if (isSent) {
    return <h1>Your message is on its way!</h1>
  }
  
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      setIsSent(true);
      sendMessage(message);
    }}>
      <textarea
        placeholder="Message"
        value={message}
        onChange={e => setMessage(e.target.value)}
      />
      <button type="submit">Send</button>
    </form>
  );
}

function sendMessage(message: string) {
  // ...
}
```

```css
label, textarea { margin-bottom: 10px; display: block; }
```

Here is what happens when you click the button:

1. The `onSubmit` event handler runs.
2. `setIsSent(true)` updates `isSent` and queues a new render.
3. React re-renders the component based on the new `isSent` value.

Let's take a closer look at how state and rendering work together.

## Rendering takes a snapshot in time

Rendering means React is calling your component function. The JSX you return from that function is like a snapshot of the UI in time. Its props, event handlers, and local variables are all calculated **using its state at the time of that render.**

Unlike a static photograph, the UI snapshot you return is interactive. It includes event handlers that specify what happens when a user takes an action. React updates the screen to match this snapshot and connects your event handlers.

When React re-renders a component:

1. React calls your component function again.
2. Your function returns a new JSX snapshot.
3. React updates the screen to match this new snapshot.

State lives inside React itself, outside your component function. When React calls your component, it gives you a snapshot of the state for that specific render. Your component returns a UI snapshot calculated using those exact state values.

For example, suppose you click a "+3" button that calls `setNumber(number + 1)` three times in a row:

```tsx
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

Notice that `number` only increments **once** per click! 

**Setting state only changes it for the *next* render.** During the current render, `number` is `0`. Even after calling `setNumber(number + 1)`, the `number` variable inside that click handler remains `0`:

1. `setNumber(number + 1)` uses `number = 0`, so it prepares to set `number` to `1`.
2. `setNumber(number + 1)` uses `number = 0`, so it prepares to set `number` to `1`.
3. `setNumber(number + 1)` uses `number = 0`, so it prepares to set `number` to `1`.

Because `number` is `0` throughout the entire event handler, you are setting the state to `1` three separate times. After your event handler finishes, React re-renders the component with `number` equal to `1` instead of `3`.

## State over time

A state variable's value never changes within a single render, even if your event handler's code runs asynchronously (like inside a `setTimeout`). 

Consider this example where an alert is delayed:

```tsx
import { useState } from 'react';

export default function Counter() {
  const [number, setNumber] = useState(0);

  return (
    <>
      <h1>{number}</h1>
      <button onClick={() => {
        setNumber(number + 5);
        setTimeout(() => {
          alert(number);
        }, 3000);
      }}>+5</button>
    </>
  )
}
```

```css
button { display: inline-block; margin: 10px; font-size: 20px; }
h1 { display: inline-block; margin: 10px; width: 30px; text-align: center; }
```

If you click "+5" and wait for the alert, it will display `0`, not `5`. This is because the alert captured the snapshot of `number` at the exact time the user clicked the button. 

**React keeps state values fixed within one render's event handlers.** You don't need to worry whether the state changes while your code is running.

---

## Key Takeaways

- Setting state requests a new render.
- React stores state outside of your component.
- When you call `useState`, React gives you a snapshot of the state *for that specific render*.
- Variables and event handlers do not change during a render. Every render has its own fixed set of values.
- Event handlers created in the past always see the state snapshot from the render in which they were created.

---

## Practice

### Implement a traffic light

Here is a crosswalk light component that toggles when the button is pressed:

```tsx
import { useState } from 'react';

export default function TrafficLight() {
  const [walk, setWalk] = useState(true);

  function handleClick() {
    setWalk(!walk);
  }

  return (
    <>
      <button onClick={handleClick}>
        Change to {walk ? 'Stop' : 'Walk'}
      </button>
      <h1 style={{
        color: walk ? 'darkgreen' : 'darkred'
      }}>
        {walk ? 'Walk' : 'Stop'}
      </h1>
    </>
  );
}
```

```css
h1 { margin-top: 20px; }
```

**Task:** Add an `alert` to the click handler. When the light is green and says "Walk", clicking the button should say "Stop is next". When the light is red and says "Stop", clicking the button should say "Walk is next".

Does it make a difference whether you put the `alert` before or after the `setWalk` call?

### Solution

Your `alert` can be placed either before or after `setWalk`:

```tsx
import { useState } from 'react';

export default function TrafficLight() {
  const [walk, setWalk] = useState(true);

  function handleClick() {
    setWalk(!walk);
    alert(walk ? 'Stop is next' : 'Walk is next');
  }

  return (
    <>
      <button onClick={handleClick}>
        Change to {walk ? 'Stop' : 'Walk'}
      </button>
      <h1 style={{
        color: walk ? 'darkgreen' : 'darkred'
      }}>
        {walk ? 'Walk' : 'Stop'}
      </h1>
    </>
  );
}
```

```css
h1 { margin-top: 20px; }
```

**Why it works:** Whether you put the alert before or after `setWalk` makes no difference. The value of `walk` for that render is fixed. Calling `setWalk` only changes the state for the *next* render, leaving the current event handler's snapshot untouched.
