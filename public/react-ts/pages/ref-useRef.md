# useRef

> **In this page:**
> - Learn how to use `useRef` to store values without triggering re-renders.
> - Discover how to use `useRef` to access and manipulate DOM elements.
> - Understand important rules and best practices for working with refs in TypeScript.

> **Note:**
> `useRef` is a React Hook that lets you reference a value that is not needed for rendering.
> 
> ```ts
> const ref = useRef(initialValue);
> ```

---

## Reference

### `useRef(initialValue)`

Call `useRef` at the top level of your component to declare a ref.

```ts
import { useRef } from 'react';

function MyComponent() {
  const intervalRef = useRef<number>(0);
  const inputRef = useRef<HTMLInputElement>(null);
  // ...
}
```

#### Parameters

- `initialValue`: The initial value you want to give the ref object's `current` property. It can be of any type. React ignores this argument after the first render.

#### Returns

`useRef` returns an object with a single property:
- `current`: Initially set to your `initialValue`. You can change it later. If you pass the ref object to React as a `ref` attribute on a JSX node, React updates its `current` property to point to that DOM node.

On future renders, `useRef` returns the exact same object.

#### Caveats

- You can change (`mutate`) `ref.current`. Unlike state, refs are mutable. However, if the ref holds an object used for rendering (like state), do not mutate that object directly.
- Changing `ref.current` does **not** trigger a re-render. React does not know when a ref changes because a ref is a plain JavaScript object.
- Never read or write `ref.current` during rendering, except for initialization. Doing this makes your component's behavior unpredictable.
- In Strict Mode, React calls your component function twice during development to help find accidental impurities. Each ref object is created twice, but one is discarded. If your component is pure, this has no effect.

---

## Usage

### Referencing a value with a ref

Call `useRef` at the top level of your component to create one or more refs.

```ts
import { useRef } from 'react';

function Stopwatch() {
  const intervalRef = useRef<number>(0);
  // ...
}
```

`useRef` returns a ref object with a single `current` property. It starts with the initial value you provided.

On later renders, `useRef` gives you back the same object. You can update its `current` property to store information and read it later. This is similar to state, but with one key difference:

**Changing a ref does not trigger a re-render.** This makes refs ideal for storing values that do not affect what appears on the screen. For example, if you need to store an interval ID and clear it later, store it in a ref. Update the `current` property directly:

```ts
function handleStartClick() {
  const intervalId = setInterval(() => {
    // ...
  }, 1000);
  intervalRef.current = intervalId;
}
```

Later, you can read the interval ID from the ref to stop the interval:

```ts
function handleStopClick() {
  const intervalId = intervalRef.current;
  clearInterval(intervalId);
}
```

Using a ref ensures that:
- Your information persists across re-renders (unlike regular variables, which reset every render).
- Changing the value does **not** cause a re-render (unlike state variables).
- The information is local to that specific copy of your component (unlike shared variables outside the component).

#### Examples of referencing a value with useRef

##### Click counter

This component uses a ref to count how many times a button is clicked. It is safe to use a ref here instead of state because the click count is only read and touched inside an event handler.

```tsx
import { useRef } from 'react';

export default function Counter() {
  const ref = useRef<number>(0);

  function handleClick() {
    ref.current = ref.current + 1;
    alert('You clicked ' + ref.current + ' times!');
  }

  return (
    <button onClick={handleClick}>
      Click me!
    </button>
  );
}
```

If you display `{ref.current}` in JSX, the number on the screen will not update when you click. Setting `ref.current` does not trigger a re-render. Use state for data that affects rendering.

##### A stopwatch

This example combines state and refs. `startTime` and `now` are state variables because they control what appears on the screen. We also store an interval ID in a ref so we can stop the clock when needed.

```tsx
import { useState, useRef } from 'react';

export default function Stopwatch() {
  const [startTime, setStartTime] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  function handleStart() {
    setStartTime(Date.now());
    setNow(Date.now());

    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
    }
    intervalRef.current = window.setInterval(() => {
      setNow(Date.now());
    }, 10);
  }

  function handleStop() {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
    }
  }

  let secondsPassed = 0;
  if (startTime != null && now != null) {
    secondsPassed = (now - startTime) / 1000;
  }

  return (
    <>
      <h1>Time passed: {secondsPassed.toFixed(3)}</h1>
      <button onClick={handleStart}>
        Start
      </button>
      <button onClick={handleStop}>
        Stop
      </button>
    </>
  );
}
```

> **Common Pitfall:**
> 
> **Do not read or write `ref.current` during rendering.**
> 
> React expects your component functions to act as pure functions:
> - Given the same props, state, and context, a component must always return the same JSX.
> - Calling a component should not cause side effects or modify external variables.
> 
> Reading or writing a ref during render violates this rule.
> 
> ```tsx
> function MyComponent() {
>   // 🚩 Don't write a ref during rendering
>   myRef.current = 123;
> 
>   // 🚩 Don't read a ref during rendering
>   return <h1>{myOtherRef.current}</h1>;
> }
> ```
> 
> Always read and write refs inside **event handlers or effects** instead:
> 
> ```tsx
> function MyComponent() {
>   useEffect(() => {
>     // ✅ Safe to read/write refs in effects
>     myRef.current = 123;
>   });
> 
>   function handleClick() {
>     // ✅ Safe to read/write refs in event handlers
>     doSomething(myOtherRef.current);
>   }
> }
> ```

---

### Manipulating the DOM with a ref

Refs are commonly used to interact directly with DOM nodes. React has built-in support for this.

First, declare a ref object with an initial value of `null`:

```ts
import { useRef } from 'react';

function MyComponent() {
  const inputRef = useRef<HTMLInputElement>(null);
  // ...
}
```

Next, pass your ref object to the `ref` attribute of the JSX element you want to control:

```tsx
return <input ref={inputRef} />;
```

Once React creates the DOM node and puts it on the screen, it assigns the DOM node to `inputRef.current`. Now you can call DOM methods like `.focus()`:

```ts
function handleClick() {
  inputRef.current?.focus();
}
```

React resets `current` back to `null` when the node is removed from the screen.

#### Examples of manipulating the DOM with useRef

##### Focusing a text input

Clicking the button focuses the input field using a ref:

```tsx
import { useRef } from 'react';

export default function Form() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleClick() {
    inputRef.current?.focus();
  }

  return (
    <>
      <input ref={inputRef} />
      <button onClick={handleClick}>
        Focus the input
      </button>
    </>
  );
}
```

##### Scrolling an image into view

This example uses a ref on a list element to scroll a specific image into view using `querySelectorAll`:

```tsx
import { useRef } from 'react';

export default function CatFriends() {
  const listRef = useRef<HTMLUListElement>(null);

  function scrollToIndex(index: number) {
    const listNode = listRef.current;
    if (!listNode) return;
    const imgNode = listNode.querySelectorAll('li > img')[index] as HTMLElement;
    imgNode?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center'
    });
  }

  return (
    <>
      <nav>
        <button onClick={() => scrollToIndex(0)}>Neo</button>
        <button onClick={() => scrollToIndex(1)}>Millie</button>
        <button onClick={() => scrollToIndex(2)}>Bella</button>
      </nav>
      <div>
        <ul ref={listRef}>
          <li>
            <img src="https://placecats.com/neo/300/200" alt="Neo" />
          </li>
          <li>
            <img src="https://placecats.com/millie/200/200" alt="Millie" />
          </li>
          <li>
            <img src="https://placecats.com/bella/199/200" alt="Bella" />
          </li>
        </ul>
      </div>
    </>
  );
}
```

##### Playing and pausing a video

This example uses a ref to call `play()` and `pause()` on a `<video>` element:

```tsx
import { useState, useRef } from 'react';

export default function VideoPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  function handleClick() {
    const nextIsPlaying = !isPlaying;
    setIsPlaying(nextIsPlaying);

    if (nextIsPlaying) {
      ref.current?.play();
    } else {
      ref.current?.pause();
    }
  }

  return (
    <>
      <button onClick={handleClick}>
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <video
        width="250"
        ref={ref}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      >
        <source
          src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
          type="video/mp4"
        />
      </video>
    </>
  );
}
```

##### Exposing a ref to your own component

To let a parent component control a DOM node inside a child component, you can pass a `ref` prop down to the child:

```tsx
import { useRef } from 'react';

type MyInputProps = {
  ref: React.RefObject<HTMLInputElement | null>;
};

function MyInput({ ref }: MyInputProps) {
  return <input ref={ref} />;
}

export default function Form() {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleClick() {
    inputRef.current?.focus();
  }

  return (
    <>
      <MyInput ref={inputRef} />
      <button onClick={handleClick}>
        Focus the input
      </button>
    </>
  );
}
```

---

### Avoiding recreating ref contents

React stores the initial ref value once and ignores it on later renders. If you create an expensive object inside `useRef()`, it gets created on every render even though React throws the result away:

```ts
// 🚩 VideoPlayer is instantiated on every render
const playerRef = useRef(new VideoPlayer());
```

To prevent this waste, initialize the ref conditionally instead:

```ts
const playerRef = useRef<VideoPlayer | null>(null);
if (playerRef.current === null) {
  playerRef.current = new VideoPlayer();
}
```

> **Deep Dive:**
> 
> **Avoiding null checks when initializing refs**
> 
> If you use TypeScript and want to avoid checking for `null` every time you use the ref, you can use a getter function pattern:
> 
> ```ts
> function Video() {
>   const playerRef = useRef<VideoPlayer | null>(null);
> 
>   function getPlayer(): VideoPlayer {
>     if (playerRef.current !== null) {
>       return playerRef.current;
>     }
>     const player = new VideoPlayer();
>     playerRef.current = player;
>     return player;
>   }
>   // ...
> }
> ```
> 
> The ref itself can start as `null`, but your helper function guarantees it returns a valid `VideoPlayer` instance.

---

## Troubleshooting

### I cannot get a ref to a custom component

If you pass a `ref` to a custom component like `<MyInput ref={inputRef} />`, you might see an error in your console:

```text
TypeError: Cannot read properties of null
```

By default, React components do not automatically expose refs to internal DOM nodes. To fix this, update your child component to accept `ref` as a prop and pass it down to the built-in element inside:

```tsx
type MyInputProps = {
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  ref: React.RefObject<HTMLInputElement | null>;
};

export default function MyInput({ value, onChange, ref }: MyInputProps) {
  return (
    <input
      value={value}
      onChange={onChange}
      ref={ref}
    />
  );
}
```

Now the parent component can successfully get a reference to the child's underlying input element.

---

## Key Takeaways

- `useRef` lets you store values that persist across renders without triggering a re-render.
- Refs are commonly used to access and manipulate DOM elements directly.
- Never read or write `ref.current` during rendering; do it in event handlers or effects instead.
- In TypeScript, specify the correct type parameter for `useRef` (e.g., `useRef<number>(0)` or `useRef<HTMLInputElement>(null)`).
