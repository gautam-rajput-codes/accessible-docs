# Writing Markup with JSX

> **In this page:**
> - Why React combines component logic and markup.
> - The main rules of JSX compared to HTML.
> - How to convert standard HTML into valid JSX.

*JSX* is a syntax extension for JavaScript. It lets you write HTML-like markup inside your JavaScript or TypeScript files. 

Most React developers prefer JSX because it is concise, and almost all React codebases use it.

## Why React Mixes Markup and Logic

The Web has traditionally kept HTML, CSS, and JavaScript in separate files. Content was in HTML, design in CSS, and logic in JavaScript.

As web apps became more interactive, JavaScript started controlling the HTML. 

Because of this, **in React, rendering logic and markup live together in the same place: inside components.**

Keeping a button's logic and markup together ensures they stay in sync whenever you make changes. Meanwhile, unrelated parts remain separate, making your code safer to update.

Each React component is a JavaScript function that returns markup. React uses JSX to represent that markup. JSX looks like HTML, but it is stricter and supports dynamic values.

> **Note:** JSX and React are two separate things. You can use them independently, but they are designed to work together. JSX is a syntax extension, while React is a JavaScript library.

## Converting HTML to JSX

Suppose you have valid HTML like this:

```html
<h1>Hedy Lamarr's Todos</h1>
<img
  src="https://react.dev/images/docs/scientists/yXOvdOSs.jpg"
  alt="Hedy Lamarr"
  class="photo"
>
<ul>
    <li>Invent new traffic lights
    <li>Rehearse a movie scene
    <li>Improve the spectrum technology
</ul>
```

You might want to put it inside your component:

```tsx
export default function TodoList() {
  return (
    // ???
  )
}
```

If you copy and paste the HTML directly, it will not work:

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
      <li>Improve the spectrum technology
    </ul>
  );
}
```

```css
img { height: 90px }
```

JSX is stricter and has a few rules compared to HTML. React's on-screen error messages will help you find and fix these issues.

## The Rules of JSX

### 1. Return a Single Root Element

To return multiple elements from a component, you must wrap them inside a single parent tag.

For example, you can use a `<div>`:

```tsx
<div>
  <h1>Hedy Lamarr's Todos</h1>
  <img
    src="https://react.dev/images/docs/scientists/yXOvdOSs.jpg"
    alt="Hedy Lamarr"
    class="photo"
  >
  <ul>
    ...
  </ul>
</div>
```

If you do not want to add an extra `<div>` to your markup, you can use an empty fragment tag (`<>` and `</>`):

```tsx
<>
  <h1>Hedy Lamarr's Todos</h1>
  <img
    src="https://react.dev/images/docs/scientists/yXOvdOSs.jpg"
    alt="Hedy Lamarr"
    class="photo"
  >
  <ul>
    ...
  </ul>
</>
```

This empty tag is called a **Fragment**. Fragments let you group elements without leaving any extra nodes in the browser DOM.

> **Deep Dive:** Why do multiple JSX tags need to be wrapped?
> 
> JSX looks like HTML, but under the hood it compiles into plain JavaScript objects. A JavaScript function cannot return multiple objects unless they are wrapped in an array or a single parent element.

### 2. Close All Tags

JSX requires all tags to be explicitly closed. 
- Self-closing tags like `<img>` must become `<img />`.
- Wrapping tags like `<li>` must have a closing tag `</li>`.

Here is how Hedy Lamarr's image and list items look when properly closed:

```tsx
<>
  <img
    src="https://react.dev/images/docs/scientists/yXOvdOSs.jpg"
    alt="Hedy Lamarr"
    class="photo"
   />
  <ul>
    <li>Invent new traffic lights</li>
    <li>Rehearse a movie scene</li>
    <li>Improve the spectrum technology</li>
  </ul>
</>
```

### 3. Use camelCase for Most Attributes

JSX turns into JavaScript, and attributes become keys of JavaScript objects. 

Because JavaScript variable names cannot contain dashes or reserved words (like `class`), many HTML and SVG attributes use `camelCase` in React:
- Use `strokeWidth` instead of `stroke-width`.
- Use `className` instead of `class`.

```tsx
<img
  src="https://react.dev/images/docs/scientists/yXOvdOSs.jpg"
  alt="Hedy Lamarr"
  className="photo"
/>
```

If you make a mistake, React will print a helpful message in your browser console.

> **Common Pitfall:** For historical reasons, `aria-*` and `data-*` attributes are written with dashes just like in regular HTML.

### Pro-Tip: Use a JSX Converter

Converting attributes manually can be tedious. We recommend using an online converter to translate your existing HTML and SVG into valid JSX. 

Here is the final correct result:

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
        <li>Improve the spectrum technology</li>
      </ul>
    </>
  );
}
```

```css
img { height: 90px }
```

## Key Takeaways

Now you know why JSX exists and how to use it in components:
- React components group rendering logic and markup together because they are closely related.
- JSX is similar to HTML but follows stricter rules. You can use an online converter if needed.
- React error messages will guide you toward fixing any markup mistakes.

## Practice

### Convert Some HTML to JSX

This HTML was pasted into a component, but it is not valid JSX. Fix it:

```tsx
export default function Bio() {
  return (
    <div class="intro">
      <h1>Welcome to my website!</h1>
    </div>
    <p class="summary">
      You can find my thoughts here.
      <br><br>
      <b>And <i>pictures</b></i> of scientists!
    </p>
  );
}
```

```css
.intro {
  background-image: linear-gradient(to left, violet, indigo, blue, green, yellow, orange, red);
  background-clip: text;
  color: transparent;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.summary {
  padding: 20px;
  border: 10px solid gold;
}
```

#### Solution

```tsx
export default function Bio() {
  return (
    <div>
      <div className="intro">
        <h1>Welcome to my website!</h1>
      </div>
      <p className="summary">
        You can find my thoughts here.
        <br /><br />
        <b>And <i>pictures</i></b> of scientists!
      </p>
    </div>
  );
}
```

```css
.intro {
  background-image: linear-gradient(to left, violet, indigo, blue, green, yellow, orange, red);
  background-clip: text;
  color: transparent;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.summary {
  padding: 20px;
  border: 10px solid gold;
}
```
