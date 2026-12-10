# createElement

> **In this page:**
> - Learn how `createElement` creates React elements without JSX.
> - Understand parameters, return values, and important caveats.
> - Explore how React elements work under the hood.

> **Note:** `createElement` lets you create a React element. It serves as an alternative to writing JSX.
>
> ```tsx
> const element = createElement(type, props, ...children)
> ```

## Reference

### `createElement(type, props, ...children)`

Call `createElement` to create a React element with a specific `type`, `props`, and `children`.

```tsx
import { createElement } from 'react';

function Greeting({ name }: { name: string }) {
  return createElement(
    'h1',
    { className: 'greeting' },
    'Hello'
  );
}
```

#### Parameters

- `type`: Must be a valid React component type. It can be a tag name string (such as `'div'` or `'span'`) or a React component (a function, a class, or a special component like `Fragment`).
- `props`: Must be an object or `null`. If you pass `null`, React treats it as an empty object. Note that `ref` and `key` inside `props` are special. They are not available as `element.props.ref` and `element.props.key`, but as `element.ref` and `element.key`.
- **optional** `...children`: Zero or more child nodes. They can be React elements, strings, numbers, portals, empty nodes (`null`, `undefined`, `true`, `false`), or arrays of React nodes.

#### Returns

`createElement` returns a React element object with these properties:

- `type`: The `type` you passed.
- `props`: The `props` you passed (except for `ref` and `key`).
- `ref`: The `ref` you passed, or `null` if missing.
- `key`: The `key` you passed converted to a string, or `null` if missing.

Usually, you return this element from your component or make it a child of another element. Treat every element as opaque after creation, and only render it.

#### Caveats

> **Common Pitfall:** Treat React elements and their props as immutable. Never change their contents after creation. React freezes returned elements and their props in development mode to enforce this.

> **Common Pitfall:** When using JSX, start tags with a capital letter for your own components (`<Something />`). Use lowercase tags for built-in HTML tags (`<something />`).

> **Common Pitfall:** Pass children as multiple arguments to `createElement` only when they are statically known. If your children are dynamic, pass an entire array as the third argument to ensure React warns you about missing keys.

## Usage

### Creating an element without JSX

If you do not use JSX in your project, you can use `createElement` as an alternative.

To create an element without JSX, call `createElement` with a `type`, `props`, and `children`:

```tsx
import { createElement } from 'react';

function Greeting({ name }: { name: string }) {
  return createElement(
    'h1',
    { className: 'greeting' },
    'Hello ',
    createElement('i', null, name),
    '. Welcome!'
  );
}
```

Children are optional, and you can pass as many as you need. This code displays an `<h1>` header with a greeting. Here is the same example written with JSX:

```tsx
function Greeting({ name }: { name: string }) {
  return (
    <h1 className="greeting">
      Hello <i>{name}</i>. Welcome!
    </h1>
  );
}
```

To render your own React component, pass a component function like `Greeting` as the `type` instead of a string like `'h1'`:

```tsx
export default function App() {
  return createElement(Greeting, { name: 'Taylor' });
}
```

With JSX, it looks like this:

```tsx
export default function App() {
  return <Greeting name="Taylor" />;
}
```

Here is a complete example written with `createElement`:

```tsx
import { createElement } from 'react';

function Greeting({ name }: { name: string }) {
  return createElement(
    'h1',
    { className: 'greeting' },
    'Hello ',
    createElement('i', null, name),
    '. Welcome!'
  );
}

export default function App() {
  return createElement(
    Greeting,
    { name: 'Taylor' }
  );
}
```

```css
.greeting {
  color: darkgreen;
  font-family: Georgia;
}
```

And here is the same example written using JSX:

```tsx
function Greeting({ name }: { name: string }) {
  return (
    <h1 className="greeting">
      Hello <i>{name}</i>. Welcome!
    </h1>
  );
}

export default function App() {
  return <Greeting name="Taylor" />;
}
```

```css
.greeting {
  color: darkgreen;
  font-family: Georgia;
}
```

Both coding styles work well. Use whichever style you prefer. The main benefit of JSX is that it makes matching opening and closing tags easier to see.

> **Deep Dive:**
> 
> #### What is a React element, exactly?
> 
> An element is a lightweight description of a piece of user interface. Both `<Greeting name="Taylor" />` and `createElement(Greeting, { name: 'Taylor' })` produce an object like this:
> 
> ```ts
> {
>   type: Greeting,
>   props: {
>     name: 'Taylor'
>   },
>   key: null,
>   ref: null,
> }
> ```
> 
> **Note that creating this object does not render the component or create any DOM elements.**
> 
> A React element acts as an instruction for React on how to render later. Creating elements is very fast and requires no special performance optimization.
