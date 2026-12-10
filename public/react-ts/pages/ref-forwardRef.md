# forwardRef

> **In this page:**
> - Learn how `forwardRef` lets parent components access a child's DOM node.
> - See how to forward refs through multiple component layers.
> - Discover how `useImperativeHandle` lets you expose custom methods instead of full DOM nodes.

> **Note:** In React 19, `forwardRef` is no longer necessary. You can pass `ref` as a regular prop instead. `forwardRef` will be deprecated in a future release.

> `forwardRef` lets your component expose a DOM node to a parent component using a ref.

---

## Reference

### `forwardRef(render)`

Call `forwardRef()` to let your component receive a ref and forward it to a child component:

```tsx
import { forwardRef } from 'react';

const MyInput = forwardRef(function MyInput(props, ref) {
  // ...
});
```

#### Parameters

* `render`: The render function for your component. React calls this function with the props and `ref` received from the parent. The returned JSX becomes the output of your component.

#### Returns

`forwardRef` returns a React component that you can render in JSX. Unlike plain function components, a component returned by `forwardRef` can receive a `ref` prop.

#### Caveats

* In Strict Mode, React calls your render function twice to help find accidental impurities. This only happens in development and does not affect production. If your render function is pure, this will not affect your component logic.

---

### `render` function

`forwardRef` accepts a render function as an argument. React calls this function with `props` and `ref`:

```tsx
const MyInput = forwardRef(function MyInput(props, ref) {
  return (
    <label>
      {props.label}
      <input ref={ref} />
    </label>
  );
});
```

#### Parameters

* `props`: The props passed by the parent component.
* `ref`: The `ref` attribute passed by the parent component. It can be an object or a function, or `null` if the parent did not pass one.

#### Returns

`forwardRef` returns a React component that you can render in JSX.

---

## Usage

### Exposing a DOM node to the parent component

By default, component DOM nodes are private. Sometimes you need to expose a DOM node to a parent component—for example, to focus an input. To allow this, wrap your component definition in `forwardRef()`:

```tsx
import { forwardRef } from 'react';

const MyInput = forwardRef(function MyInput(props, ref) {
  const { label, ...otherProps } = props;
  return (
    <label>
      {label}
      <input {...otherProps} ref={ref} />
    </label>
  );
});
```

The parent `Form` component can then access the `<input>` DOM node:

```tsx
import { useRef } from 'react';

function Form() {
  const ref = useRef(null);

  function handleClick() {
    ref.current.focus();
  }

  return (
    <form>
      <MyInput label="Enter your name:" ref={ref} />
      <button type="button" onClick={handleClick}>
        Edit
      </button>
    </form>
  );
}
```

---

### Examples of forwarding a ref

#### Focusing a text input

Clicking the button focuses the input. The `Form` component defines a ref, passes it to `MyInput`, and `MyInput` forwards it to the browser `<input>`.

```tsx
import { useRef } from 'react';
import MyInput from './MyInput.js';

export default function Form() {
  const ref = useRef(null);

  function handleClick() {
    ref.current.focus();
  }

  return (
    <form>
      <MyInput label="Enter your name:" ref={ref} />
      <button type="button" onClick={handleClick}>
        Edit
      </button>
    </form>
  );
}
```

```tsx
import { forwardRef } from 'react';

const MyInput = forwardRef(function MyInput(props, ref) {
  const { label, ...otherProps } = props;
  return (
    <label>
      {label}
      <input {...otherProps} ref={ref} />
    </label>
  );
});

export default MyInput;
```

```css
input {
  margin: 5px;
}
```

---

#### Playing and pausing a video

Clicking the buttons calls `play()` and `pause()` on a `<video>` DOM node.

```tsx
import { useRef } from 'react';
import MyVideoPlayer from './MyVideoPlayer.js';

export default function App() {
  const ref = useRef(null);
  return (
    <>
      <button onClick={() => ref.current.play()}>
        Play
      </button>
      <button onClick={() => ref.current.pause()}>
        Pause
      </button>
      <br />
      <MyVideoPlayer
        ref={ref}
        src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
        type="video/mp4"
        width="250"
      />
    </>
  );
}
```

```tsx
import { forwardRef } from 'react';

const VideoPlayer = forwardRef(function VideoPlayer({ src, type, width }, ref) {
  return (
    <video width={width} ref={ref}>
      <source
        src={src}
        type={type}
      />
    </video>
  );
});

export default VideoPlayer;
```

```css
button { margin-bottom: 10px; margin-right: 10px; }
```

---

### Forwarding a ref through multiple components

You can forward a `ref` through your own components, such as `FormField`, down to an underlying input:

```tsx
const FormField = forwardRef(function FormField(props, ref) {
  return (
    <>
      <MyInput ref={ref} />
    </>
  );
});
```

Example usage:

```tsx
import { useRef } from 'react';
import FormField from './FormField.js';

export default function Form() {
  const ref = useRef(null);

  function handleClick() {
    ref.current.focus();
  }

  return (
    <form>
      <FormField label="Enter your name:" ref={ref} isRequired={true} />
      <button type="button" onClick={handleClick}>
        Edit
      </button>
    </form>
  );
}
```

```tsx
import { forwardRef, useState } from 'react';
import MyInput from './MyInput.js';

const FormField = forwardRef(function FormField({ label, isRequired }, ref) {
  const [value, setValue] = useState('');
  return (
    <>
      <MyInput
        ref={ref}
        label={label}
        value={value}
        onChange={e => setValue(e.target.value)}
      />
      {(isRequired && value === '') &&
        <i>Required</i>
      }
    </>
  );
});

export default FormField;
```

```tsx
import { forwardRef } from 'react';

const MyInput = forwardRef((props, ref) => {
  const { label, ...otherProps } = props;
  return (
    <label>
      {label}
      <input {...otherProps} ref={ref} />
    </label>
  );
});

export default MyInput;
```

```css
input, button {
  margin: 5px;
}
```

---

### Exposing an imperative handle instead of a DOM node

Instead of exposing an entire DOM node, you can expose a custom object (an *imperative handle*) with specific methods. Use `useImperativeHandle` with a separate internal ref:

```tsx
import { forwardRef, useRef, useImperativeHandle } from 'react';

const MyInput = forwardRef(function MyInput(props, ref) {
  const inputRef = useRef(null);

  useImperativeHandle(ref, () => {
    return {
      focus() {
        inputRef.current.focus();
      },
      scrollIntoView() {
        inputRef.current.scrollIntoView();
      },
    };
  }, []);

  return <input {...props} ref={inputRef} />;
});
```

Example usage:

```tsx
import { useRef } from 'react';
import MyInput from './MyInput.js';

export default function Form() {
  const ref = useRef(null);

  function handleClick() {
    ref.current.focus();
  }

  return (
    <form>
      <MyInput placeholder="Enter your name" ref={ref} />
      <button type="button" onClick={handleClick}>
        Edit
      </button>
    </form>
  );
}
```

```css
input {
  margin: 5px;
}
```

> **Common Pitfall:** **Do not overuse refs.** Only use refs for imperative behaviors that you cannot express as props, such as focusing, scrolling, or triggering animations. If something can be expressed as a prop, use a prop instead.

---

## Troubleshooting

### My component is wrapped in `forwardRef`, but the `ref` is always `null`

This usually happens when you forget to attach the received `ref` to a DOM node or child component.

For example, this component does not attach the `ref`:

```tsx
const MyInput = forwardRef(function MyInput({ label }, ref) {
  return (
    <label>
      {label}
      <input />
    </label>
  );
});
```

To fix it, pass the `ref` down to a DOM node or another component:

```tsx
const MyInput = forwardRef(function MyInput({ label }, ref) {
  return (
    <label>
      {label}
      <input ref={ref} />
    </label>
  );
});
```

The `ref` can also be `null` if the target element is rendered conditionally (for example, `showInput && <input ref={ref} />`). If the condition is false, the ref will not be attached to any node.
