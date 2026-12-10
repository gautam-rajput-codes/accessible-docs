# Importing and Exporting Components

> **In this page:**
> * Learn what a root component file is.
> * Learn how to import and export components using default and named exports.
> * Learn how to split components into multiple files.

The true power of React components is reusability. You can build components out of smaller pieces. 

As your app grows, nesting many components in one file makes it hard to read. Splitting them into separate files keeps your project organized and lets you reuse components easily.

## The root component file

In [Your First Component](/learn/your-first-component), you built a `Profile` component and a `Gallery` component that renders it:

```tsx src/App.tsx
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

These components currently live in a **root component file**. In this example, it is named `App.tsx`. 

Depending on your project setup, your root component might be in another file. For example, if you use a framework with file-based routing like Next.js, your root component varies per page.

## Exporting and importing a component

Suppose you want to change your landing page or reuse these profiles elsewhere. You should move `Gallery` and `Profile` out of the root component file. 

You can move a component in three simple steps:

1. **Make** a new file for the components.
2. **Export** the component function from that file (using default or named exports).
3. **Import** it into the file where you need to use it.

Here, both `Gallery` and `Profile` are moved from `App.tsx` into a new file called `Gallery.tsx`. Now, `App.tsx` imports `Gallery`:

```tsx src/App.tsx
import Gallery from './Gallery.tsx';

export default function App() {
  return (
    <Gallery />
  );
}
```

```tsx src/Gallery.tsx
function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/QIrZWGIs.jpg"
      alt="Alan L. Hart"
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

Notice how the code is now split across two files:

1. `Gallery.tsx`:
   - Defines the `Profile` component, which stays inside this file and is not exported.
   - Exports the `Gallery` component as a **default export**.
2. `App.tsx`:
   - Imports `Gallery` as a **default import** from `Gallery.tsx`.
   - Exports the root `App` component as a **default export**.

> **Note:**
> You may sometimes see imports without the file extension:
> 
> ```tsx
> import Gallery from './Gallery';
> ```
> 
> Both `'./Gallery.tsx'` and `'./Gallery'` work with React.

> **Deep Dive:**
> #### Default vs named exports
> 
> JavaScript has two ways to export values: **default exports** and **named exports**. 
> 
> * A file can have **only one** default export.
> * A file can have **as many** named exports as you like.
> 
> How you export a value determines how you must import it. Mixing them up causes an error.
> 
> | Syntax | Export statement | Import statement |
> |---|---|---|
> | Default | `export default function Button() {}` | `import Button from './Button.tsx';` |
> | Named | `export function Button() {}` | `import { Button } from './Button.tsx';` |
> 
> When using a **default import**, you can name the imported item anything you like (for example, `import MyButton from './Button.tsx'`). 
> 
> With **named imports**, the name must match exactly. That is why they are called named imports!
> 
> Generally, use **default exports** when a file exports only one component. Use **named exports** when a file exports multiple components or values. Always give your functions clear names. Avoid anonymous functions like `export default () => {}`, as they make debugging difficult.

## Exporting and importing multiple components from the same file

What if you want to display just one `Profile` instead of an entire gallery? You can export `Profile` as well. 

Because `Gallery.tsx` already has a default export, you cannot add a second default export. Instead, you use a **named export**.

> **Note:**
> To keep code simple, some teams choose to use only one export style (either all default or all named) across their project.

First, **export** `Profile` from `Gallery.tsx` using a named export (leave out the `default` keyword):

```tsx
export function Profile() {
  // ...
}
```

Next, **import** `Profile` into `App.tsx` using curly braces for the named import:

```tsx
import { Profile } from './Gallery.tsx';
```

Finally, **render** `<Profile />` in your `App` component:

```tsx
export default function App() {
  return <Profile />;
}
```

Now `Gallery.tsx` has both a default export (`Gallery`) and a named export (`Profile`). `App.tsx` imports both:

```tsx src/App.tsx
import Gallery from './Gallery.tsx';
import { Profile } from './Gallery.tsx';

export default function App() {
  return (
    <Profile />
  );
}
```

```tsx src/Gallery.tsx
export function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/QIrZWGIs.jpg"
      alt="Alan L. Hart"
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

## Key Takeaways

On this page you learned:
* What a root component file is.
* How to import and export components.
* The difference between default and named exports and imports.
* How to export and import multiple components from a single file.

## Practice

### Split the components further

Currently, `Gallery.tsx` exports both `Profile` and `Gallery`, which can be confusing.

Move the `Profile` component into its own file named `Profile.tsx`. Then, update the `App` component to render both `<Profile />` and `<Gallery />` one after another.

You can use either default or named exports, but make sure your import and export statements match:

| Syntax | Export statement | Import statement |
|---|---|---|
| Default | `export default function Button() {}` | `import Button from './Button.tsx';` |
| Named | `export function Button() {}` | `import { Button } from './Button.tsx';` |

> **Hint:**
> Remember to import `Profile` inside `Gallery.tsx` as well, since `Gallery` still uses `Profile`.

```tsx src/App.tsx
import Gallery from './Gallery.tsx';
import { Profile } from './Gallery.tsx';

export default function App() {
  return (
    <div>
      <Profile />
    </div>
  );
}
```

```tsx src/Gallery.tsx
// Move Profile to Profile.tsx!
export function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/QIrZWGIs.jpg"
      alt="Alan L. Hart"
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

```tsx src/Profile.tsx
```

```css
img { margin: 0 10px 10px 0; height: 90px; }
```

### Solution

Here is the solution using **named exports**:

```tsx src/App.tsx
import Gallery from './Gallery.tsx';
import { Profile } from './Profile.tsx';

export default function App() {
  return (
    <div>
      <Profile />
      <Gallery />
    </div>
  );
}
```

```tsx src/Gallery.tsx
import { Profile } from './Profile.tsx';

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

```tsx src/Profile.tsx
export function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/QIrZWGIs.jpg"
      alt="Alan L. Hart"
    />
  );
}
```

```css
img { margin: 0 10px 10px 0; height: 90px; }
```

Here is the solution using **default exports**:

```tsx src/App.tsx
import Gallery from './Gallery.tsx';
import Profile from './Profile.tsx';

export default function App() {
  return (
    <div>
      <Profile />
      <Gallery />
    </div>
  );
}
```

```tsx src/Gallery.tsx
import Profile from './Profile.tsx';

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

```tsx src/Profile.tsx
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
img { margin: 0 10px 10px 0; height: 90px; }
```
