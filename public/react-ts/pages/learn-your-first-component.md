# Your First Component

> **In this page:**
> * Learn what a React component is.
> * Understand the role components play in an app.
> * Learn how to write your first React component.

> **Introduction:**
> Components are core concepts in React. They are the building blocks you use to create user interfaces (UI).

## What are components?

On the Web, HTML lets us build documents using built-in tags like `<h1>` and `<li>`:

```html
<article>
  <h1>My First Component</h1>
  <ol>
    <li>Components: UI Building Blocks</li>
    <li>Defining a Component</li>
    <li>Using a Component</li>
  </ol>
</article>
```

This markup shows an article, a heading, and a list. Combined with CSS for styles and JavaScript for interactivity, HTML tags make up every piece of UI on the Web.

React lets you combine markup, CSS, and JavaScript into custom **components**. Components are reusable UI pieces for your app. 

For example, the table of contents above can become a `<TableOfContents />` component. You can render it on every page. Under the hood, it still uses standard HTML tags like `<article>` and `<h1>`.

You can nest and combine components to build entire pages:

```tsx
<PageLayout>
  <NavigationHeader>
    <SearchBar />
    <Link to="/docs">Docs</Link>
  </NavigationHeader>
  <Sidebar />
  <PageContent>
    <TableOfContents />
    <DocumentationText />
  </PageContent>
</PageLayout>
```

As your project grows, you can reuse components you already wrote. This speeds up your development. You can also use thousands of open-source components from the React community, like Chakra UI or Material UI.

## Defining a component

Traditionally, web developers wrote HTML and added JavaScript for interactivity. React puts interactivity first. **A React component is a JavaScript function that returns markup.**

Here is what a component looks like:

```tsx
export default function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/MK3eW3Am.jpg"
      alt="Katherine Johnson"
    />
  );
}
```

```css
img { height: 200px; }
```

Building a component takes three steps:

### Step 1: Export the component

Use `export default` before your function. This is standard JavaScript. It lets other files import your component.

### Step 2: Define the function

Use `function Profile() { }` to create a JavaScript function named `Profile`.

> **Common Pitfall:**
> React components are regular JavaScript functions, but **their names must start with a capital letter**. If they start with a lowercase letter, they will not work!

### Step 3: Add markup

Your component returns markup, such as an `<img />` tag. This syntax is called **JSX**. It lets you write HTML-like markup inside JavaScript.

You can write short return statements on a single line:

```tsx
return <img src="https://react.dev/images/docs/scientists/MK3eW3As.jpg" alt="Katherine Johnson" />;
```

If your markup spans multiple lines after the `return` keyword, wrap it in parentheses:

```tsx
return (
  <div>
    <img src="https://react.dev/images/docs/scientists/MK3eW3As.jpg" alt="Katherine Johnson" />
  </div>
);
```

> **Common Pitfall:**
> Without parentheses, any code on the lines after `return` will be ignored because of JavaScript semicolon rules!

## Using a component

After defining your `Profile` component, you can nest it inside other components. For example, you can create a `Gallery` component that uses `Profile` multiple times:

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

### What the browser sees

Notice the casing difference:
* `<section>` is lowercase. React knows it is a standard HTML tag.
* `<Profile />` starts with an uppercase `P`. React knows it is your custom component.

When rendered, the browser sees standard HTML:

```html
<section>
  <h1>Amazing scientists</h1>
  <img src="https://react.dev/images/docs/scientists/MK3eW3As.jpg" alt="Katherine Johnson" />
  <img src="https://react.dev/images/docs/scientists/MK3eW3As.jpg" alt="Katherine Johnson" />
  <img src="https://react.dev/images/docs/scientists/MK3eW3As.jpg" alt="Katherine Johnson" />
</section>
```

### Nesting and organizing components

Because components are regular JavaScript functions, you can keep multiple components in one file. This is helpful for small or related components. If the file gets too large, you can move components to separate files.

When `Gallery` renders `Profile`, `Gallery` is the **parent component**, and `Profile` is the **child component**. You can define a component once and reuse it as many times as you like.

> **Common Pitfall:**
> You can render other components inside a component, but **never nest component definitions**:
> 
> ```tsx
> export default function Gallery() {
>   // 🔴 Never define a component inside another component!
>   function Profile() {
>     // ...
>   }
>   // ...
> }
> ```
> 
> This pattern is very slow and causes bugs. Always declare every component at the top level:
> 
> ```tsx
> export default function Gallery() {
>   // ...
> }
> 
> // ✅ Declare components at the top level
> function Profile() {
>   // ...
> }
> ```
> 
> Pass data from parent to child using props instead of nesting definitions.

> **Deep Dive: Components all the way down**
> 
> Your React app starts at a "root" component. Frameworks like Next.js or tools like CodeSandbox usually set this up automatically.
> 
> Most React apps use components for everything—from small buttons to sidebars and full pages. Frameworks can also generate initial HTML from your components so your app loads faster.

## Key Takeaways

* React lets you create **components**, which are reusable UI elements for your app.
* Every piece of UI in a React app is a component.
* React components are regular JavaScript functions, with two rules:
  1. Their names always start with a capital letter.
  2. They return JSX markup.

## Practice

### 1. Export the component

This code does not work because the root component is not exported:

```tsx
function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/lICfvbD.jpg"
      alt="Aklilu Lemma"
    />
  );
}
```

```css
img { height: 181px; }
```

**Solution:**

Add `export default` before the function:

```tsx
export default function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/lICfvbD.jpg"
      alt="Aklilu Lemma"
    />
  );
}
```

```css
img { height: 181px; }
```

### 2. Fix the return statement

Can you fix this `return` statement?

> **Hint:**
> If you get an "Unexpected token" error, make sure the semicolon is *after* the closing parenthesis, not inside `return ( )`.

```tsx
export default function Profile() {
  return
    <img src="https://react.dev/images/docs/scientists/jA8hHMpm.jpg" alt="Katsuko Saruhashi" />;
}
```

```css
img { height: 180px; }
```

**Solution:**

Put the return statement on one line:

```tsx
export default function Profile() {
  return <img src="https://react.dev/images/docs/scientists/jA8hHMpm.jpg" alt="Katsuko Saruhashi" />;
}
```

```css
img { height: 180px; }
```

Or wrap the JSX in parentheses right after `return`:

```tsx
export default function Profile() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/jA8hHMpm.jpg"
      alt="Katsuko Saruhashi"
    />
  );
}
```

```css
img { height: 180px; }
```

### 3. Spot the mistake

Can you find what is wrong with how `Profile` is declared and used?

```tsx
function profile() {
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
      <profile />
      <profile />
      <profile />
    </section>
  );
}
```

```css
img { margin: 0 10px 10px 0; height: 90px; }
```

**Solution:**

Component names must start with a capital letter. Change `function profile()` to `function Profile()`, and update `<profile />` to `<Profile />`:

```tsx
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
img { margin: 0 10px 10px 0; }
```

### 4. Your own component

Write a component from scratch. Return any markup you like, such as a `Congratulations` component that displays `<h1>Good job!</h1>`. Don't forget to export it!

```tsx
// Write your component below!
```

**Solution:**

```tsx
export default function Congratulations() {
  return (
    <h1>Good job!</h1>
  );
}
```
