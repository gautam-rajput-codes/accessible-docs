# Render and Commit

> **In this page:**
> * What rendering means in React and TypeScript
> * When and why React triggers and renders a component
> * The three steps of displaying a component on screen: Trigger, Render, and Commit

Before your components appear on screen, React must render them. Understanding how this process works helps you understand your code and explain its behavior.

Think of components as cooks in a kitchen. They take ingredients and assemble tasty dishes. In this setup, React is the waiter. React takes orders from customers and brings them their food. 

This process of showing UI has three steps:
1. **Triggering** a render (telling the kitchen an order is placed)
2. **Rendering** the component (preparing the food in the kitchen)
3. **Committing** to the DOM (placing the finished dish on the table)

## Step 1: Trigger a render

A component renders for two main reasons:
1. It is the component's **initial render** when the app starts.
2. The component's (or one of its parent component's) **state has been updated**.

### Initial render

When your app first starts, you trigger the initial render. You do this by calling `createRoot` with a DOM node, and then calling `render` with your root component:

```tsx
import Image from './Image.tsx';
import { createRoot } from 'react-dom/client';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<Image />);
}
```

```tsx
export default function Image() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/ZF6s192.jpg"
      alt="Floralis Genérica by Eduardo Catalano: a gigantic metallic flower sculpture with reflective petals"
    />
  );
}
```

### Re-renders when state updates

After the initial render, you can trigger more renders by updating state using a state setter function. Updating state tells React that the component's data has changed, so React queues a new render automatically.

## Step 2: React renders your components

When you trigger a render, React calls your component functions to figure out what should appear on screen. **Rendering is React calling your components.**

* **On the initial render**, React calls the root component.
* **On later renders**, React calls the component function whose state update triggered the render.

This process is recursive. If your component returns another component inside its JSX, React renders that next component immediately after. If that inner component returns something else, React renders it too. The process continues until there are no nested components left, and React knows every piece of UI needed.

Here is an example where React calls `Gallery` and `Image`:

```tsx
export default function Gallery() {
  return (
    <section>
      <h1>Inspiring Sculptures</h1>
      <Image />
      <Image />
      <Image />
    </section>
  );
}

function Image() {
  return (
    <img
      src="https://react.dev/images/docs/scientists/ZF6s192.jpg"
      alt="Floralis Genérica by Eduardo Catalano: a gigantic metallic flower sculpture with reflective petals"
    />
  );
}
```

```tsx
import Gallery from './Gallery.tsx';
import { createRoot } from 'react-dom/client';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<Gallery />);
}
```

* **During the initial render**, React creates the DOM nodes for `<section>`, `<h1>`, and the three `<img>` tags.
* **During a re-render**, React calculates which parts of your JSX have changed compared to the previous render. It saves this information for the next step: the commit phase.

> **Common Pitfall:**
> Component rendering must always be a pure calculation:
> * **Same inputs, same output.** Given the same props and state, a component should always return the exact same JSX.
> * **Minds its own business.** Rendering should never change existing variables or objects outside of itself.
> 
> Breaking these rules leads to confusing bugs. React includes a Strict Mode that calls your component functions twice during development to help catch impure code.

> **Deep Dive:**
> #### Optimizing performance
> By default, when a parent component re-renders, React re-renders all of its nested children. If your app is fast, this is fine. If performance slows down on large trees, React provides ways to skip unnecessary re-renders. Do not optimize early unless you notice slowdowns.

## Step 3: React commits changes to the DOM

After rendering your components, React updates the DOM to match the latest render result.

* **For the initial render**, React uses the `appendChild()` DOM API to put all created DOM nodes onto the screen.
* **For re-renders**, React applies only the minimal changes needed so the DOM matches the latest render output.

**React only changes DOM nodes if something changed between renders.** For example, if a component re-renders every second with a new time prop, but also contains an `<input>` field where you typed text, your typed text remains safe:

```tsx
type ClockProps = {
  time: string;
};

export default function Clock({ time }: ClockProps) {
  return (
    <>
      <h1>{time}</h1>
      <input />
    </>
  );
}
```

This works because React sees that the `<input>` element is in the exact same place in the JSX as before. React leaves the input element alone, so your typed text does not disappear.

## Epilogue: Browser paint

After React finishes updating the DOM, the browser updates the screen to show the changes. This step is called a "browser paint".

## Key Takeaways

* Every screen update in a React app happens in three steps: **Trigger**, **Render**, and **Commit**.
* A render is React calling your component functions to calculate what the UI should look like.
* React only updates the DOM if there is a real difference between the render output and what is currently on screen.
