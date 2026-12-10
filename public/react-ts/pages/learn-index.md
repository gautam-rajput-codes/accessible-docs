# Quick Start

> **In this page:**
> - How to create and nest React components
> - How to display data, style elements, and handle user events
> - How to manage state and share data between components

Welcome to the React documentation! This page introduces 80% of the React concepts you will use every day.

## Creating and nesting components

React apps are built from **components**. A component is a small piece of your user interface (UI) with its own logic and appearance. A component can be a single button or an entire page.

React components are JavaScript functions that return markup:

```tsx
function MyButton() {
  return (
    <button>I'm a button</button>
  );
}
```

You can nest your component inside another component:

```tsx
export default function MyApp() {
  return (
    <div>
      <h1>Welcome to my app</h1>
      <MyButton />
    </div>
  );
}
```

Notice that `<MyButton />` starts with a capital letter. React component names must always start with a capital letter, while HTML tags are lowercase.

Here is what it looks like together:

```tsx
function MyButton() {
  return (
    <button>
      I'm a button
    </button>
  );
}

export default function MyApp() {
  return (
    <div>
      <h1>Welcome to my app</h1>
      <MyButton />
    </div>
  );
}
```

The `export default` keywords mark the main component in the file.

## Writing markup with JSX

The markup syntax above is called **JSX**. JSX is optional, but most React projects use it for convenience.

JSX is stricter than HTML:
- You must close all tags, such as `<br />`.
- A component can only return **one** parent tag. Wrap multiple elements in a `<div>...</div>` or an empty `<>...</>` wrapper:

```tsx
function AboutPage() {
  return (
    <>
      <h1>About</h1>
      <p>Hello there.<br />How do you do?</p>
    </>
  );
}
```

## Adding styles

In React, you use `className` to specify a CSS class. It works like the HTML `class` attribute:

```tsx
<img className="avatar" />
```

Then you write your CSS rules in a separate CSS file:

```css
.avatar {
  border-radius: 50%;
}
```

## Displaying data

JSX lets you write markup inside JavaScript. You can use curly braces `{}` to escape back into JavaScript and display variables:

```tsx
return (
  <h1>
    {user.name}
  </h1>
);
```

You can also use curly braces in HTML attributes instead of quotes. For example, `src={user.imageUrl}` reads a JavaScript variable and passes it as the image source:

```tsx
return (
  <img
    className="avatar"
    src={user.imageUrl}
  />
);
```

Here is a complete example with JavaScript objects and styles:

```tsx
const user = {
  name: 'Hedy Lamarr',
  imageUrl: 'https://react.dev/images/docs/scientists/yXOvdOSs.jpg',
  imageSize: 90,
};

export default function Profile() {
  return (
    <>
      <h1>{user.name}</h1>
      <img
        className="avatar"
        src={user.imageUrl}
        alt={'Photo of ' + user.name}
        style={{
          width: user.imageSize,
          height: user.imageSize
        }}
      />
    </>
  );
}
```

```css
.avatar {
  border-radius: 50%;
}

.large {
  border: 4px solid gold;
}
```

In React, `style={{}}` is an object inside JSX curly braces. You use it when your styles depend on JavaScript variables.

## Conditional rendering

React uses regular JavaScript for conditions. You can use an `if` statement to show different elements:

```tsx
let content;
if (isLoggedIn) {
  content = <AdminPanel />;
} else {
  content = <LoginForm />;
}
return (
  <div>
    {content}
  </div>
);
```

For shorter code, use the conditional `?` operator directly inside JSX:

```tsx
<div>
  {isLoggedIn ? (
    <AdminPanel />
  ) : (
    <LoginForm />
  )}
</div>
```

When you do not need an `else` branch, use the logical `&&` operator:

```tsx
<div>
  {isLoggedIn && <AdminPanel />}
</div>
```

## Rendering lists

You can use JavaScript loops and the `map()` function to render lists of items.

First, create an array of data:

```tsx
const products = [
  { title: 'Cabbage', id: 1 },
  { title: 'Garlic', id: 2 },
  { title: 'Apple', id: 3 },
];
```

Next, use `map()` to turn the array into `<li>` elements:

```tsx
const listItems = products.map(product =>
  <li key={product.id}>
    {product.title}
  </li>
);

return (
  <ul>{listItems}</ul>
);
```

Notice that every `<li>` has a `key` attribute. Keys must be unique numbers or strings that identify each item. React uses keys to track items if they change order or get deleted.

Here is a list with conditional styles:

```tsx
const products = [
  { title: 'Cabbage', isFruit: false, id: 1 },
  { title: 'Garlic', isFruit: false, id: 2 },
  { title: 'Apple', isFruit: true, id: 3 },
];

export default function ShoppingList() {
  const listItems = products.map(product =>
    <li
      key={product.id}
      style={{
        color: product.isFruit ? 'magenta' : 'darkgreen'
      }}
    >
      {product.title}
    </li>
  );

  return (
    <ul>{listItems}</ul>
  );
}
```

## Responding to events

You can respond to user actions by writing event handler functions inside your components:

```tsx
function MyButton() {
  function handleClick() {
    alert('You clicked me!');
  }

  return (
    <button onClick={handleClick}>
      Click me
    </button>
  );
}
```

Notice there are no parentheses in `onClick={handleClick}`. You pass the function down; React calls it when the user clicks.

## Updating the screen

To let a component remember information and update the screen, use **state**.

First, import `useState` from React:

```tsx
import { useState } from 'react';
```

Next, declare a state variable inside your component:

```tsx
function MyButton() {
  const [count, setCount] = useState(0);
  // ...
}
```

`useState` gives you two things: the current value (`count`) and a function to update it (`setCount`).

When the user clicks the button, call `setCount` with a new value:

```tsx
function MyButton() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
  }

  return (
    <button onClick={handleClick}>
      Clicked {count} times
    </button>
  );
}
```

Calling `setCount` tells React to re-render the component with the new count value.

Here are independent buttons that maintain their own state:

```tsx
import { useState } from 'react';

export default function MyApp() {
  return (
    <div>
      <h1>Counters that update separately</h1>
      <MyButton />
      <MyButton />
    </div>
  );
}

function MyButton() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
  }

  return (
    <button onClick={handleClick}>
      Clicked {count} times
    </button>
  );
}
```

```css
button {
  display: block;
  margin-bottom: 5px;
}
```

## Using Hooks

Functions starting with `use` are called **Hooks**. `useState` is a built-in Hook.

Hooks are strict: you can only call them at the top level of your components. If you need `useState` inside a condition or loop, create a new component.

## Sharing data between components

Sometimes, you want two components to share data and update together.

To share state between components, move the state **up** to their closest common parent component.

Here is how you pass shared state using **props**:

1. Move the state into the parent component (`MyApp`).
2. Pass the state and event handler down to child components as props.
3. Read the props in the child component (`MyButton`).

```tsx
import { useState } from 'react';

export default function MyApp() {
  const [count, setCount] = useState(0);

  function handleClick() {
    setCount(count + 1);
  }

  return (
    <div>
      <h1>Counters that update together</h1>
      <MyButton count={count} onClick={handleClick} />
      <MyButton count={count} onClick={handleClick} />
    </div>
  );
}

function MyButton({ count, onClick }) {
  return (
    <button onClick={onClick}>
      Clicked {count} times
    </button>
  );
}
```

```css
button {
  display: block;
  margin-bottom: 5px;
}
```

Moving state up to share it between components is called **lifting state up**.

## Next Steps

You now know the basics of writing React code! Check out the [Tutorial](/learn/tutorial-tic-tac-toe) to build your first mini-app.
