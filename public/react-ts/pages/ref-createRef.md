# createRef

> **In this page:**
> * Learn what `createRef` is and how to use it in React class components.
> * Understand its parameters, return value, and important caveats.
> * See examples and how to migrate from `createRef` to `useRef`.

> **Common Pitfall:**
> `createRef` is mostly used for [class components.](/reference/react/Component) Function components should use [`useRef`](/reference/react/useRef) instead.

`createRef` creates a [ref](/learn/referencing-values-with-refs) object that can hold any value.

```tsx
class MyInput extends Component {
  inputRef = createRef<HTMLInputElement>();
  // ...
}
```

## Reference

### `createRef()`

Call `createRef` to declare a [ref](/learn/referencing-values-with-refs) inside a [class component.](/reference/react/Component)

```tsx
import { createRef, Component } from 'react';

class MyComponent extends Component {
  intervalRef = createRef<NodeJS.Timeout>();
  inputRef = createRef<HTMLInputElement>();
  // ...
```

#### Parameters

`createRef` takes no parameters.

#### Returns

`createRef` returns an object with a single property:

* `current`: Initially set to `null`. You can later change it to another value. If you pass the ref object to React as a `ref` attribute on a JSX node, React will update its `current` property for you.

#### Caveats

* `createRef` always returns a *new, different* object every time it runs. It is the same as writing `{ current: null }` yourself.
* In a function component, use [`useRef`](/reference/react/useRef) instead, because `useRef` always returns the same object.
* `const ref = useRef()` is equivalent to `const [ref, _] = useState(() => createRef(null))`.

---

## Usage

### Declaring a ref in a class component

To declare a ref inside a [class component,](/reference/react/Component) call `createRef` and assign it to a class field:

```tsx
import { Component, createRef } from 'react';

class Form extends Component {
  inputRef = createRef<HTMLInputElement>();

  // ...
}
```

When you pass `ref={this.inputRef}` to an `<input>` element in your JSX, React fills `this.inputRef.current` with the input DOM node. Here is how you can create a button that focuses the input:

```tsx
import { Component, createRef } from 'react';

export default class Form extends Component {
  inputRef = createRef<HTMLInputElement>();

  handleClick = () => {
    this.inputRef.current?.focus();
  }

  render() {
    return (
      <>
        <input ref={this.inputRef} />
        <button onClick={this.handleClick}>
          Focus the input
        </button>
      </>
    );
  }
}
```

> **Common Pitfall:**
> `createRef` is mostly used for [class components.](/reference/react/Component) Function components should use [`useRef`](/reference/react/useRef) instead.

---

## Alternatives

### Migrating from a class with `createRef` to a function with `useRef`

We recommend using function components instead of [class components](/reference/react/Component) in new code. If you have an existing class component that uses `createRef`, here is how you can convert it.

Here is the original class component code:

```tsx
import { Component, createRef } from 'react';

export default class Form extends Component {
  inputRef = createRef<HTMLInputElement>();

  handleClick = () => {
    this.inputRef.current?.focus();
  }

  render() {
    return (
      <>
        <input ref={this.inputRef} />
        <button onClick={this.handleClick}>
          Focus the input
        </button>
      </>
    );
  }
}
```

When you [convert this component from a class to a function,](/reference/react/Component#alternatives) replace calls to `createRef` with calls to [`useRef`:](/reference/react/useRef)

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
