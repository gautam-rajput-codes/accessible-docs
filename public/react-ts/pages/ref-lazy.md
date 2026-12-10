# lazy

> **In this page:**
> - Learn how to load component code only when it is needed using `lazy`.
> - Use `<Suspense>` to display a loading indicator while the code is downloading.
> - Avoid common mistakes like declaring lazy components inside other components.

`lazy` lets you defer loading a component's code until it is rendered for the first time.

```tsx
const SomeComponent = lazy(load);
```

---

## Reference

### `lazy(load)`

Call `lazy` outside your components to declare a lazy-loaded React component:

```tsx
import { lazy } from 'react';

const MarkdownPreview = lazy(() => import('./MarkdownPreview.js'));
```

#### Parameters

* `load`: A function that returns a [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) or another *thenable* (a Promise-like object with a `then` method). React will not call `load` until the first time you try to render the returned component. After React calls `load` for the first time, it waits for it to resolve. Then, it renders the resolved value's `.default` property as a React component. Both the returned Promise and its resolved value are cached, so React only calls `load` once. If the Promise rejects, React will throw the error so the nearest Error Boundary can handle it.

#### Returns

`lazy` returns a React component that you can render in your component tree. While the code is still loading, trying to render the component will suspend. Use [`<Suspense>`](/reference/react/Suspense) to show a loading indicator while it loads.

---

### `load` function

#### Parameters

`load` takes no parameters.

#### Returns

You must return a [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) or a thenable object. It needs to resolve to an object where the `.default` property is a valid React component type (such as a function component, [`memo`](/reference/react/memo) component, or [`forwardRef`](/reference/react/forwardRef) component).

---

## Usage

### Lazy-loading components with Suspense

Normally, you import components using a static import declaration:

```tsx
import MarkdownPreview from './MarkdownPreview.js';
```

To delay loading this component's code until it is rendered for the first time, use `lazy` and a dynamic import:

```tsx
import { lazy } from 'react';

const MarkdownPreview = lazy(() => import('./MarkdownPreview.js'));
```

This pattern relies on dynamic `import()`, which your bundler or framework must support. The imported component must be exported as a `default` export.

Because your component loads on demand, you must tell React what to display while it downloads. Wrap the lazy component (or any parent component) in a [`<Suspense>`](/reference/react/Suspense) boundary:

```tsx
<Suspense fallback={<Loading />}>
  <h2>Preview</h2>
  <MarkdownPreview />
</Suspense>
```

In this example, the code for `MarkdownPreview` does not load until you try to render it. If it has not loaded yet, the `<Loading />` component appears in its place.

Here is a full interactive example:

```tsx src/App.tsx
import { useState, Suspense, lazy } from 'react';
import Loading from './Loading.tsx';

const MarkdownPreview = lazy(() => delayForDemo(import('./MarkdownPreview.tsx')));

export default function MarkdownEditor() {
  const [showPreview, setShowPreview] = useState(false);
  const [markdown, setMarkdown] = useState('Hello, **world**!');
  return (
    <>
      <textarea value={markdown} onChange={e => setMarkdown(e.target.value)} />
      <label>
        <input type="checkbox" checked={showPreview} onChange={e => setShowPreview(e.target.checked)} />
        Show preview
      </label>
      <hr />
      {showPreview && (
        <Suspense fallback={<Loading />}>
          <h2>Preview</h2>
          <MarkdownPreview markdown={markdown} />
        </Suspense>
      )}
    </>
  );
}

// Add a fixed delay so you can see the loading state
function delayForDemo(promise: Promise<any>) {
  return new Promise(resolve => {
    setTimeout(resolve, 2000);
  }).then(() => promise);
}
```

```tsx src/Loading.tsx
export default function Loading() {
  return <p><i>Loading...</i></p>;
}
```

```tsx src/MarkdownPreview.tsx
import { Remarkable } from 'remarkable';

const md = new Remarkable();

export default function MarkdownPreview({ markdown }: { markdown: string }) {
  return (
    <div
      className="content"
      dangerouslySetInnerHTML={{__html: md.render(markdown)}}
    />
  );
}
```

```json package.json
{
  "dependencies": {
    "immer": "1.7.3",
    "react": "latest",
    "react-dom": "latest",
    "react-scripts": "latest",
    "remarkable": "2.0.1"
  }
}
```

```css
label {
  display: block;
}

input, textarea {
  margin-bottom: 10px;
}

body {
  min-height: 200px;
}
```

> **Note:** This demo includes an artificial delay. If you uncheck and recheck the checkbox, the preview is cached, so it appears instantly without a loading state.

---

## Troubleshooting

### My `lazy` component's state gets reset unexpectedly

Do not declare `lazy` components *inside* other components:

```tsx
import { lazy } from 'react';

function Editor() {
  // 🔴 Bad: This causes state to reset on every re-render
  const MarkdownPreview = lazy(() => import('./MarkdownPreview.tsx'));
  // ...
}
```

Instead, always declare lazy components at the top level of your file, outside of any components:

```tsx
import { lazy } from 'react';

// ✅ Good: Declare lazy components at the top level
const MarkdownPreview = lazy(() => import('./MarkdownPreview.tsx'));

function Editor() {
  // ...
}
```
