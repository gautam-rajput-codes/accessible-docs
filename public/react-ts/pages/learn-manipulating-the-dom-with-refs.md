# Manipulating the DOM with Refs

> **In this page:**
> - How to access DOM nodes managed by React using the `ref` attribute and TypeScript.
> - How to scroll elements, focus inputs, and manage lists of refs safely.
> - Important rules to avoid breaking React's own DOM updates.

React automatically updates the DOM to match your render output. Most of the time, your components do not need to touch the DOM directly. 

However, you sometimes need access to DOM nodes managed by React. For example, you might want to:
- Focus a text input.
- Scroll to a specific element.
- Measure the size and position of an element.

React does not have built-in functions for these tasks. You need a **ref** to get a handle on the DOM node.

---

## Getting a Ref to a Node

To access a DOM node in TypeScript and React, follow these steps:

1. Import the `useRef` Hook from `'react'`.
2. Declare a ref inside your component with the correct element type (for example, `HTMLInputElement`).
3. Pass your ref to the JSX tag using the `ref` attribute.

Here is how you declare a ref in TypeScript:

```tsx
import { useRef } from 'react';

const myRef = useRef<HTMLInputElement>(null);
```

When React creates the DOM node, it puts a reference to that node into `myRef.current`. Initially, `myRef.current` is `null`. 

You can then access this DOM node inside your event handlers and call browser APIs on it:

```tsx
myRef.current?.focus();
```

---

### Example: Focusing an Input

When a user clicks the button, the input field gets focused automatically:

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

#### How it works:
1. `inputRef` is declared using `useRef<HTMLInputElement>(null)`.
2. Passing `ref={inputRef}` tells React to store the `<input>` DOM node inside `inputRef.current`.
3. The `handleClick` function reads `inputRef.current` and calls `.focus()` on it.

> **Note:** While DOM manipulation is the most common use case, `useRef` can also store other non-render values (like timer IDs). Refs work like state variables, but updating them does not trigger a re-render.

---

### Example: Scrolling to an Element

You can use multiple refs in a single component. For example, here is a simple image carousel where clicking a button scrolls the matching image into view:

```tsx
import { useRef } from 'react';

export default function CatFriends() {
  const firstCatRef = useRef<HTMLImageElement>(null);
  const secondCatRef = useRef<HTMLImageElement>(null);
  const thirdCatRef = useRef<HTMLImageElement>(null);

  function handleScrollToFirstCat() {
    firstCatRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center'
    });
  }

  function handleScrollToSecondCat() {
    secondCatRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center'
    });
  }

  function handleScrollToThirdCat() {
    thirdCatRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center'
    });
  }

  return (
    <>
      <nav>
        <button onClick={handleScrollToFirstCat}>Neo</button>
        <button onClick={handleScrollToSecondCat}>Millie</button>
        <button onClick={handleScrollToThirdCat}>Bella</button>
      </nav>
      <div>
        <ul>
          <li>
            <img
              src="https://placecats.com/neo/300/200"
              alt="Neo"
              ref={firstCatRef}
            />
          </li>
          <li>
            <img
              src="https://placecats.com/millie/200/200"
              alt="Millie"
              ref={secondCatRef}
            />
          </li>
          <li>
            <img
              src="https://placecats.com/bella/199/200"
              alt="Bella"
              ref={thirdCatRef}
            />
          </li>
        </ul>
      </div>
    </>
  );
}
```

```css
div {
  width: 100%;
  overflow: hidden;
}

nav {
  text-align: center;
}

button {
  margin: .25rem;
}

ul,
li {
  list-style: none;
  white-space: nowrap;
}

li {
  display: inline;
  padding: 0.5rem;
}
```

---

> **Deep Dive: Managing a list of refs with a ref callback**
> 
> Sometimes you have a list of items where you do not know the exact number of elements in advance. 
> 
> You **cannot** call `useRef` inside a loop, condition, or `map()` call because React requires Hooks to be called only at the top level of your component.
> 
> Instead, you can pass a function to the `ref` attribute. This is called a **ref callback**. React calls this function with the DOM node when it attaches the ref, and with `null` when it cleans up.
> 
> Here is how you can use a JavaScript `Map` inside a ref callback to manage a dynamic list of nodes:
> 
> ```tsx
> import { useRef, useState } from "react";
> 
> export default function CatFriends() {
>   const itemsRef = useRef<Map<number, HTMLLIElement> | null>(null);
>   const [catList] = useState(setupCatList);
> 
>   function scrollToCat(catId: number) {
>     const map = getMap();
>     const node = map.get(catId);
>     node?.scrollIntoView({
>       behavior: "smooth",
>       block: "nearest",
>       inline: "center",
>     });
>   }
> 
>   function getMap() {
>     if (!itemsRef.current) {
>       itemsRef.current = new Map();
>     }
>     return itemsRef.current;
>   }
> 
>   return (
>     <>
>       <nav>
>         <button onClick={() => scrollToCat(catList[0].id)}>Neo</button>
>         <button onClick={() => scrollToCat(catList[5].id)}>Millie</button>
>         <button onClick={() => scrollToCat(catList[8].id)}>Bella</button>
>       </nav>
>       <div>
>         <ul>
>           {catList.map((cat) => (
>             <li
>               key={cat.id}
>               ref={(node) => {
>                 const map = getMap();
>                 if (node) {
>                   map.set(cat.id, node);
>                 } else {
>                   map.delete(cat.id);
>                 }
>               }}
>             >
>               <img src={cat.imageUrl} alt={`Cat ${cat.id}`} />
>             </li>
>           ))}
>         </ul>
>       </div>
>     </>
>   );
> }
> 
> function setupCatList() {
>   const catCount = 10;
>   const list = [];
>   for (let i = 0; i < catCount; i++) {
>     let imageUrl = '';
>     if (i < 5) {
>       imageUrl = "https://placecats.com/neo/320/240";
>     } else if (i < 8) {
>       imageUrl = "https://placecats.com/millie/320/240";
>     } else {
>       imageUrl = "https://placecats.com/bella/320/240";
>     }
>     list.push({ id: i, imageUrl });
>   }
>   return list;
}
> ```
> 
> > **Note:** In development with Strict Mode enabled, ref callbacks run twice to help detect bugs.

---

## Accessing Another Component's DOM Nodes

> **Common Pitfall:** Refs are an escape hatch. Manually manipulating another component's DOM nodes makes your code fragile.

By default, components do not expose their internal DOM nodes. If you try to pass a `ref` to a custom component, React will warn you. 

To allow a child component to expose its DOM node, you must accept the `ref` prop and forward it to an internal HTML element:

```tsx
import { useRef } from 'react';

type MyInputProps = {
  ref: React.RefObject<HTMLInputElement | null>;
};

function MyInput({ ref }: MyInputProps) {
  return <input ref={ref} />;
}

export default function MyForm() {
  const inputRef = useRef<HTMLInputElement>(null);
  return <MyInput ref={inputRef} />;
}
```

---

> **Deep Dive: Exposing a subset of the API with `useImperativeHandle`**
> 
> Forwarding a ref gives the parent full access to the underlying DOM node (e.g., changing its styles or attributes). 
> 
> If you want to restrict what the parent can do, you can use `useImperativeHandle` to expose only specific functions (like `focus`):
> 
> ```tsx
> import { useRef, useImperativeHandle } from "react";
> 
> type MyInputProps = {
>   ref: React.RefObject<{ focus: () => void } | null>;
> };
> 
> function MyInput({ ref }: MyInputProps) {
>   const realInputRef = useRef<HTMLInputElement>(null);
>   
>   useImperativeHandle(ref, () => ({
>     focus() {
>       realInputRef.current?.focus();
>     },
>   }));
> 
>   return <input ref={realInputRef} />;
> };
> 
> export default function Form() {
>   const inputRef = useRef<{ focus: () => void }>(null);
> 
>   return (
>     <>
>       <MyInput ref={inputRef} />
>       <button onClick={() => inputRef.current?.focus()}>Focus</button>
>     </>
>   );
> }
> ```

---

## When React Attaches Refs

React updates your screen in two phases:
1. **Render phase:** React calls your components to calculate what the UI should look like.
2. **Commit phase:** React applies changes to the actual DOM.

During rendering, DOM nodes do not exist yet, so `ref.current` is `null`. React sets `ref.current` during the commit phase right after updating the DOM.

> **Tip:** Always access refs inside **event handlers** or Effects, never directly during rendering.

---

### Flushing State Updates Synchronously with `flushSync`

State updates in React are normally queued and batched. If you update state and immediately try to read the updated DOM via a ref, the DOM might not have updated yet.

You can force React to update the DOM synchronously by wrapping your state updates in `flushSync`:

```tsx
import { useState, useRef } from 'react';
import { flushSync } from 'react-dom';

export default function TodoList() {
  const listRef = useRef<HTMLUListElement>(null);
  const [text, setText] = useState('');
  const [todos, setTodos] = useState<{ id: number; text: string }[]>([]);

  function handleAdd() {
    const newTodo = { id: Date.now(), text };
    flushSync(() => {
      setText('');
      setTodos([...todos, newTodo]);
    });
    listRef.current?.lastElementChild?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });
  }

  return (
    <>
      <button onClick={handleAdd}>Add Todo</button>
      <input value={text} onChange={e => setText(e.target.value)} />
      <ul ref={listRef}>
        {todos.map(todo => (
          <li key={todo.id}>{todo.text}</li>
        ))}
      </ul>
    </>
  );
}
```

---

## Best Practices for DOM Manipulation

1. **Use refs as an escape hatch:** Only use them for actions React doesn't handle natively, like focusing, scrolling, or calling media APIs.
2. **Do not mutate React-managed DOM nodes:** If you manually remove or alter DOM nodes that React manages (e.g. using `element.remove()`), React will crash when it tries to update them.
3. **Safe manual changes:** You can safely modify parts of the DOM that React has no reason to touch (for example, an empty `<div>` container).

---

## Key Takeaways

- Refs hold references to DOM nodes or other non-render values.
- Pass a ref via the `ref` attribute (e.g., `<div ref={myRef}>`) to let React populate `myRef.current`.
- Use refs for non-destructive actions like focusing, scrolling, or measuring elements.
- Custom components do not expose their DOM nodes by default; use `ref props` to opt in.
- Avoid modifying or removing DOM nodes that React is actively managing.

---

## Practice

### Play and Pause a Video
Add a ref to the `<video>` element below and make the button play and pause the video:

```tsx
import { useState, useRef } from 'react';

export default function VideoPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  function handleClick() {
    const nextIsPlaying = !isPlaying;
    setIsPlaying(nextIsPlaying);

    if (nextIsPlaying) {
      videoRef.current?.play();
    } else {
      videoRef.current?.pause();
    }
  }

  return (
    <>
      <button onClick={handleClick}>
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <video
        width="250"
        ref={videoRef}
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

### Focus the Search Field
Update the component below so clicking the "Search" button focuses the input field:

```tsx
import { useRef } from 'react';

export default function Page() {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <nav>
        <button onClick={() => inputRef.current?.focus()}>
          Search
        </button>
      </nav>
      <input
        ref={inputRef}
        placeholder="Looking for something?"
      />
    </>
  );
}
```
