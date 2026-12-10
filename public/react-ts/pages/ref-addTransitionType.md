# addTransitionType

> **In this page:**
> - Learn how `addTransitionType` specifies the cause of a state transition.
> - Discover how to use transition types to customize animations.
> - See examples using browser view transitions, classes, and events.

`addTransitionType` lets you specify the cause of a transition.

```js
startTransition(() => {
  addTransitionType('my-transition-type');
  setState(newState);
});
```

---

## Reference

### `addTransitionType`

#### Parameters

- `type`: The type of transition to add. This can be any string.

#### Returns

`addTransitionType` does not return anything.

#### Caveats

- If you combine multiple transitions, all transition types are collected. You can also add more than one type to a single transition.
- Transition types are reset after each commit. This means a `<Suspense>` fallback will associate the types after a `startTransition`, but revealing the content does not.

---

## Usage

### Adding the cause of a transition

Call `addTransitionType` inside `startTransition` to indicate what caused a transition:

```tsx
import { startTransition, addTransitionType } from 'react';

function Submit({ action }) {
  function handleClick() {
    startTransition(() => {
      addTransitionType('submit-click');
      action();
    });
  }

  return <button onClick={handleClick}>Click me</button>;
}
```

When you call `addTransitionType` inside `startTransition`, React records `submit-click` as a cause for the transition.

Currently, you can use transition types to customize different animations based on what caused the transition. There are three ways to use them:

- [Customize animations using browser view transition types](#customize-animations-using-browser-view-transition-types)
- [Customize animations using View Transition Class](#customize-animations-using-view-transition-class)
- [Customize animations using ViewTransition events](#customize-animations-using-viewtransition-events)

In the future, React plans to support more use cases for transition causes.

---

### Customize animations using browser view transition types

When a [`ViewTransition`](/reference/react/ViewTransition) activates from a transition, React adds all transition types as browser view transition types to the element.

This lets you customize different animations using CSS:

```tsx
function Component() {
  return (
    <ViewTransition>
      <div>Hello</div>
    </ViewTransition>
  );
}

startTransition(() => {
  addTransitionType('my-transition-type');
  setShow(true);
});
```

```css
:root:active-view-transition-type(my-transition-type) {
  &::view-transition-...(...) {
    ...
  }
}
```

---

### Customize animations using View Transition Class

You can customize animations for an activated `ViewTransition` based on its type by passing an object to the View Transition Class:

```tsx
function Component() {
  return (
    <ViewTransition enter={{
      'my-transition-type': 'my-transition-class',
    }}>
      <div>Hello</div>
    </ViewTransition>
  );
}

startTransition(() => {
  addTransitionType('my-transition-type');
  setState(newState);
});
```

If multiple types match, React joins them together. If no types match, the special `"default"` entry is used. If any type has the value `"none"`, that wins and the ViewTransition is disabled (it is not assigned a name).

You can combine these with `enter`, `exit`, `update`, `layout`, or `share` props to match specific triggers and transition types:

```tsx
<ViewTransition enter={{
  'navigation-back': 'enter-right',
  'navigation-forward': 'enter-left',
}}
exit={{
  'navigation-back': 'exit-right',
  'navigation-forward': 'exit-left',
}}>
```

---

### Customize animations using ViewTransition events

You can imperatively customize animations for an activated `ViewTransition` based on its type using transition events:

```tsx
<ViewTransition onUpdate={(inst, types) => {
  if (types.includes('navigation-back')) {
    ...
  } else if (types.includes('navigation-forward')) {
    ...
  } else {
    ...
  }
}}>
```

This lets you choose different imperative animations depending on what caused the transition.
