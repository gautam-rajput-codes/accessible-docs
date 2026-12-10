# Sharing State Between Components

> **In this page:**
> - How to share state between components by "lifting state up" to their common parent.
> - The difference between controlled and uncontrolled components.
> - How to maintain a single source of truth for each piece of state in your application.

> **Introduction:**
> Sometimes, you want the state of two components to always change together. To do this, remove the state from both components, move it to their closest common parent component, and pass it down via props. 
> 
> This pattern is called **lifting state up**. It is one of the most common techniques you will use when writing React apps.

## Lifting State Up by Example

Imagine a parent `Accordion` component that renders two separate `Panel` components:

* `Accordion`
  - `Panel`
  - `Panel`

Each `Panel` component has a boolean `isActive` state that decides whether its content is visible. 

Try looking at the code for the independent panels below:

```tsx
import { useState } from 'react';

function Panel({ title, children }) {
  const [isActive, setIsActive] = useState(false);
  return (
    <section className="panel">
      <h3>{title}</h3>
      {isActive ? (
        <p>{children}</p>
      ) : (
        <button onClick={() => setIsActive(true)}>
          Show
        </button>
      )}
    </section>
  );
}

export default function Accordion() {
  return (
    <>
      <h2>Almaty, Kazakhstan</h2>
      <Panel title="About">
        With a population of about 2 million, Almaty is Kazakhstan's largest city. From 1929 to 1997, it was its capital city.
      </Panel>
      <Panel title="Etymology">
        The name comes from <span lang="kk-KZ">алма</span>, the Kazakh word for "apple" and is often translated as "full of apples". In fact, the region surrounding Almaty is thought to be the ancestral home of the apple, and the wild <i lang="la">Malus sieversii</i> is considered a likely candidate for the ancestor of the modern domestic apple.
      </Panel>
    </>
  );
}
```

```css
h3, p { margin: 5px 0px; }
.panel {
  padding: 10px;
  border: 1px solid #aaa;
}
```

Right now, pressing one panel's button does not affect the other panel. They work independently.

Now, suppose you want to change this behavior so that **only one panel can be expanded at a time**. Expanding the second panel should automatically collapse the first one.

To coordinate these two panels, you need to lift their state up to their common parent in three steps:

1. **Remove** state from the child components.
2. **Pass** hardcoded data from the common parent.
3. **Add** state to the common parent and pass it down with event handlers.

---

### Step 1: Remove State from the Child Components

First, you give control of the `Panel`'s visibility to its parent component. 

To do this, **remove this line** from the `Panel` component:

```tsx
const [isActive, setIsActive] = useState(false);
```

Instead, add `isActive` to the `Panel` component's props:

```tsx
function Panel({ title, children, isActive }) {
```

Now, the parent component controls whether the panel is active by passing `isActive` as a prop. The `Panel` component no longer controls its own state.

---

### Step 2: Pass Hardcoded Data from the Common Parent

To lift state up, locate the closest common parent component of both children:

* `Accordion` *(closest common parent)*
  - `Panel`
  - `Panel`

In this example, the common parent is `Accordion`. It will become the **source of truth** for which panel is active. 

For now, make `Accordion` pass a hardcoded value (like `true`) to both panels:

```tsx
import { useState } from 'react';

export default function Accordion() {
  return (
    <>
      <h2>Almaty, Kazakhstan</h2>
      <Panel title="About" isActive={true}>
        With a population of about 2 million, Almaty is Kazakhstan's largest city. From 1929 to 1997, it was its capital city.
      </Panel>
      <Panel title="Etymology" isActive={true}>
        The name comes from <span lang="kk-KZ">алма</span>, the Kazakh word for "apple" and is often translated as "full of apples". In fact, the region surrounding Almaty is thought to be the ancestral home of the apple, and the wild <i lang="la">Malus sieversii</i> is considered a likely candidate for the ancestor of the modern domestic apple.
      </Panel>
    </>
  );
}

function Panel({ title, children, isActive }) {
  return (
    <section className="panel">
      <h3>{title}</h3>
      {isActive ? (
        <p>{children}</p>
      ) : (
        <button onClick={() => setIsActive(true)}>
          Show
        </button>
      )}
    </section>
  );
}
```

```css
h3, p { margin: 5px 0px; }
.panel {
  padding: 10px;
  border: 1px solid #aaa;
}
```

---

### Step 3: Add State to the Common Parent

Now, store the active panel index in the `Accordion` component's state instead of a boolean value:

```tsx
const [activeIndex, setActiveIndex] = useState(0);
```

When `activeIndex` is `0`, the first panel is active. When it is `1`, the second panel is active.

When a user clicks the "Show" button inside a `Panel`, it needs to update the `activeIndex` in the `Accordion`. Because the state lives in `Accordion`, the `Panel` cannot change it directly. Instead, `Accordion` passes an event handler down as a prop:

```tsx
<>
  <Panel
    isActive={activeIndex === 0}
    onShow={() => setActiveIndex(0)}
  >
    ...
  </Panel>
  <Panel
    isActive={activeIndex === 1}
    onShow={() => setActiveIndex(1)}
  >
    ...
  </Panel>
</>
```

The button inside the `Panel` can now use the `onShow` prop:

```tsx
import { useState } from 'react';

export default function Accordion() {
  const [activeIndex, setActiveIndex] = useState(0);
  return (
    <>
      <h2>Almaty, Kazakhstan</h2>
      <Panel
        title="About"
        isActive={activeIndex === 0}
        onShow={() => setActiveIndex(0)}
      >
        With a population of about 2 million, Almaty is Kazakhstan's largest city. From 1929 to 1997, it was its capital city.
      </Panel>
      <Panel
        title="Etymology"
        isActive={activeIndex === 1}
        onShow={() => setActiveIndex(1)}
      >
        The name comes from <span lang="kk-KZ">алма</span>, the Kazakh word for "apple" and is often translated as "full of apples". In fact, the region surrounding Almaty is thought to be the ancestral home of the apple, and the wild <i lang="la">Malus sieversii</i> is considered a likely candidate for the ancestor of the modern domestic apple.
      </Panel>
    </>
  );
}

function Panel({
  title,
  children,
  isActive,
  onShow
}) {
  return (
    <section className="panel">
      <h3>{title}</h3>
      {isActive ? (
        <p>{children}</p>
      ) : (
        <button onClick={onShow}>
          Show
        </button>
      )}
    </section>
  );
}
```

```css
h3, p { margin: 5px 0px; }
.panel {
  padding: 10px;
  border: 1px solid #aaa;
}
```

By lifting the state into the common parent, you successfully coordinate the two panels so only one expands at a time.

> **Deep Dive: Controlled and Uncontrolled Components**
> 
> - An **uncontrolled component** has its own local state. Its parent cannot directly change whether it is active or not. Uncontrolled components are easy to set up, but harder to coordinate together.
> - A **controlled component** is driven entirely by props passed from its parent. This gives the parent full control over its behavior. Controlled components are very flexible, but require more setup.
> 
> In practice, most components have a mix of both local state and props.

## A Single Source of Truth for Each State

In React, many components hold their own state. Some state lives near leaf components (like inputs), while other state lives higher up in the app.

For each piece of state in your application, you must choose **one specific component** that owns it. This is known as having a **single source of truth**. 

Instead of duplicating shared state across multiple components, lift it up to their common parent and pass it down via props.

## Key Takeaways

- When you want to coordinate two components, move their state to their common parent.
- Pass the state down from the common parent using props.
- Pass event handlers down so child components can update the parent's state.
- Components driven by props are **controlled**, while components driven by their own state are **uncontrolled**.

## Practice

### Practice 1: Synced Inputs

Make these two independent inputs stay in sync. Typing in one input should update the other input with the same text, and vice versa.

> **Hint:** Lift their state up into the parent component (`SyncedInputs`).

```tsx
import { useState } from 'react';

export default function SyncedInputs() {
  return (
    <>
      <Input label="First input" />
      <Input label="Second input" />
    </>
  );
}

function Input({ label }) {
  const [text, setText] = useState('');

  function handleChange(e) {
    setText(e.target.value);
  }

  return (
    <label>
      {label}
      {' '}
      <input
        value={text}
        onChange={handleChange}
      />
    </label>
  );
}
```

```css
input { margin: 5px; }
label { display: block; }
```

> **Solution:**
> Move the `text` state and `handleChange` function into the parent component. Pass `value` and `onChange` down to both inputs as props.
> 
> ```tsx
> import { useState } from 'react';
> 
> export default function SyncedInputs() {
>   const [text, setText] = useState('');
> 
>   function handleChange(e) {
>     setText(e.target.value);
>   }
> 
>   return (
>     <>
>       <Input
>         label="First input"
>         value={text}
>         onChange={handleChange}
>       />
>       <Input
>         label="Second input"
>         value={text}
>         onChange={handleChange}
>       />
>     </>
>   );
> }
> 
> function Input({ label, value, onChange }) {
>   return (
>     <label>
>       {label}
>       {' '}
>       <input
>         value={value}
>         onChange={onChange}
>       />
>     </label>
>   );
> }
> ```

### Practice 2: Filtering a List

The `SearchBar` has its own `query` state, but the parent `FilterableList` does not use it to filter the `List` items. 

Use the `filterItems(foods, query)` function to filter the list based on the search query.

> **Hint:** Remove the `query` state from `SearchBar` and move it to `FilterableList`. Pass `query` and `onChange` down to `SearchBar` as props.

```tsx
import { useState } from 'react';
import { foods, filterItems } from './data.js';

export default function FilterableList() {
  return (
    <>
      <SearchBar />
      <hr />
      <List items={foods} />
    </>
  );
}

function SearchBar() {
  const [query, setQuery] = useState('');

  function handleChange(e) {
    setQuery(e.target.value);
  }

  return (
    <label>
      Search:{' '}
      <input
        value={query}
        onChange={handleChange}
      />
    </label>
  );
}

function List({ items }) {
  return (
    <table>
      <tbody>
        {items.map(food => (
          <tr key={food.id}>
            <td>{food.name}</td>
            <td>{food.description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

```js src/data.js
export function filterItems(items, query) {
  query = query.toLowerCase();
  return items.filter(item =>
    item.name.split(' ').some(word =>
      word.toLowerCase().startsWith(query)
    )
  );
}

export const foods = [{
  id: 0,
  name: 'Sushi',
  description: 'Sushi is a traditional Japanese dish of prepared vinegared rice'
}, {
  id: 1,
  name: 'Dal',
  description: 'The most common way of preparing dal is in the form of a soup to which onions, tomatoes and various spices may be added'
}, {
  id: 2,
  name: 'Pierogi',
  description: 'Pierogi are filled dumplings made by wrapping unleavened dough around a savoury or sweet filling and cooking in boiling water'
}, {
  id: 3,
  name: 'Shish kebab',
  description: 'Shish kebab is a popular meal of skewered and grilled cubes of meat.'
}, {
  id: 4,
  name: 'Dim sum',
  description: 'Dim sum is a large range of small dishes that Cantonese people traditionally enjoy in restaurants for breakfast and lunch'
}];
```

> **Solution:**
> Lift the `query` state into `FilterableList`, filter the foods using `filterItems(foods, query)`, and pass the results to `List`.
> 
> ```tsx
> import { useState } from 'react';
> import { foods, filterItems } from './data.js';
> 
> export default function FilterableList() {
>   const [query, setQuery] = useState('');
>   const results = filterItems(foods, query);
> 
>   function handleChange(e) {
>     setQuery(e.target.value);
>   }
> 
>   return (
>     <>
>       <SearchBar
>         query={query}
>         onChange={handleChange}
>       />
>       <hr />
>       <List items={results} />
>     </>
>   );
> }
> 
> function SearchBar({ query, onChange }) {
>   return (
>     <label>
>       Search:{' '}
>       <input
>         value={query}
>         onChange={onChange}
>       />
>     </label>
>   );
> }
> 
> function List({ items }) {
>   return (
>     <table>
>       <tbody>
>         {items.map(food => (
>           <tr key={food.id}>
>             <td>{food.name}</td>
>             <td>{food.description}</td>
>           </tr>
>         ))}
>       </tbody>
>     </table>
>   );
> }
> ```
