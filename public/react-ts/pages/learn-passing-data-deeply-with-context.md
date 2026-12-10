# Passing Data Deeply with Context

> **In this page:**
> - Learn what "prop drilling" is and why it happens.
> - Discover how to use React context to pass data to deeply nested components without props.
> - Explore when to use context and when to use alternative approaches like props or children.

Usually, you pass information from a parent component to a child component using props. But passing props can become repetitive and difficult to manage if you have to pass them through many components in the middle. 

*Context* lets a parent component make information available to any component below it—no matter how deep—without passing it explicitly through props.

## The Problem with Passing Props

Passing props is a great way to explicitly send data through your UI tree to the components that need it.

However, passing props can become inconvenient when you need to pass data deeply through many layers, or when many components need the same data. The common ancestor component might be far away from the components that need the data. Lifting state up that high can lead to a situation called **"prop drilling"**.

Wouldn't it be great if there were a way to "teleport" data to the components that need it without passing props through every intermediate component? With React's context feature, there is!

## Context: An Alternative to Passing Props

Context lets a parent component provide data to the entire component tree below it. 

To see how this works, let's look at an example. Consider a `Heading` component that accepts a `level` to determine its size:

```tsx
import Heading from './Heading.js';
import Section from './Section.js';

export default function Page() {
  return (
    <Section>
      <Heading level={1}>Title</Heading>
      <Heading level={2}>Heading</Heading>
      <Heading level={3}>Sub-heading</Heading>
      <Heading level={4}>Sub-sub-heading</Heading>
      <Heading level={5}>Sub-sub-sub-heading</Heading>
      <Heading level={6}>Sub-sub-sub-sub-heading</Heading>
    </Section>
  );
}
```

```tsx src/Section.js
export default function Section({ children }: { children: React.ReactNode }) {
  return (
    <section className="section">
      {children}
    </section>
  );
}
```

```tsx src/Heading.js
export default function Heading({ level, children }: { level: number; children: React.ReactNode }) {
  switch (level) {
    case 1:
      return <h1>{children}</h1>;
    case 2:
      return <h2>{children}</h2>;
    case 3:
      return <h3>{children}</h3>;
    case 4:
      return <h4>{children}</h4>;
    case 5:
      return <h5>{children}</h5>;
    case 6:
      return <h6>{children}</h6>;
    default:
      throw Error('Unknown level: ' + level);
  }
}
```

```css
.section {
  padding: 10px;
  margin: 5px;
  border-radius: 5px;
  border: 1px solid #aaa;
}
```

Suppose you want multiple headings within the same `Section` to automatically share the same size, so you don't have to pass the `level` prop to every single `<Heading>`. 

Instead of passing `level` to each heading, you want to pass it to the `<Section>` component:

```tsx
<Section level={3}>
  <Heading>About</Heading>
  <Heading>Photos</Heading>
  <Heading>Videos</Heading>
</Section>
```

How can the `<Heading>` component know the level of its closest `<Section>`? This requires a way for a child component to ask for data from an ancestor component above it in the tree. Props alone cannot do this. 

You can accomplish this using context in three steps:
1. **Create** a context (for example, `LevelContext`).
2. **Use** that context in the component that needs the data (`Heading`).
3. **Provide** that context from the component that holds the data (`Section`).

---

### Step 1: Create the Context

First, create the context and export it from a file so your components can import and use it:

```tsx src/LevelContext.ts
import { createContext } from 'react';

export const LevelContext = createContext<number>(1);
```

The argument to `createContext` is the **default value**. Here, `1` is the default heading level.

---

### Step 2: Use the Context

Import the `useContext` Hook from React and your context file into the component that needs the data (`Heading.tsx`):

```tsx
import { useContext } from 'react';
import { LevelContext } from './LevelContext.js';
```

Inside the `Heading` component, remove the `level` prop and read the value using `useContext(LevelContext)`:

```tsx
export default function Heading({ children }: { children: React.ReactNode }) {
  const level = useContext(LevelContext);
  // ...
}
```

`useContext` is a Hook. It tells React that the `Heading` component wants to read `LevelContext`.

---

### Step 3: Provide the Context

Now, update the `Section` component to accept a `level` prop and wrap its children with a context provider (`<LevelContext.Provider value={level}>` or `<LevelContext value={level}>`):

```tsx src/Section.ts
import { LevelContext } from './LevelContext.js';

export default function Section({ level, children }: { level: number; children: React.ReactNode }) {
  return (
    <section className="section">
      <LevelContext value={level}>
        {children}
      </LevelContext>
    </section>
  );
}
```

This tells React: *"If any component inside this `Section` asks for `LevelContext`, give them this `level` value."*

Here is how the complete working example looks together:

```tsx
import Heading from './Heading.js';
import Section from './Section.js';

export default function Page() {
  return (
    <Section level={1}>
      <Heading>Title</Heading>
      <Section level={2}>
        <Heading>Heading</Heading>
        <Heading>Heading</Heading>
        <Heading>Heading</Heading>
        <Section level={3}>
          <Heading>Sub-heading</Heading>
          <Heading>Sub-heading</Heading>
          <Heading>Sub-heading</Heading>
          <Section level={4}>
            <Heading>Sub-sub-heading</Heading>
            <Heading>Sub-sub-heading</Heading>
            <Heading>Sub-sub-heading</Heading>
          </Section>
        </Section>
      </Section>
    </Section>
  );
}
```

```tsx src/Section.tsx
import { LevelContext } from './LevelContext.js';

export default function Section({ level, children }: { level: number; children: React.ReactNode }) {
  return (
    <section className="section">
      <LevelContext value={level}>
        {children}
      </LevelContext>
    </section>
  );
}
```

```tsx src/Heading.tsx
import { useContext } from 'react';
import { LevelContext } from './LevelContext.js';

export default function Heading({ children }: { children: React.ReactNode }) {
  const level = useContext(LevelContext);
  switch (level) {
    case 1:
      return <h1>{children}</h1>;
    case 2:
      return <h2>{children}</h2>;
    case 3:
      return <h3>{children}</h3>;
    case 4:
      return <h4>{children}</h4>;
    case 5:
      return <h5>{children}</h5>;
    case 6:
      return <h6>{children}</h6>;
    default:
      throw Error('Unknown level: ' + level);
  }
}
```

```tsx src/LevelContext.ts
import { createContext } from 'react';

export const LevelContext = createContext<number>(1);
```

```css
.section {
  padding: 10px;
  margin: 5px;
  border-radius: 5px;
  border: 1px solid #aaa;
}
```

---

## Using and Providing Context from the Same Component

Currently, you still have to specify each section's `level` manually (1, then 2, then 3...). 

Since context lets you read information from an ancestor component, each `Section` can read the `level` from the `Section` above it and automatically pass `level + 1` down:

```tsx src/Section.tsx
import { useContext } from 'react';
import { LevelContext } from './LevelContext.js';

export default function Section({ children }: { children: React.ReactNode }) {
  const level = useContext(LevelContext);
  return (
    <section className="section">
      <LevelContext value={level + 1}>
        {children}
      </LevelContext>
    </section>
  );
}
```

With this change, you do not need to pass the `level` prop to `<Section>` or `<Heading>` at all:

```tsx
import Heading from './Heading.js';
import Section from './Section.js';

export default function Page() {
  return (
    <Section>
      <Heading>Title</Heading>
      <Section>
        <Heading>Heading</Heading>
        <Heading>Heading</Heading>
        <Heading>Heading</Heading>
        <Section>
          <Heading>Sub-heading</Heading>
          <Heading>Sub-heading</Heading>
          <Heading>Sub-heading</Heading>
          <Section>
            <Heading>Sub-sub-heading</Heading>
            <Heading>Sub-sub-heading</Heading>
            <Heading>Sub-sub-heading</Heading>
          </Section>
        </Section>
      </Section>
    </Section>
  );
}
```

> **Note:** Context lets you write components that adapt to their surroundings. They display themselves differently depending on where they are rendered in the tree.

---

## Context Passes Through Intermediate Components

You can place as many components as you like between the component that provides context and the component that uses it. This includes built-in HTML tags (`<div>`, `<section>`) and custom components.

Context works similarly to **CSS property inheritance**. In CSS, an element inherits text color from its parent unless overridden. In React, a child component reads context from the closest provider above it in the component tree.

---

## Before You Use Context

Context is very convenient, but it is easy to overuse. Just because you need to pass props several levels deep does not always mean you should use context.

Consider these alternatives first:
1. **Pass props normally:** If your app is straightforward, passing props through several layers makes the data flow explicit and easy to trace.
2. **Extract components and pass JSX as children:** If you pass data through many layers of intermediate components that don't use the data themselves, it often means you need to extract components. For example, instead of passing `posts` through a `<Layout posts={posts} />`, pass `children` so you can write `<Layout><Posts posts={posts} /></Layout>`.

---

## Common Use Cases for Context

- **Theming:** Allow users to switch between light and dark modes across the entire app.
- **Current User / Account:** Make the logged-in user's profile available to any component in the app.
- **Routing:** Let navigation links know whether they are currently active.
- **State Management:** Combine context with reducers to manage complex application state across distant components.

---

## Key Takeaways

- Context lets a parent component provide data to the entire component tree below it, no matter how deep.
- To use context:
  1. Create and export it using `export const MyContext = createContext(defaultValue)`.
  2. Provide it in a parent component using `<MyContext value={value}>`.
  3. Read it in any child component using `const value = useContext(MyContext)`.
- Context passes through all intermediate components automatically.
- Always consider passing props or passing JSX as `children` before reaching for context.

---

## Practice

### Replace Prop Drilling with Context

In this exercise, the checkbox state is held in the top-level `App` component, and `imageSize` is passed down through `List` and `Place` to `PlaceImage`. 

Remove the `imageSize` prop drilling by creating an `ImageSizeContext`, providing it in `App`, and reading it directly inside `PlaceImage`.

```tsx src/App.tsx
import { useState, useContext } from 'react';
import { places } from './data.js';
import { getImageUrl } from './utils.js';
import { ImageSizeContext } from './Context.js';

export default function App() {
  const [isLarge, setIsLarge] = useState(false);
  const imageSize = isLarge ? 150 : 100;
  return (
    <ImageSizeContext value={imageSize}>
      <label>
        <input
          type="checkbox"
          checked={isLarge}
          onChange={e => {
            setIsLarge(e.target.checked);
          }}
        />
        Use large images
      </label>
      <hr />
      <List />
    </ImageSizeContext>
  )
}

function List() {
  const listItems = places.map(place =>
    <li key={place.id}>
      <Place place={place} />
    </li>
  );
  return <ul>{listItems}</ul>;
}

function Place({ place }: { place: any }) {
  return (
    <>
      <PlaceImage place={place} />
      <p>
        <b>{place.name}</b>
        {': ' + place.description}
      </p>
    </>
  );
}

function PlaceImage({ place }: { place: any }) {
  const imageSize = useContext(ImageSizeContext);
  return (
    <img
      src={getImageUrl(place)}
      alt={place.name}
      width={imageSize}
      height={imageSize}
    />
  );
}
```

```tsx src/Context.ts
import { createContext } from 'react';

export const ImageSizeContext = createContext<number>(500);
```

```tsx src/data.ts
export const places = [{
  id: 0,
  name: 'Bo-Kaap in Cape Town, South Africa',
  description: 'The tradition of choosing bright colors for houses began in the late 20th century.',
  imageId: 'K9HVAGH'
}, {
  id: 1,
  name: 'Rainbow Village in Taichung, Taiwan',
  description: 'To save the houses from demolition, Huang Yung-Fu, a local resident, painted all 1,200 of them in 1924.',
  imageId: '9EAYZrt'
}, {
  id: 2,
  name: 'Macromural de Pachuca, Mexico',
  description: 'One of the largest murals in the world covering homes in a hillside neighborhood.',
  imageId: 'DgXHVwu'
}, {
  id: 3,
  name: 'Selarón Staircase in Rio de Janeiro, Brazil',
  description: 'This landmark was created by Jorge Selarón, a Chilean-born artist, as a "tribute to the Brazilian people."',
  imageId: 'aeO3rpI'
}, {
  id: 4,
  name: 'Burano, Italy',
  description: 'The houses are painted following a specific color system dating back to 16th century.',
  imageId: 'kxsph5C'
}, {
  id: 5,
  name: 'Chefchaouen, Marocco',
  description: 'There are a few theories on why the houses are painted blue, including that the color repels mosquitos or that it symbolizes sky and heaven.',
  imageId: 'rTqKo46'
}, {
  id: 6,
  name: 'Gamcheon Culture Village in Busan, South Korea',
  description: 'In 2009, the village was converted into a cultural hub by painting the houses and featuring exhibitions and art installations.',
  imageId: 'ZfQOOzf'
}];
```

```tsx src/utils.ts
export function getImageUrl(place: { imageId: string }) {
  return (
    'https://react.dev/images/docs/scientists/' +
    place.imageId +
    'l.jpg'
  );
}
```

```css
ul { list-style-type: none; padding: 0px 10px; }
li {
  margin-bottom: 10px;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 20px;
  align-items: center;
}
```
