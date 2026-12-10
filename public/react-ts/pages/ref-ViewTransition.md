# <ViewTransition>

> **In this page:**
> - Learn how to animate component mounts, unmounts, updates, and shared element transitions using `<ViewTransition>`.
> - Discover how to customize transition styles using CSS classes and JavaScript animations.
> - Understand accessibility best practices like respecting `prefers-reduced-motion`.

`<ViewTransition>` lets you animate a component tree smoothly with Transitions and Suspense.

```tsx
import { ViewTransition } from 'react';

<ViewTransition>
  <div>...</div>
</ViewTransition>
```

---

## Reference

### `<ViewTransition>`

Wrap a component tree in `<ViewTransition>` to animate it:

```tsx
<ViewTransition>
  <Page />
</ViewTransition>
```

> **Deep Dive:**
> 
> #### How does `<ViewTransition>` work?
> 
> Under the hood, React applies `view-transition-name` to inline styles of the nearest DOM node nested inside the `<ViewTransition>` component. If there are multiple sibling DOM nodes, React adds a unique suffix to each. React only applies these names when the boundary participates in an active animation.
> 
> React automatically calls `startViewTransition` behind the scenes, so you should never call it manually. If other View Transitions are already running, React waits for them to finish before starting the next one. Standard state updates do not trigger animations by default; you must wrap them in a Transition (`useTransition`), a `<Suspense>` boundary, or `useDeferredValue`.

#### Props

- **optional** `name`: A string or object. The name of the View Transition used for shared element transitions. If not provided, React uses a unique name automatically.
- [View Transition Class](#view-transition-class) props.
- [View Transition Event](#view-transition-event) props.

#### Caveats

- Only use `name` for [shared element transitions](#animating-a-shared-element). For other animations, let React generate unique names automatically.
- State updates (`setState`) update immediately without animations unless wrapped in a [Transition](/reference/react/useTransition), [`<Suspense>`](/reference/react/Suspense), or `useDeferredValue`.
- `<ViewTransition>` creates an image snapshot that moves, scales, and cross-fades. This improves performance compared to animating every inner DOM element individually.
- Currently, `<ViewTransition>` only works in the DOM.

#### Animation triggers

React automatically decides the type of animation based on how the component changes:

- `enter`: Activated when a `<ViewTransition>` component is first inserted.
- `exit`: Activated when a `<ViewTransition>` component is deleted.
- `update`: Activated when DOM mutations occur inside the `<ViewTransition>` or its boundary changes size.
- `share`: Activated when two named `<ViewTransition>` components (one unmounting, one mounting) share the same name.

> **Note:**
> 
> #### Always check `prefers-reduced-motion`
> 
> Many users prefer reduced motion for accessibility. React does not disable animations automatically. Always use the CSS `@media (prefers-reduced-motion)` query to disable or tone down animations based on user preferences.

---

### View Transition Class

You can pass CSS class names to configure animations for different triggers:

```tsx
<ViewTransition
  default="none"
  enter="slide-up"
  exit="slide-down"
/>
```

#### Props

- **optional** `enter`: `"auto"`, `"none"`, a string, or an object.
- **optional** `exit`: `"auto"`, `"none"`, a string, or an object.
- **optional** `update`: `"auto"`, `"none"`, a string, or an object.
- **optional** `share`: `"auto"`, `"none"`, a string, or an object.
- **optional** `default`: `"auto"`, `"none"`, a string, or an object.

#### Caveats

- If `default` is `"none"`, all other animation triggers are turned off unless explicitly specified.

---

### View Transition Event

View Transition Events let you control animations with JavaScript using the Web Animations API:

```tsx
<ViewTransition
  onEnter={(instance, types) => {
    const anim = instance.new.animate([{opacity: 0}, {opacity: 1}], {duration: 500});
    return () => anim.cancel();
  }}
>
  <div>...</div>
</ViewTransition>
```

#### Props

- **optional** `onEnter`: Called when an "enter" animation triggers.
- **optional** `onExit`: Called when an "exit" animation triggers.
- **optional** `onShare`: Called when a "share" animation triggers.
- **optional** `onUpdate`: Called when an "update" animation triggers.

> **Note:**
> Each event handler **must return a cleanup function** (such as `() => anim.cancel()`) so the browser can clean up or cancel animations when interrupted.

---

## Styling View Transitions

To customize an animation, pass a CSS class name (View Transition Class) to an activation prop:

```tsx
<ViewTransition enter="slide-in">
  <div>Content</div>
</ViewTransition>
```

Then style the transition pseudo-elements in your CSS:

```css
::view-transition-group(.slide-in) {}
::view-transition-old(.slide-in) {}
::view-transition-new(.slide-in) {}
```

---

## Usage

### Animating an element on enter/exit

Enter and exit animations trigger when a `<ViewTransition>` component is added or removed inside a Transition:

```tsx
function Child() {
  return (
    <ViewTransition enter="auto" exit="auto" default="none">
      <div>Hi</div>
    </ViewTransition>
  );
}
```

```tsx
import {ViewTransition, useState, startTransition} from 'react';
import {Video} from './Video';
import videos from './data';

function Item() {
  return (
    <ViewTransition enter="auto" exit="auto" default="none">
      <Video video={videos[0]} />
    </ViewTransition>
  );
}

export default function Component() {
  const [showItem, setShowItem] = useState(false);
  return (
    <>
      <button
        onClick={() => {
          startTransition(() => {
            setShowItem((prev) => !prev);
          });
        }}>
        {showItem ? '➖' : '➕'}
      </button>

      {showItem ? <Item /> : null}
    </>
  );
}
```

> **Common Pitfall:**
> 
> `<ViewTransition>` only activates enter/exit animations if it is placed directly as the first child, *before* any DOM nodes. Placing a `<div>` above `<ViewTransition>` will prevent exit and enter animations from working.

---

### Animating enter/exit with Activity

To animate components in and out while preserving their internal state, use `<Activity>`:

```tsx
import { Activity, ViewTransition, useState, startTransition } from 'react';

export default function App() {
  const [show, setShow] = useState(true);
  return (
    <div className="layout">
      <button
        onClick={() => {
          startTransition(() => {
            setShow(s => !s);
          });
        }}>
        {show ? 'Hide' : 'Show'}
      </button>
      <Activity mode={show ? 'visible' : 'hidden'}>
        <ViewTransition enter="auto" exit="auto" default="none">
          <div className="counter">Counter Content</div>
        </ViewTransition>
      </Activity>
    </div>
  );
}
```

---

### Animating a shared element

To animate between two completely different components when one unmounts and another mounts, assign a matching `name` prop to both `<ViewTransition>` components:

```tsx
<ViewTransition name="my-shared-element">
  <Child />
</ViewTransition>
```

This creates a smooth shared element transition between the unmounting and mounting trees.

> **Common Pitfall:**
> Ensure that each shared element `name` is globally unique across your application to prevent conflicts.

---

### Animating reorder of items in a list

When reordering list items wrapped in individual `<ViewTransition>` components inside a Transition, React automatically animates their position updates:

```tsx
{orderedVideos.map((video) => (
  <ViewTransition key={video.title}>
    <Video video={video} />
  </ViewTransition>
))}
```

---

### Animating from Suspense content

When content loads inside a Suspense boundary, React can animate the reveal using `<ViewTransition>`:

```tsx
<ViewTransition>
  <Suspense fallback={<VideoPlaceholder />}>
    <LazyVideo />
  </Suspense>
</ViewTransition>
```

---

### Customizing animations

You can customize speeds or animations using CSS pseudo-elements:

```tsx
<ViewTransition default="slow-fade">
  <Video />
</ViewTransition>
```

```css
::view-transition-old(.slow-fade) {
  animation-duration: 500ms;
}

::view-transition-new(.slow-fade) {
  animation-duration: 500ms;
}
```

---

## Troubleshooting

### My `<ViewTransition>` is not activating

Ensure that your `<ViewTransition>` is placed directly as the parent wrapper without any DOM nodes above it:

```tsx
// ✅ Correct
<ViewTransition>
  <div>Hi</div>
</ViewTransition>
```

### Two `<ViewTransition>` components have the same name

Ensure every shared element has a unique name (for example, combining a prefix with an item ID):

```tsx
<ViewTransition name={`item-${id}`}>
  <div>...</div>
</ViewTransition>
```
