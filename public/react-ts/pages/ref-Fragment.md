# <Fragment> (<>...</>)

> **In this page:**
> - Group multiple elements together without adding extra HTML wrapper nodes.
> - Pass `key` or `ref` attributes using explicit `<Fragment>` syntax.
> - Use `FragmentInstance` methods to manage events, focus, scrolling, and observers across child nodes.

`<Fragment>`, often written with the shorthand syntax `<>...</>`, lets you group a list of children without adding extra nodes to the DOM.

You can also pass a `ref` to a Fragment, allowing you to interact with the underlying DOM nodes without adding wrapper elements.

```tsx
<>
  <OneChild />
  <AnotherChild />
</>
```

---

## Reference

### `<Fragment>`

Wrap elements in `<Fragment>` to group them together when you need a single root element. Grouping elements in a Fragment has no effect on the resulting HTML structure; it is identical to having the elements ungrouped. The empty JSX tag `<></>` is shorthand for `<Fragment></Fragment>`.

#### Props

- **optional** `key`: Fragments declared with explicit `<Fragment>` syntax can accept keys when rendering lists.
- **optional** `ref`: A ref object (from `useRef`) or a ref callback function. React provides a `FragmentInstance` as the ref value to interact with the DOM nodes wrapped by the Fragment.

> **Common Pitfall:**
> - To pass a `key` or `ref` to a Fragment, you must import `Fragment` from `'react'` and use `<Fragment key={yourKey}>` or `<Fragment ref={yourRef}>`. The shorthand `<></>` syntax does not accept `key` or `ref`.
> - React does not reset component state when transitioning between `<><Child /></>`, `[<Child />]`, or `<Child />` at a single nesting level.

---

### `FragmentInstance`

When you pass a `ref` to a Fragment, React provides a `FragmentInstance` object. It gives you methods to interact with the first-level DOM children wrapped by the Fragment:

- `addEventListener` and `removeEventListener` manage event listeners across all first-level DOM children.
- `dispatchEvent` dispatches custom events on the Fragment.
- `focus`, `focusLast`, and `blur` manage keyboard focus depth-first across nested children.
- `observeUsing` and `unobserveUsing` attach and detach `IntersectionObserver` or `ResizeObserver` instances.
- `getClientRects` returns the bounding rectangles of all first-level DOM children.
- `getRootNode` returns the root node of the Fragment's parent.
- `compareDocumentPosition` compares the Fragment's position with another node.
- `scrollIntoView` scrolls the Fragment's children into view.

---

#### `addEventListener(type, listener, options?)`

Adds an event listener to all first-level DOM children of the Fragment.

```tsx
fragmentRef.current.addEventListener('click', handleClick);
```

##### Parameters

- `type`: A string representing the event type (e.g., `'click'`, `'focus'`).
- `listener`: The event handler function.
- **optional** `options`: Options object or boolean matching the DOM `addEventListener` API.

##### Returns

`undefined` (does not return a value).

---

#### `removeEventListener(type, listener, options?)`

Removes an event listener from all first-level DOM children of the Fragment.

```tsx
fragmentRef.current.removeEventListener('click', handleClick);
```

##### Parameters

- `type`: The event type string.
- `listener`: The event handler function to remove.
- **optional** `options`: Options object or boolean matching the DOM `removeEventListener` API.

##### Returns

`undefined`.

---

#### `dispatchEvent(event)`

Dispatches an event on the Fragment. Triggered event listeners run, and the event can bubble up to the Fragment's DOM parent.

```tsx
fragmentRef.current.dispatchEvent(new Event('custom', { bubbles: true }));
```

##### Parameters

- `event`: An `Event` object to dispatch. If `bubbles: true`, the event bubbles to the parent DOM node.

##### Returns

`true` if the event was not cancelled, or `false` if `preventDefault()` was called.

---

#### `focus(options?)`

Focuses the first focusable DOM node inside the Fragment. Unlike calling `element.focus()` on a single DOM element, this method searches all nested children depth-first to find a focusable element.

```tsx
fragmentRef.current.focus();
```

##### Parameters

- **optional** `options`: A `FocusOptions` object (e.g., `{ preventScroll: true }`).

##### Returns

`undefined`.

---

#### `focusLast(options?)`

Focuses the last focusable DOM node in the Fragment by searching nested children depth-first in reverse order.

```tsx
fragmentRef.current.focusLast();
```

##### Parameters

- **optional** `options`: A `FocusOptions` object.

##### Returns

`undefined`.

---

#### `blur()`

Removes focus from the active element if it is currently inside the Fragment.

```tsx
fragmentRef.current.blur();
```

##### Returns

`undefined`.

---

#### `observeUsing(observer)`

Starts observing all first-level DOM children of the Fragment using the given observer instance.

```tsx
const observer = new IntersectionObserver(callback, options);
fragmentRef.current.observeUsing(observer);
```

##### Parameters

- `observer`: An `IntersectionObserver` or `ResizeObserver` instance.

##### Returns

`undefined`.

---

#### `unobserveUsing(observer)`

Stops observing the Fragment's DOM children with the specified observer.

```tsx
fragmentRef.current.unobserveUsing(observer);
```

##### Parameters

- `observer`: The `IntersectionObserver` or `ResizeObserver` instance previously passed to `observeUsing`.

##### Returns

`undefined`.

---

#### `getClientRects()`

Returns an array of `DOMRect` objects representing the bounding rectangles of all first-level DOM children.

```tsx
const rects = fragmentRef.current.getClientRects();
```

##### Returns

An `Array<DOMRect>` containing the bounding rectangles.

---

#### `getRootNode(options?)`

Returns the root node containing the Fragment's parent DOM node.

```tsx
const root = fragmentRef.current.getRootNode();
```

##### Parameters

- **optional** `options`: An object with a `composed` boolean property.

##### Returns

A `Document`, `ShadowRoot`, or the `FragmentInstance` itself if there is no parent DOM node.

---

#### `compareDocumentPosition(otherNode)`

Compares the document position of the Fragment with another node, returning a bitmask.

```tsx
const position = fragmentRef.current.compareDocumentPosition(otherElement);
```

##### Parameters

- `otherNode`: The DOM node to compare against.

##### Returns

A bitmask of position flags.

---

#### `scrollIntoView(alignToTop?)`

Scrolls the Fragment's children into view.

```tsx
fragmentRef.current.scrollIntoView();
```

##### Parameters

- **optional** `alignToTop`: A boolean. If `true` (default), aligns the first child with the top of the scrollable area. If `false`, aligns the last child with the bottom.

##### Returns

`undefined`.

> **Note:**
> `scrollIntoView` does not accept an options object; passing one will throw an error. Use the `alignToTop` boolean parameter instead.

---

### `FragmentInstance` Caveats

- Methods like `addEventListener`, `observeUsing`, and `getClientRects` operate only on **first-level host (DOM) children** of the Fragment.
- `focus` and `focusLast` search all nested children depth-first for focusable elements.
- `observeUsing` does not work on text nodes.
- Event listeners added via `addEventListener` are paused on hidden `<Activity>` trees until they become visible.

---

## Usage

### Returning multiple elements

Use `Fragment` or `<>...</>` to group multiple elements together when a component needs to return a single root element:

```tsx
function Post() {
  return (
    <>
      <PostTitle />
      <PostBody />
    </>
  );
}
```

Example in action:

```tsx
export default function Blog() {
  return (
    <>
      <Post title="An update" body="It's been a while since I posted..." />
      <Post title="My new blog" body="I am starting a new blog!" />
    </>
  );
}

function Post({ title, body }) {
  return (
    <>
      <PostTitle title={title} />
      <PostBody body={body} />
    </>
  );
}

function PostTitle({ title }) {
  return <h1>{title}</h1>;
}

function PostBody({ body }) {
  return (
    <article>
      <p>{body}</p>
    </article>
  );
}
```

> **Deep Dive:**
> **How to write a Fragment without shorthand syntax?**
> You can import `Fragment` from `'react'`:
> ```tsx
> import { Fragment } from 'react';
> 
> function Post() {
>   return (
>     <Fragment>
>       <PostTitle />
>       <PostBody />
>     </Fragment>
>   );
> }
> ```
> Use explicit `<Fragment>` when you need to pass a `key` or `ref`.

---

### Assigning multiple elements to a variable

You can assign Fragment elements to variables, just like any other JSX element:

```tsx
function CloseDialog() {
  const buttons = (
    <>
      <OKButton />
      <CancelButton />
    </>
  );
  return (
    <AlertDialog buttons={buttons}>
      Are you sure you want to leave this page?
    </AlertDialog>
  );
}
```

---

### Grouping elements with text

You can combine text strings and components inside a Fragment without adding wrapper tags:

```tsx
function DateRangePicker({ start, end }) {
  return (
    <>
      From
      <DatePicker date={start} />
      to
      <DatePicker date={end} />
    </>
  );
}
```

---

### Rendering a list of Fragments

When rendering elements in a loop (`map`), you must provide a `key`. To pass a `key` to a Fragment, use the explicit `<Fragment>` syntax:

```tsx
import { Fragment } from 'react';

const posts = [
  { id: 1, title: 'An update', body: "It's been a while since I posted..." },
  { id: 2, title: 'My new blog', body: 'I am starting a new blog!' }
];

export default function Blog() {
  return posts.map(post =>
    <Fragment key={post.id}>
      <PostTitle title={post.title} />
      <PostBody body={post.body} />
    </Fragment>
  );
}

function PostTitle({ title }) {
  return <h1>{title}</h1>;
}

function PostBody({ body }) {
  return (
    <article>
      <p>{body}</p>
    </article>
  );
}
```

---

### Adding event listeners without a wrapper element

Fragment refs let you attach event listeners to a group of child elements without adding a DOM wrapper node:

```tsx
import { Fragment, useState, useRef, useEffect } from 'react';

function ClickableFragment({ children, onClick }) {
  const fragmentRef = useRef(null);
  useEffect(() => {
    const fragmentInstance = fragmentRef.current;
    if (fragmentInstance === null) {
      return;
    }
    fragmentInstance.addEventListener('click', onClick);
    return () => {
      fragmentInstance.removeEventListener('click', onClick);
    };
  }, [onClick]);

  return (
    <Fragment ref={fragmentRef}>
      {children}
    </Fragment>
  );
}

export default function App() {
  const [clicks, setClicks] = useState(0);

  return (
    <>
      <p>Total clicks: {clicks}</p>
      <ClickableFragment onClick={() => setClicks(c => c + 1)}>
        <button>Button A</button>
        <button>Button B</button>
        <button>Button C</button>
      </ClickableFragment>
    </>
  );
}
```

---

### Managing focus across a group of elements

You can use `focus`, `focusLast`, and `blur` on fragment refs to control keyboard focus across nested child elements:

```tsx
import { Fragment, useRef } from 'react';

function FormFields({ children }) {
  const fragmentRef = useRef(null);

  return (
    <>
      <div className="buttons">
        <button onClick={() => fragmentRef.current.focus()}>
          Focus first
        </button>
        <button onClick={() => fragmentRef.current.focusLast()}>
          Focus last
        </button>
        <button onClick={() => fragmentRef.current.blur()}>
          Blur
        </button>
      </div>
      <Fragment ref={fragmentRef}>
        {children}
      </Fragment>
    </>
  );
}

export default function App() {
  return (
    <FormFields>
      <fieldset>
        <legend>Shipping</legend>
        <label>
          Street: <input name="street" />
        </label>
        <label>
          City: <input name="city" />
        </label>
      </fieldset>
    </FormFields>
  );
}
```

---

### Scrolling a group of elements into view

Use `scrollIntoView` on a fragment ref to scroll grouped elements into view:

```tsx
import { Fragment, useRef } from 'react';

function ScrollableSection({ children }) {
  const fragmentRef = useRef(null);

  return (
    <>
      <div className="buttons">
        <button onClick={() => fragmentRef.current.scrollIntoView()}>
          Scroll to top
        </button>
        <button onClick={() => fragmentRef.current.scrollIntoView(false)}>
          Scroll to bottom
        </button>
      </div>
      <div className="container">
        <Fragment ref={fragmentRef}>
          {children}
        </Fragment>
      </div>
    </>
  );
}

const items = Array.from({ length: 25 }, (_, i) => `Item ${i + 1}`);

export default function App() {
  return (
    <ScrollableSection>
      <h3>Section Start</h3>
      {items.map((item) => (
        <p key={item}>{item}</p>
      ))}
      <h3>Section End</h3>
    </ScrollableSection>
  );
}
```

---

### Observing visibility without a wrapper element

Use `observeUsing` to attach an `IntersectionObserver` to all first-level DOM children of a Fragment:

```tsx
import {
  Fragment,
  useRef,
  useLayoutEffect,
  useState,
} from 'react';

function VisibleGroup({ onVisibilityChange, children }) {
  const fragmentRef = useRef(null);

  useLayoutEffect(() => {
    const visibleElements = new Set();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          visibleElements.add(e.target);
        } else {
          visibleElements.delete(e.target);
        }
      });
      onVisibilityChange(visibleElements.size > 0);
    });

    const fragmentInstance = fragmentRef.current;
    if (fragmentInstance) {
      fragmentInstance.observeUsing(observer);
      return () => {
        fragmentInstance.unobserveUsing(observer);
      };
    }
  }, [onVisibilityChange]);

  return (
    <Fragment ref={fragmentRef}>
      {children}
    </Fragment>
  );
}

export default function App() {
  const [isVisible, setIsVisible] = useState(true);

  return (
    <div className={isVisible ? 'page visible' : 'page'}>
      <div className="filler">Scroll down</div>
      <VisibleGroup onVisibilityChange={setIsVisible}>
        <div className="card">First section</div>
        <div className="card">Second section</div>
      </VisibleGroup>
      <div className="filler">Scroll up</div>
    </div>
  );
}
```

---

### Caching a global IntersectionObserver

You can share a single `IntersectionObserver` across multiple fragments by accessing the `reactFragments` property on target DOM nodes:

```tsx
import {
  Fragment,
  useRef,
  useLayoutEffect,
  useState,
  useCallback,
} from 'react';

const callbackMap = new WeakMap();
const observerCache = new Map();

function getSharedObserver(fragmentInstance, onIntersection, options) {
  const existing = callbackMap.get(fragmentInstance);
  callbackMap.set(
    fragmentInstance,
    existing ? [...existing, onIntersection] : [onIntersection]
  );

  const key = `${options?.rootMargin ?? '0px'}|${options?.threshold ?? 0}`;
  if (observerCache.has(key)) {
    return observerCache.get(key);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const fragmentInstances = entry.target.reactFragments;
      if (fragmentInstances) {
        for (const inst of fragmentInstances) {
          const callbacks = callbackMap.get(inst) || [];
          callbacks.forEach(cb => cb(entry));
        }
      }
    }
  }, options);

  observerCache.set(key, observer);
  return observer;
}

function ObservedGroup({ onIntersection, options, children }) {
  const fragmentRef = useRef(null);

  useLayoutEffect(() => {
    const fragmentInstance = fragmentRef.current;
    if (!fragmentInstance) return;

    const observer = getSharedObserver(fragmentInstance, onIntersection, options);
    fragmentInstance.observeUsing(observer);

    return () => {
      fragmentInstance.unobserveUsing(observer);
      callbackMap.delete(fragmentInstance);
    };
  }, [onIntersection, options]);

  return (
    <Fragment ref={fragmentRef}>
      {children}
    </Fragment>
  );
}

export default function App() {
  const [bgColor, setBgColor] = useState(null);

  const onGreen = useCallback((entry) => {
    if (entry.isIntersecting) setBgColor('#d4edda');
  }, []);

  const onBlue = useCallback((entry) => {
    if (entry.isIntersecting) setBgColor('#cce5ff');
  }, []);

  return (
    <div className="page" style={{ background: bgColor || 'white' }}>
      <div className="filler">Scroll down</div>
      <ObservedGroup onIntersection={onGreen}>
        <div className="card" style={{ borderLeft: '3px solid #28a745' }}>Green section</div>
      </ObservedGroup>
      <div className="filler" />
      <ObservedGroup onIntersection={onBlue}>
        <div className="card" style={{ borderLeft: '3px solid #007bff' }}>Blue section</div>
      </ObservedGroup>
      <div className="filler">Scroll up</div>
    </div>
  );
}
```
