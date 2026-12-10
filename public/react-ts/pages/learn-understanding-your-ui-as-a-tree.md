# Understanding Your UI as a Tree

> **In this page:**
> - How React views your component structures using trees
> - What a render tree is and why it matters
> - What a module dependency tree is and why it matters

Your React app grows as you nest many components inside one another. How does React keep track of this structure? 

React, like many other UI libraries, models your user interface (UI) as a **tree**. Thinking of your app as a tree helps you understand how components relate to each other. This knowledge makes it easier to debug performance and manage state later.

## Your UI as a Tree

Trees show relationships between items. UIs are often built using tree structures. For example, web browsers use trees to model HTML (the [DOM](https://developer.mozilla.org/docs/Web/API/Document_Object_Model/Introduction)) and CSS (the [CSSOM](https://developer.mozilla.org/docs/Web/API/CSS_Object_Model)). Mobile apps also use trees to show their view layouts.

> **Note:**
> React creates a UI tree from your components. It then uses this UI tree to render the elements to the DOM.

Like browsers and mobile platforms, React uses tree structures to manage the relationships between components. These trees help you see how data flows through your app, and how to make your app faster and smaller.

## The Render Tree

A key feature of components is **composition**—putting components together inside other components. As you [nest components](/learn/your-first-component#nesting-and-organizing-components), you create parent and child relationships. A parent component contains children, and each child can be a parent to other components below it.

When React renders your app, it organizes these relationships into a tree called the **render tree**.

Here is an example React app that shows inspirational quotes:

```tsx src/App.tsx
import FancyText from './FancyText';
import InspirationGenerator from './InspirationGenerator';
import Copyright from './Copyright';

export default function App() {
  return (
    <>
      <FancyText title text="Get Inspired App" />
      <InspirationGenerator>
        <Copyright year={2004} />
      </InspirationGenerator>
    </>
  );
}
```

```tsx src/FancyText.tsx
type FancyTextProps = {
  title?: boolean;
  text: string;
};

export default function FancyText({ title, text }: FancyTextProps) {
  return title
    ? <h1 className="fancy title">{text}</h1>
    : <h3 className="fancy cursive">{text}</h3>;
}
```

```tsx src/InspirationGenerator.tsx
import * as React from 'react';
import quotes from './quotes';
import FancyText from './FancyText';

type InspirationGeneratorProps = {
  children?: React.ReactNode;
};

export default function InspirationGenerator({ children }: InspirationGeneratorProps) {
  const [index, setIndex] = React.useState(0);
  const quote = quotes[index];
  const next = () => setIndex((index + 1) % quotes.length);

  return (
    <>
      <p>Your inspirational quote is:</p>
      <FancyText text={quote} />
      <button onClick={next}>Inspire me again</button>
      {children}
    </>
  );
}
```

```tsx src/Copyright.tsx
type CopyrightProps = {
  year: number;
};

export default function Copyright({ year }: CopyrightProps) {
  return <p className="small">©️ {year}</p>;
}
```

```ts src/quotes.ts
export default [
  "Don’t let yesterday take up too much of today.” — Will Rogers",
  "Ambition is putting a ladder against the sky.",
  "A joy that's shared is a joy made double.",
];
```

```css
.fancy {
  font-family: 'Georgia';
}
.title {
  color: #007AA3;
  text-decoration: underline;
}
.cursive {
  font-style: italic;
}
.small {
  font-size: 10px;
}
```

React builds a **render tree** out of these rendered components. 

The tree consists of **nodes**, where each node represents a component (like `App`, `FancyText`, or `Copyright`). 

The topmost node in the render tree is the [root component](/learn/importing-and-exporting-components#the-root-component-file) of the app. In this example, `App` is the root component because it is the very first component React renders. Arrows in the tree point from a parent component to its child component.

> **Deep Dive:**
> #### Where are the HTML tags in the render tree?
> Notice that the render tree does not show standard HTML tags (like `<h1>` or `<p>`). This is because the render tree contains **only** React [components](/learn/your-first-component#components-ui-building-blocks).
> 
> React is platform agnostic (independent of any platform). On websites, React renders HTML markup. But React can also render to mobile or desktop platforms using different UI primitives, such as [UIView](https://developer.apple.com/documentation/uikit/uiview) or [FrameworkElement](https://learn.microsoft.com/en-us/dotnet/api/system.windows.frameworkelement?view=windowsdesktop-7.0). 
> 
> Because platform UI primitives are separate from React, render trees remain useful no matter what platform your app runs on.

A render tree represents a single render pass of your application. When you use [conditional rendering](/learn/conditional-rendering), a parent component may render different children depending on current data or state.

Let's update the app to conditionally render either a text quote or a color box:

```tsx src/App.tsx
import FancyText from './FancyText';
import InspirationGenerator from './InspirationGenerator';
import Copyright from './Copyright';

export default function App() {
  return (
    <>
      <FancyText title text="Get Inspired App" />
      <InspirationGenerator>
        <Copyright year={2004} />
      </InspirationGenerator>
    </>
  );
}
```

```tsx src/FancyText.tsx
type FancyTextProps = {
  title?: boolean;
  text: string;
};

export default function FancyText({ title, text }: FancyTextProps) {
  return title
    ? <h1 className="fancy title">{text}</h1>
    : <h3 className="fancy cursive">{text}</h3>;
}
```

```tsx src/Color.tsx
type ColorProps = {
  value: string;
};

export default function Color({ value }: ColorProps) {
  return <div className="colorbox" style={{ backgroundColor: value }} />;
}
```

```tsx src/InspirationGenerator.tsx
import * as React from 'react';
import inspirations from './inspirations';
import FancyText from './FancyText';
import Color from './Color';

type InspirationGeneratorProps = {
  children?: React.ReactNode;
};

export default function InspirationGenerator({ children }: InspirationGeneratorProps) {
  const [index, setIndex] = React.useState(0);
  const inspiration = inspirations[index];
  const next = () => setIndex((index + 1) % inspirations.length);

  return (
    <>
      <p>Your inspirational {inspiration.type} is:</p>
      {inspiration.type === 'quote'
        ? <FancyText text={inspiration.value} />
        : <Color value={inspiration.value} />}

      <button onClick={next}>Inspire me again</button>
      {children}
    </>
  );
}
```

```tsx src/Copyright.tsx
type CopyrightProps = {
  year: number;
};

export default function Copyright({ year }: CopyrightProps) {
  return <p className="small">©️ {year}</p>;
}
```

```ts src/inspirations.ts
export default [
  { type: 'quote', value: "Don’t let yesterday take up too much of today.” — Will Rogers" },
  { type: 'color', value: "#B73636" },
  { type: 'quote', value: "Ambition is putting a ladder against the sky." },
  { type: 'color', value: "#256266" },
  { type: 'quote', value: "A joy that's shared is a joy made double." },
  { type: 'color', value: "#F9F2B4" },
];
```

```css
.fancy {
  font-family: 'Georgia';
}
.title {
  color: #007AA3;
  text-decoration: underline;
}
.cursive {
  font-style: italic;
}
.small {
  font-size: 10px;
}
.colorbox {
  height: 100px;
  width: 100px;
  margin: 8px;
}
```

Because of conditional rendering, the render tree can change across different renders. Depending on `inspiration.type`, React renders either `<FancyText>` or `<Color>`.

Even though render trees change over time, they help us identify two important groups of components:
- **Top-level components:** Components nearest to the root component. They affect the performance of all components beneath them and often contain complex logic.
- **Leaf components:** Components near the bottom with no children. They often re-render frequently.

Recognizing these component categories helps you understand data flow and optimize your app's performance.

## The Module Dependency Tree

Another relationship you can model with a tree is your app's **module dependencies**. As you [split your components](/learn/importing-and-exporting-components#exporting-and-importing-a-component) and logic into separate files, you create [JavaScript modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules) where you export components, functions, or constants.

In a module dependency tree, each node represents a module file, and each branch represents an `import` statement.

Using our Inspirations app, we can build a module dependency tree (or **dependency tree** for short):

- The root node is the entrypoint file (usually the file containing the root component).
- Comparing this tree to the render tree reveals some differences:
  - Dependency tree nodes represent **modules (files)**, not components.
  - Non-component files (like `inspirations.ts`) appear in the dependency tree. Render trees only include components.
  - `Copyright.tsx` is imported by `App.tsx` directly in code, but in the render tree, `Copyright` appears as a child of `InspirationGenerator` because `InspirationGenerator` receives it via [children props](/learn/passing-props-to-a-component#passing-jsx-as-children).

Dependency trees help you see which files are necessary to run your app. When you build your app for production, a tool called a [bundler](https://developer.mozilla.org/en-US/docs/Learn/Tools_and_testing/Understanding_client-side_tools/Overview#the_modern_tooling_ecosystem) uses the dependency tree to bundle all required JavaScript files together for the browser.

As apps grow, bundle sizes can grow too. Large bundles take longer to download and run, delaying how fast your UI appears. Checking your app's dependency tree helps you find and fix bundle size issues.

## Key Takeaways

- Trees represent relationships between items and are commonly used to model UIs.
- **Render trees** show the nested relationships between React components during a single render pass.
- Conditional rendering and changing props mean render trees can change across different renders.
- Render trees help you identify top-level components (which impact overall performance) and leaf components (which re-render often).
- **Dependency trees** show the module import relationships in your app.
- Build tools use dependency trees to bundle your app's code for production.
- Dependency trees help you debug large bundle sizes and optimize app performance.
