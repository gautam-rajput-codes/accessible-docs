# Describing the UI

> **In this page:**
> - Learn how to build user interfaces using reusable React components.
> - Understand how to write markup with JSX, pass props, render lists, and use conditions.
> - Explore how to keep components pure and view your app structure as a tree.

<Intro>
React is a JavaScript library for building user interfaces (UI). You build UIs from small pieces called **components**. Everything on a screen—from a single button to an entire app page—is made of components. 
</Intro>

In this chapter, you will learn how to create, customize, and display React components.

## Your first component

React apps are built from isolated UI pieces called **components**. A component is a JavaScript function that returns markup. Components can be as small as a button or as large as an entire page. 

Here is a `Gallery` component that renders three `Profile` components:

```tsx
function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/MK3eW3As.jpg"
      alt="Katherine Johnson"
    />
  );
}

export default function Gallery() {
  return (
    <section>
      <h1>Amazing scientists</h1>
      <Profile />
      <Profile />
      <Profile />
    </section>
  );
}
```

```css
img { margin: 0 10px 10px 0; height: 90px; }
```

> **Learn More:** Read **[Your First Component](/learn/your-first-component)** to learn how to declare and use React components.

## Importing and exporting components

You can place many components in one file, but large files become hard to manage. Instead, you can **export** a component into its own file and **import** it wherever you need it.

```tsx src/App.js hidden
import Gallery from './Gallery.js';

export default function App() {
  return (
    <Gallery />
  );
}
```

```tsx src/Gallery.js active
import Profile from './Profile.js';

export default function Gallery() {
  return (
    <section>
      <h1>Amazing scientists</h1>
      <Profile />
      <Profile />
      <Profile />
    </section>
  );
}
```

```tsx src/Profile.js
export default function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/QIrZWGIs.jpg"
      alt="Alan L. Hart"
    />
  );
}
```

```css
img { margin: 0 10px 10px 0; }
```

> **Learn More:** Read **[Importing and Exporting Components](/learn/importing-and-exporting-components)** to learn how to split components into separate files.

## Writing markup with JSX

React components are JavaScript functions. They use an extension called **JSX** to represent HTML-like markup. JSX looks like HTML, but it is stricter and supports dynamic values.

If you paste standard HTML directly into React, it may fail:

```tsx
export default function TodoList() {
  return (
    <h1>Hedy Lamarr's Todos</h1>
    <img
      src="https://react.dev/images/docs/scientists/yXOvdOSs.jpg"
      alt="Hedy Lamarr"
      class="photo"
    >
    <ul>
      <li>Invent new traffic lights
      <li>Rehearse a movie scene
      <li>Improve spectrum technology
    </ul>
  );
}
```

```css
img { height: 90px; }
```

You can fix JSX errors by following strict rules (such as closing tags and using `className` instead of `class`):

```tsx
export default function TodoList() {
  return (
    <>
      <h1>Hedy Lamarr's Todos</h1>
      <img
        src="https://react.dev/images/docs/scientists/yXOvdOSs.jpg"
        alt="Hedy Lamarr"
        className="photo"
      />
      <ul>
        <li>Invent new traffic lights</li>
        <li>Rehearse a movie scene</li>
        <li>Improve spectrum technology</li>
      </ul>
    </>
  );
}
```

```css
img { height: 90px; }
```

> **Learn More:** Read **[Writing Markup with JSX](/learn/writing-markup-with-jsx)** to learn how to write valid JSX.

## JavaScript in JSX with curly braces

JSX lets you combine markup and JavaScript. When you want to use JavaScript logic or dynamic values inside your markup, wrap them in curly braces `{}`.

```tsx
const person = {
  name: 'Gregorio Y. Zara',
  theme: {
    backgroundColor: 'black',
    color: 'pink'
  }
};

export default function TodoList() {
  return (
    <div style={person.theme}>
      <h1>{person.name}'s Todos</h1>
      <img
        className="avatar"
        src="https://react.dev/images/docs/scientists/7vQD0fPs.jpg"
        alt="Gregorio Y. Zara"
      />
      <ul>
        <li>Improve the videophone</li>
        <li>Prepare aeronautics lectures</li>
        <li>Work on the alcohol-fuelled engine</li>
      </ul>
    </div>
  );
}
```

```css
body { padding: 0; margin: 0 }
body > div > div { padding: 20px; }
.avatar { border-radius: 50%; height: 90px; }
```

> **Learn More:** Read **[JavaScript in JSX with Curly Braces](/learn/javascript-in-jsx-with-curly-braces)** to learn how to access JavaScript data from JSX.

## Passing props to a component

React components communicate using **props**. A parent component passes data to child components through props. Props are similar to HTML attributes, but they can hold any JavaScript value: objects, arrays, functions, or JSX.

```tsx
import { getImageUrl } from './utils.js'

export default function Profile() {
  return (
    <Card>
      <Avatar
        size={100}
        person={{
          name: 'Katsuko Saruhashi',
          imageId: 'YfeOqp2'
        }}
      />
    </Card>
  );
}

function Avatar({ person, size }) {
  return (
    <img
      className="avatar"
      src={getImageUrl(person)}
      alt={person.name}
      width={size}
      height={size}
    />
  );
}

function Card({ children }) {
  return (
    <div className="card">
      {children}
    </div>
  );
}
```

```tsx src/utils.js
export function getImageUrl(person, size = 's') {
  return (
    'https://react.dev/images/docs/scientists/' +
    person.imageId +
    size +
    '.jpg'
  );
}
```

```css
.card {
  width: fit-content;
  margin: 5px;
  padding: 5px;
  font-size: 20px;
  text-align: center;
  border: 1px solid #aaa;
  border-radius: 20px;
  background: #fff;
}
.avatar {
  margin: 20px;
  border-radius: 50%;
}
```

> **Learn More:** Read **[Passing Props to a Component](/learn/passing-props-to-a-component)** to learn how to pass and read props.

## Conditional rendering

Your components will often need to display different content based on conditions. You can conditionally render JSX using standard JavaScript tools like `if` statements, `&&`, and ternary (`? :`) operators.

Here, the JavaScript `&&` operator renders a checkmark only when `isPacked` is true:

```tsx
function Item({ name, isPacked }) {
  return (
    <li className="item">
      {name} {isPacked && '✅'}
    </li>
  );
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item
          isPacked={true}
          name="Space suit"
        />
        <Item
          isPacked={true}
          name="Helmet with a golden leaf"
        />
        <Item
          isPacked={false}
          name="Photo of Tam"
        />
      </ul>
    </section>
  );
}
```

> **Learn More:** Read **[Conditional Rendering](/learn/conditional-rendering)** to learn different ways to show content conditionally.

## Rendering lists

When you have a collection of data, you can display multiple similar components using JavaScript's `filter()` and `map()` methods. 

For each item in a list, you must provide a unique `key` prop. Keys help React track items even if the list order changes.

```tsx src/App.js
import { people } from './data.js';
import { getImageUrl } from './utils.js';

export default function List() {
  const listItems = people.map(person =>
    <li key={person.id}>
      <img
        src={getImageUrl(person)}
        alt={person.name}
      />
      <p>
        <b>{person.name}:</b>
        {' ' + person.profession + ' '}
        known for {person.accomplishment}
      </p>
    </li>
  );
  return (
    <article>
      <h1>Scientists</h1>
      <ul>{listItems}</ul>
    </article>
  );
}
```

```tsx src/data.js
export const people = [{
  id: 0,
  name: 'Creola Katherine Johnson',
  profession: 'mathematician',
  accomplishment: 'spaceflight calculations',
  imageId: 'MK3eW3A'
}, {
  id: 1,
  name: 'Mario José Molina-Pasquel Henríquez',
  profession: 'chemist',
  accomplishment: 'discovery of Arctic ozone hole',
  imageId: 'mynHUSa'
}, {
  id: 2,
  name: 'Mohammad Abdus Salam',
  profession: 'physicist',
  accomplishment: 'electromagnetism theory',
  imageId: 'bE7W1ji'
}, {
  id: 3,
  name: 'Percy Lavon Julian',
  profession: 'chemist',
  accomplishment: 'pioneering cortisone drugs, steroids and birth control pills',
  imageId: 'IOjWm71'
}, {
  id: 4,
  name: 'Subrahmanyan Chandrasekhar',
  profession: 'astrophysicist',
  accomplishment: 'white dwarf star mass calculations',
  imageId: 'lrWQx8l'
}];
```

```tsx src/utils.js
export function getImageUrl(person) {
  return (
    'https://react.dev/images/docs/scientists/' +
    person.imageId +
    's.jpg'
  );
}
```

```css
ul { list-style-type: none; padding: 0px 10px; }
li {
  margin-bottom: 10px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
}
img { width: 100px; height: 100px; border-radius: 50%; }
h1 { font-size: 22px; }
h2 { font-size: 20px; }
```

> **Learn More:** Read **[Rendering Lists](/learn/rendering-lists)** to learn how to render lists and choose keys correctly.

## Keeping components pure

A **pure function** has two main rules:
- **It minds its own business.** It does not change any variables or objects that existed before it was called.
- **Same inputs, same output.** Given the same inputs, it always returns the exact same result.

By writing components as pure functions, you prevent unpredictable bugs as your app grows. Here is an example of an impure component that modifies an outside variable:

```tsx
let guest = 0;

function Cup() {
  guest = guest + 1;
  return <h2>Tea cup for guest #{guest}</h2>;
}

export default function TeaSet() {
  return (
    <>
      <Cup />
      <Cup />
      <Cup />
    </>
  );
}
```

You can make this component pure by passing the data as a prop instead:

```tsx
function Cup({ guest }) {
  return <h2>Tea cup for guest #{guest}</h2>;
}

export default function TeaSet() {
  return (
    <>
      <Cup guest={1} />
      <Cup guest={2} />
      <Cup guest={3} />
    </>
  );
}
```

> **Learn More:** Read **[Keeping Components Pure](/learn/keeping-components-pure)** to learn how to write predictable, pure components.

## Your UI as a tree

React uses tree structures to model relationships between components and modules.

A **render tree** shows parent and child relationships between components:

> **Diagram Note:** A render tree has a root component at the top with arrows pointing down to child components.

Top-level components sit near the root, while components with no children are leaf components. This helps you understand data flow and performance.

A **module dependency tree** shows how JavaScript modules import each other:

> **Diagram Note:** A module dependency tree shows the root module importing other helper modules.

Build tools use dependency trees to bundle code for the browser. Understanding dependency trees helps you keep your bundle size small and efficient.

> **Learn More:** Read **[Your UI as a Tree](/learn/understanding-your-ui-as-a-tree)** to learn how render and dependency trees improve performance and user experience.

## What's next?

Head over to [Your First Component](/learn/your-first-component) to start reading this chapter page by page! Or explore [Adding Interactivity](/learn/adding-interactivity) if you are ready for the next topic.
