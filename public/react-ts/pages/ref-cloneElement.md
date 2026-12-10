# cloneElement

> **In this page:**
> - What `cloneElement` is and how it creates a new React element from an existing one.
> - How to override props and pass children using `cloneElement`.
> - Why `cloneElement` can make data flow hard to trace, and what better alternatives to use.

> **Common Pitfall:**
> Using `cloneElement` is uncommon and can lead to fragile code. [See common alternatives.](#alternatives)

`cloneElement` lets you create a new React element using another element as a starting point.

```tsx
const clonedElement = cloneElement(element, props, ...children)
```

---

## Reference

### `cloneElement(element, props, ...children)`

Call `cloneElement` to create a React element based on an existing `element`, but with different `props` and `children`:

```tsx
import { cloneElement } from 'react';

const clonedElement = cloneElement(
  <Row title="Cabbage">
    Hello
  </Row>,
  { isHighlighted: true },
  'Goodbye'
);

console.log(clonedElement); // <Row title="Cabbage" isHighlighted={true}>Goodbye</Row>
```

[See more examples below.](#usage)

#### Parameters

* `element`: The `element` argument must be a valid React element. For example, it could be a JSX node like `<Something />`, the result of calling `createElement`, or the result of another `cloneElement` call.

* `props`: Must be an object or `null`. 
  - If you pass `null`, the cloned element keeps all original `element.props`.
  - If you pass an object, the returned element takes the new values from `props` over `element.props`.
  - If you pass `props.key` or `props.ref`, they replace the original key or ref.

* **optional** `...children`: Zero or more child nodes. They can be any React nodes (elements, strings, numbers, portals, empty nodes, or arrays). If you pass no children arguments, the original `element.props.children` is preserved.

#### Returns

`cloneElement` returns a React element object with these properties:

* `type`: Same as `element.type`.
* `props`: The result of shallowly merging `element.props` with your new overriding `props`.
* `ref`: The original `element.ref`, unless overridden by `props.ref`.
* `key`: The original `element.key`, unless overridden by `props.key`.

Usually, you return this element from your component or make it a child of another element. Treat every element as read-only once created, and only render it.

#### Caveats

* Cloning an element **does not modify the original element.**
* **Pass children as multiple arguments only if they are statically known**, like `cloneElement(element, null, child1, child2)`. If your children are dynamic, pass the entire array as the third argument: `cloneElement(element, null, listItems)`. This ensures React warns about missing keys for dynamic lists.
* `cloneElement` makes data flow harder to trace. **Try the [alternatives](#alternatives) instead.**

---

## Usage

### Overriding props of an element

To override the props of a React element, pass it to `cloneElement` along with the new props you want:

```tsx
import { cloneElement } from 'react';

const clonedElement = cloneElement(
  <Row title="Cabbage" />,
  { isHighlighted: true }
);
```

The resulting cloned element will be `<Row title="Cabbage" isHighlighted={true} />`.

**Let's walk through an example to see when it is useful.**

Imagine a `List` component that renders its children as selectable rows. It has a "Next" button that changes which row is selected. The `List` component needs to render the selected `Row` differently, so it clones every `<Row>` child it receives and adds an `isHighlighted` prop:

```tsx
export default function List({ children }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div className="List">
      {Children.map(children, (child, index) =>
        cloneElement(child, {
          isHighlighted: index === selectedIndex
        })
      )}
    </div>
  );
}
```

Suppose the original JSX received by `List` looks like this:

```tsx
<List>
  <Row title="Cabbage" />
  <Row title="Garlic" />
  <Row title="Apple" />
</List>
```

By cloning its children, `List` passes extra information to every `Row`. The final output looks like this:

```tsx
<List>
  <Row
    title="Cabbage"
    isHighlighted={true}
  />
  <Row
    title="Garlic"
    isHighlighted={false}
  />
  <Row
    title="Apple"
    isHighlighted={false}
  />
</List>
```

Pressing "Next" updates the state of the `List` and highlights a different row. Here are the files for this example:

#### App.tsx
```tsx
import List from './List.js';
import Row from './Row.js';
import { products } from './data.js';

export default function App() {
  return (
    <List>
      {products.map(product =>
        <Row
          key={product.id}
          title={product.title}
        />
      )}
    </List>
  );
}
```

#### List.tsx
```tsx
import { Children, cloneElement, useState } from 'react';

export default function List({ children }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div className="List">
      {Children.map(children, (child, index) =>
        cloneElement(child, {
          isHighlighted: index === selectedIndex
        })
      )}
      <hr />
      <button onClick={() => {
        setSelectedIndex(i =>
          (i + 1) % Children.count(children)
        );
      }}>
        Next
      </button>
    </div>
  );
}
```

#### Row.tsx
```tsx
export default function Row({ title, isHighlighted }) {
  return (
    <div className={[
      'Row',
      isHighlighted ? 'RowHighlighted' : ''
    ].join(' ')}>
      {title}
    </div>
  );
}
```

#### data.ts
```ts
export const products = [
  { title: 'Cabbage', id: 1 },
  { title: 'Garlic', id: 2 },
  { title: 'Apple', id: 3 },
];
```

#### styles.css
```css
.List {
  display: flex;
  flex-direction: column;
  border: 2px solid grey;
  padding: 5px;
}

.Row {
  border: 2px dashed black;
  padding: 5px;
  margin: 5px;
}

.RowHighlighted {
  background: #ffa;
}

button {
  height: 40px;
  font-size: 20px;
}
```

> **Common Pitfall:**
> Cloning children makes it hard to tell how data flows through your app. Try one of the [alternatives](#alternatives) below.

---

## Alternatives

### 1. Passing data with a render prop

Instead of `cloneElement`, you can accept a *render prop* like `renderItem`. Here, `List` receives `renderItem` and calls it for every item, passing `isHighlighted` as an argument:

```tsx
export default function List({ items, renderItem }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div className="List">
      {items.map((item, index) => {
        const isHighlighted = index === selectedIndex;
        return renderItem(item, isHighlighted);
      })}
    </div>
  );
}
```

You pass a `renderItem` function that creates a `<Row>` with the `isHighlighted` value:

```tsx
<List
  items={products}
  renderItem={(product, isHighlighted) =>
    <Row
      key={product.id}
      title={product.title}
      isHighlighted={isHighlighted}
    />
  }
/>
```

Here are the complete files for the render prop approach:

#### App.tsx
```tsx
import List from './List.js';
import Row from './Row.js';
import { products } from './data.js';

export default function App() {
  return (
    <List
      items={products}
      renderItem={(product, isHighlighted) =>
        <Row
          key={product.id}
          title={product.title}
          isHighlighted={isHighlighted}
        />
      }
    />
  );
}
```

#### List.tsx
```tsx
import { useState } from 'react';

export default function List({ items, renderItem }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div className="List">
      {items.map((item, index) => {
        const isHighlighted = index === selectedIndex;
        return renderItem(item, isHighlighted);
      })}
      <hr />
      <button onClick={() => {
        setSelectedIndex(i =>
          (i + 1) % items.length
        );
      }}>
        Next
      </button>
    </div>
  );
}
```

#### Row.tsx
```tsx
export default function Row({ title, isHighlighted }) {
  return (
    <div className={[
      'Row',
      isHighlighted ? 'RowHighlighted' : ''
    ].join(' ')}>
      {title}
    </div>
  );
}
```

#### data.ts
```ts
export const products = [
  { title: 'Cabbage', id: 1 },
  { title: 'Garlic', id: 2 },
  { title: 'Apple', id: 3 },
];
```

#### styles.css
```css
.List {
  display: flex;
  flex-direction: column;
  border: 2px solid grey;
  padding: 5px;
}

.Row {
  border: 2px dashed black;
  padding: 5px;
  margin: 5px;
}

.RowHighlighted {
  background: #ffa;
}

button {
  height: 40px;
  font-size: 20px;
}
```

This pattern is preferred over `cloneElement` because it is explicit and clear.

---

### 2. Passing data through context

Another alternative is to pass data through React context. First, define a `HighlightContext`:

```tsx
import { createContext } from 'react';

export const HighlightContext = createContext(false);
```

Your `List` component wraps every item in a context provider:

```tsx
export default function List({ items, renderItem }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div className="List">
      {items.map((item, index) => {
        const isHighlighted = index === selectedIndex;
        return (
          <HighlightContext key={item.id} value={isHighlighted}>
            {renderItem(item)}
          </HighlightContext>
        );
      })}
    </div>
  );
}
```

Then `Row` reads the context directly without needing an `isHighlighted` prop:

```tsx
import { useContext } from 'react';
import { HighlightContext } from './HighlightContext.js';

export default function Row({ title }) {
  const isHighlighted = useContext(HighlightContext);
  return (
    <div className={[
      'Row',
      isHighlighted ? 'RowHighlighted' : ''
    ].join(' ')}>
      {title}
    </div>
  );
}
```

Here are the complete files for the context approach:

#### App.tsx
```tsx
import List from './List.js';
import Row from './Row.js';
import { products } from './data.js';

export default function App() {
  return (
    <List
      items={products}
      renderItem={(product) =>
        <Row title={product.title} />
      }
    />
  );
}
```

#### List.tsx
```tsx
import { useState } from 'react';
import { HighlightContext } from './HighlightContext.js';

export default function List({ items, renderItem }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <div className="List">
      {items.map((item, index) => {
        const isHighlighted = index === selectedIndex;
        return (
          <HighlightContext
            key={item.id}
            value={isHighlighted}
          >
            {renderItem(item)}
          </HighlightContext>
        );
      })}
      <hr />
      <button onClick={() => {
        setSelectedIndex(i =>
          (i + 1) % items.length
        );
      }}>
        Next
      </button>
    </div>
  );
}
```

#### Row.tsx
```tsx
import { useContext } from 'react';
import { HighlightContext } from './HighlightContext.js';

export default function Row({ title }) {
  const isHighlighted = useContext(HighlightContext);
  return (
    <div className={[
      'Row',
      isHighlighted ? 'RowHighlighted' : ''
    ].join(' ')}>
      {title}
    </div>
  );
}
```

#### HighlightContext.ts
```ts
import { createContext } from 'react';

export const HighlightContext = createContext(false);
```

#### data.ts
```ts
export const products = [
  { title: 'Cabbage', id: 1 },
  { title: 'Garlic', id: 2 },
  { title: 'Apple', id: 3 },
];
```

#### styles.css
```css
.List {
  display: flex;
  flex-direction: column;
  border: 2px solid grey;
  padding: 5px;
}

.Row {
  border: 2px dashed black;
  padding: 5px;
  margin: 5px;
}

.RowHighlighted {
  background: #ffa;
}

button {
  height: 40px;
  font-size: 20px;
}
```

---

### 3. Extracting logic into a custom Hook

You can also extract non-visual logic into a custom Hook, and use its return values to decide what to render. For example, write a `useList` hook:

```tsx
import { useState } from 'react';

export default function useList(items) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  function onNext() {
    setSelectedIndex(i =>
      (i + 1) % items.length
    );
  }

  const selected = items[selectedIndex];
  return [selected, onNext];
}
```

Then use it in your component:

```tsx
export default function App() {
  const [selected, onNext] = useList(products);
  return (
    <div className="List">
      {products.map(product =>
        <Row
          key={product.id}
          title={product.title}
          isHighlighted={selected === product}
        />
      )}
      <hr />
      <button onClick={onNext}>
        Next
      </button>
    </div>
  );
}
```

Here are the complete files for the custom Hook approach:

#### App.tsx
```tsx
import Row from './Row.js';
import useList from './useList.js';
import { products } from './data.js';

export default function App() {
  const [selected, onNext] = useList(products);
  return (
    <div className="List">
      {products.map(product =>
        <Row
          key={product.id}
          title={product.title}
          isHighlighted={selected === product}
        />
      )}
      <hr />
      <button onClick={onNext}>
        Next
      </button>
    </div>
  );
}
```

#### useList.ts
```ts
import { useState } from 'react';

export default function useList(items) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  function onNext() {
    setSelectedIndex(i =>
      (i + 1) % items.length
    );
  }

  const selected = items[selectedIndex];
  return [selected, onNext];
}
```

#### Row.tsx
```tsx
export default function Row({ title, isHighlighted }) {
  return (
    <div className={[
      'Row',
      isHighlighted ? 'RowHighlighted' : ''
    ].join(' ')}>
      {title}
    </div>
  );
}
```

#### data.ts
```ts
export const products = [
  { title: 'Cabbage', id: 1 },
  { title: 'Garlic', id: 2 },
  { title: 'Apple', id: 3 },
];
```

#### styles.css
```css
.List {
  display: flex;
  flex-direction: column;
  border: 2px solid grey;
  padding: 5px;
}

.Row {
  border: 2px dashed black;
  padding: 5px;
  margin: 5px;
}

.RowHighlighted {
  background: #ffa;
}

button {
  height: 40px;
  font-size: 20px;
}
```

This approach is especially useful when you want to reuse list state logic across different components.
