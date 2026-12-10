# Choosing the State Structure

> **In this page:**
> * When to use a single vs multiple state variables
> * What to avoid when organizing state
> * How to fix common issues with the state structure

Structuring state well makes the difference between a component that is easy to modify and debug, and one that is a constant source of bugs. Here are the core principles you should consider when organizing your state.

---

## Principles for Structuring State

When you write a component that holds state, you must choose how many state variables to use and what their data shape should be. While you can write working programs with a suboptimal structure, these five principles guide you to make better choices:

1. **Group related state.** If you always update two or more state variables at the same time, merge them into a single state variable.
2. **Avoid contradictions in state.** When state is structured so that multiple pieces can contradict or "disagree" with each other, you invite bugs.
3. **Avoid redundant state.** If you can calculate information from props or existing state during rendering, do not put that information into state.
4. **Avoid duplication in state.** When identical data is duplicated across multiple state variables or nested objects, keeping them in sync becomes difficult.
5. **Avoid deeply nested state.** Deeply nested hierarchical state is hard to update. Prefer a flat structure whenever possible.

The goal behind these principles is to **make state easy to update without introducing mistakes**. Removing redundant and duplicate data helps ensure your pieces stay in sync. 

To paraphrase Albert Einstein: **"Make your state as simple as it can be—but no simpler."**

---

## Group Related State

You might sometimes wonder whether to use a single state variable or multiple variables. 

Should you write this?
```ts
const [x, setX] = useState<number>(0);
const [y, setY] = useState<number>(0);
```

Or this?
```ts
type Position = { x: number; y: number };
const [position, setPosition] = useState<Position>({ x: 0, y: 0 });
```

Technically, both approaches work. However, **if two state variables always change together, you should unify them into a single state variable.** This prevents you from forgetting to keep them in sync, as shown in this example where moving the pointer updates both coordinates of the red dot:

```tsx
import { useState } from 'react';

type Position = {
  x: number;
  y: number;
};

export default function MovingDot() {
  const [position, setPosition] = useState<Position>({
    x: 0,
    y: 0
  });

  return (
    <div
      onPointerMove={(e: React.PointerEvent<HTMLDivElement>) => {
        setPosition({
          x: e.clientX,
          y: e.clientY
        });
      }}
      style={{
        position: 'relative',
        width: '100vw',
        height: '100vh',
      }}>
      <div style={{
        position: 'absolute',
        backgroundColor: 'red',
        borderRadius: '50%',
        transform: `translate(${position.x}px, ${position.y}px)`,
        left: -10,
        top: -10,
        width: 20,
        height: 20,
      }} />
    </div>
  );
}
```

Another great reason to group data into an object or array is when you don't know how many pieces of state you need in advance (for example, a form where users can add custom fields dynamically).

> **Common Pitfall:**
> If your state variable is an object, remember that you cannot update only one field without explicitly copying the other fields. For example, `setPosition({ x: 100 })` would erase the `y` property! Instead, copy existing properties using spread syntax: `setPosition({ ...position, x: 100 })`.

---

## Avoid Contradictions in State

Consider a hotel feedback form with separate `isSending` and `isSent` state variables:

```tsx
import { useState } from 'react';

export default function FeedbackForm() {
  const [text, setText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [isSent, setIsSent] = useState<boolean>(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSending(true);
    await sendMessage(text);
    setIsSending(false);
    setIsSent(true);
  }

  if (isSent) {
    return <h1>Thanks for feedback!</h1>;
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>How was your stay at The Prancing Pony?</p>
      <textarea
        disabled={isSending}
        value={text}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)}
      />
      <br />
      <button disabled={isSending} type="submit">
        Send
      </button>
      {isSending && <p>Sending...</p>}
    </form>
  );
}

function sendMessage(text: string): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, 2000);
  });
}
```

While this code works, it allows for "impossible" states. If someone forgets to update `isSending` and `isSent` correctly, both could become `true` at the same time.

**Since `isSending` and `isSent` should never be `true` at the same time, replace them with a single `status` state variable that takes one of three valid values:** `'typing'`, `'sending'`, or `'sent'`:

```tsx
import { useState } from 'react';

type FormStatus = 'typing' | 'sending' | 'sent';

export default function FeedbackForm() {
  const [text, setText] = useState<string>('');
  const [status, setStatus] = useState<FormStatus>('typing');

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus('sending');
    await sendMessage(text);
    setStatus('sent');
  }

  const isSending = status === 'sending';
  const isSent = status === 'sent';

  if (isSent) {
    return <h1>Thanks for feedback!</h1>;
  }

  return (
    <form onSubmit={handleSubmit}>
      <p>How was your stay at The Prancing Pony?</p>
      <textarea
        disabled={isSending}
        value={text}
        onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setText(e.target.value)}
      />
      <br />
      <button disabled={isSending} type="submit">
        Send
      </button>
      {isSending && <p>Sending...</p>}
    </form>
  );
}

function sendMessage(text: string): Promise<void> {
  return new Promise(resolve => {
    setTimeout(resolve, 2000);
  });
}
```

You can still use helper constants like `const isSending = status === 'sending';` for clean markup readability, but because they are derived rather than stored in state, they can never get out of sync.

---

## Avoid Redundant State

If you can calculate information from props or existing state during rendering, **do not** store that information in state.

For example, look at this form:

```tsx
import { useState } from 'react';

export default function Form() {
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [fullName, setFullName] = useState<string>('');

  function handleFirstNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFirstName(e.target.value);
    setFullName(e.target.value + ' ' + lastName);
  }

  function handleLastNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    setLastName(e.target.value);
    setFullName(firstName + ' ' + e.target.value);
  }

  return (
    <>
      <h2>Let’s check you in</h2>
      <label>
        First name: <input value={firstName} onChange={handleFirstNameChange} />
      </label>
      <label>
        Last name: <input value={lastName} onChange={handleLastNameChange} />
      </label>
      <p>
        Your ticket will be issued to: <b>{fullName}</b>
      </p>
    </>
  );
}
```

This form stores three pieces of state: `firstName`, `lastName`, and `fullName`. However, `fullName` is completely redundant. **You can calculate `fullName` directly from `firstName` and `lastName` during rendering.**

Here is the clean, non-redundant version:

```tsx
import { useState } from 'react';

export default function Form() {
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');

  const fullName = `${firstName} ${lastName}`;

  function handleFirstNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFirstName(e.target.value);
  }

  function handleLastNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    setLastName(e.target.value);
  }

  return (
    <>
      <h2>Let’s check you in</h2>
      <label>
        First name: <input value={firstName} onChange={handleFirstNameChange} />
      </label>
      <label>
        Last name: <input value={lastName} onChange={handleLastNameChange} />
      </label>
      <p>
        Your ticket will be issued to: <b>{fullName}</b>
      </p>
    </>
  );
}
```

> **Deep Dive:**
> **Don't mirror props in state.** 
> Initializing a state variable with a prop value (e.g., `const [color, setColor] = useState(messageColor);`) is risky because if the parent component changes `messageColor` later, your state variable will not update. Instead, use the prop directly or create a local constant (`const color = messageColor;`). Only mirror props if you explicitly want to ignore subsequent prop updates (by convention, name such props `initialColor` or `defaultColor`).

---

## Avoid Duplication in State

When the same data is duplicated across multiple state variables, keeping them updated together becomes error-prone. 

Consider a snack selection menu:

```tsx
import { useState } from 'react';

type Item = {
  title: string;
  id: number;
};

const initialItems: Item[] = [
  { title: 'pretzels', id: 0 },
  { title: 'crispy seaweed', id: 1 },
  { title: 'granola bar', id: 2 },
];

export default function Menu() {
  const [items, setItems] = useState<Item[]>(initialItems);
  const [selectedItem, setSelectedItem] = useState<Item>(items[0]);

  return (
    <>
      <h2>What's your travel snack?</h2>
      <ul>
        {items.map(item => (
          <li key={item.id}>
            {item.title}
            <button onClick={() => setSelectedItem(item)}>
              {selectedItem.id === item.id ? 'Chosen' : 'Choose'}
            </button>
          </li>
        ))}
      </ul>
      <p>You picked {selectedItem.title}.</p>
    </>
  );
}
```

In this component, `selectedItem` holds an entire object that is *also* present inside the `items` array. If you update an item's title in `items`, `selectedItem` will still point to the old object in memory!

**Instead of duplicating the item object in state, store just the `selectedId`:**

```tsx
import { useState } from 'react';

type Item = {
  title: string;
  id: number;
};

const initialItems: Item[] = [
  { title: 'pretzels', id: 0 },
  { title: 'crispy seaweed', id: 1 },
  { title: 'granola bar', id: 2 },
];

export default function Menu() {
  const [items, setItems] = useState<Item[]>(initialItems);
  const [selectedId, setSelectedId] = useState<number>(0);

  const selectedItem = items.find(item => item.id === selectedId) ?? items[0];

  return (
    <>
      <h2>What's your travel snack?</h2>
      <ul>
        {items.map(item => (
          <li key={item.id}>
            {item.title}
            <button onClick={() => setSelectedId(item.id)}>
              {selectedId === item.id ? 'Chosen' : 'Choose'}
            </button>
          </li>
        ))}
      </ul>
      <p>You picked {selectedItem.title}.</p>
    </>
  );
}
```

Now, even if items are edited or reordered, `selectedId` remains reliable and looks up the current item on every render.

---

## Avoid Deeply Nested State

Deeply hierarchical state is cumbersome to update because you must copy every level of nesting. 

If your state structure becomes too nested and flat data is easier to manage, consider normalizing your state (storing items in a map or array of IDs with flat records).

---

## Key Takeaways

* **Group related state** that always changes together into a single object or array.
* **Avoid contradictions** by using mutually exclusive states (like a `status` string) instead of multiple boolean flags that can conflict.
* **Avoid redundant state** by calculating values during rendering instead of storing them in state.
* **Avoid duplication** by storing IDs rather than duplicating objects across different state variables.
* **Keep your state as simple as possible**—but no simpler.
