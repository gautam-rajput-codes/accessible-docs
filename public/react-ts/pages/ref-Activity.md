# <Activity>

> **In this page:**
> - Learn how to use `<Activity>` to hide and show UI components without losing their internal state or DOM.
> - Discover how pre-rendering with Activity improves performance and loading times.
> - Learn how to handle cleanup for side effects like `<video>` or `<audio>` elements when components are hidden.

`<Activity>` lets you hide and restore the user interface (UI) and internal state of its child components.

```tsx
<Activity mode={visibility}>
  <Sidebar />
</Activity>
```

---

## Reference

### `<Activity>`

You can use Activity to hide parts of your application:

```tsx
<Activity mode={isShowingSidebar ? "visible" : "hidden"}>
  <Sidebar />
</Activity>
```

When an Activity boundary is **hidden**, React visually hides its children using the `display: "none"` CSS property. React also destroys their Effects and cleans up active subscriptions. 

While hidden, children still re-render when they receive new props. However, they do so at a lower priority than visible content.

When the boundary becomes **visible** again, React reveals the children, restores their previous state, and re-creates their Effects.

Activity acts as a mechanism for background activity. Instead of destroying content that may become visible again, Activity preserves the UI and internal state while preventing unwanted side effects in the background.

#### Props

* `children`: The UI elements you want to show and hide.
* `mode`: A string value of either `'visible'` or `'hidden'`. If you omit this prop, it defaults to `'visible'`.

#### Caveats

- If an Activity renders inside a ViewTransition and becomes visible during a transition update, it triggers the enter animation. If it becomes hidden, it triggers the exit animation.
- A hidden Activity that only returns text will not render anything in the DOM because there is no corresponding DOM element for visibility changes. For example, `<Activity mode="hidden"><ComponentThatJustReturnsText /></Activity>` produces no DOM output.

---

## Usage

### Restoring the state of hidden components

Normally, when you want to show or hide a component conditionally, you mount or unmount it:

```tsx
{isShowingSidebar && (
  <Sidebar />
)}
```

Unmounting a component destroys its internal state. 

When you use an Activity boundary instead, React saves the component state for later:

```tsx
<Activity mode={isShowingSidebar ? "visible" : "hidden"}>
  <Sidebar />
</Activity>
```

This lets you hide components and restore them in their exact previous state.

Here is an example sidebar with an expandable section. Try expanding the Overview section, then toggle the sidebar closed and open:

```tsx filename="App.tsx"
import { useState } from 'react';
import Sidebar from './Sidebar.tsx';

export default function App() {
  const [isShowingSidebar, setIsShowingSidebar] = useState(true);

  return (
    <>
      {isShowingSidebar && (
        <Sidebar />
      )}

      <main>
        <button onClick={() => setIsShowingSidebar(!isShowingSidebar)}>
          Toggle sidebar
        </button>
        <h1>Main content</h1>
      </main>
    </>
  );
}
```

```tsx filename="Sidebar.tsx"
import { useState } from 'react';

export default function Sidebar() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <nav>
      <button onClick={() => setIsExpanded(!isExpanded)}>
        Overview
        <span className={`indicator ${isExpanded ? 'down' : 'right'}`}>
          &#9650;
        </span>
      </button>

      {isExpanded && (
        <ul>
          <li>Section 1</li>
          <li>Section 2</li>
          <li>Section 3</li>
        </ul>
      )}
    </nav>
  );
}
```

```css filename="styles.css"
body { height: 275px; margin: 0; }
#root {
  display: flex;
  gap: 10px;
  height: 100%;
}
nav {
  padding: 10px;
  background: #eee;
  font-size: 14px;
  height: 100%;
}
main {
  padding: 10px;
}
p {
  margin: 0;
}
h1 {
  margin-top: 10px;
}
.indicator {
  margin-left: 4px;
  display: inline-block;
  rotate: 90deg;
}
.indicator.down {
  rotate: 180deg;
}
```

Because the sidebar unmounts when `isShowingSidebar` is false, its state is lost. 

We can fix this by replacing conditional rendering with an Activity boundary:

```tsx
<Activity mode={isShowingSidebar ? 'visible' : 'hidden'}>
  <Sidebar />
</Activity>
```

Here is the updated code with state preservation:

```tsx filename="App.tsx"
import { Activity, useState } from 'react';
import Sidebar from './Sidebar.tsx';

export default function App() {
  const [isShowingSidebar, setIsShowingSidebar] = useState(true);

  return (
    <>
      <Activity mode={isShowingSidebar ? 'visible' : 'hidden'}>
        <Sidebar />
      </Activity>

      <main>
        <button onClick={() => setIsShowingSidebar(!isShowingSidebar)}>
          Toggle sidebar
        </button>
        <h1>Main content</h1>
      </main>
    </>
  );
}
```

```tsx filename="Sidebar.tsx"
import { useState } from 'react';

export default function Sidebar() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <nav>
      <button onClick={() => setIsExpanded(!isExpanded)}>
        Overview
        <span className={`indicator ${isExpanded ? 'down' : 'right'}`}>
          &#9650;
        </span>
      </button>

      {isExpanded && (
        <ul>
          <li>Section 1</li>
          <li>Section 2</li>
          <li>Section 3</li>
        </ul>
      )}
    </nav>
  );
}
```

---

### Restoring the DOM of hidden components

Activity boundaries hide children using `display: none`. This preserves the DOM nodes of hidden components. This is helpful for keeping user input (like form text) intact when switching tabs.

In this example, typing in the Contact tab's text area and switching to Home loses your draft:

```tsx filename="App.tsx"
import { useState } from 'react';
import TabButton from './TabButton.tsx';
import Home from './Home.tsx';
import Contact from './Contact.tsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('contact');

  return (
    <>
      <TabButton
        isActive={activeTab === 'home'}
        onClick={() => setActiveTab('home')}
      >
        Home
      </TabButton>
      <TabButton
        isActive={activeTab === 'contact'}
        onClick={() => setActiveTab('contact')}
      >
        Contact
      </TabButton>

      <hr />

      {activeTab === 'home' && <Home />}
      {activeTab === 'contact' && <Contact />}
    </>
  );
}
```

```tsx filename="TabButton.tsx"
export default function TabButton({ onClick, children, isActive }) {
  if (isActive) {
    return <b>{children}</b>;
  }

  return (
    <button onClick={onClick}>
      {children}
    </button>
  );
}
```

```tsx filename="Home.tsx"
export default function Home() {
  return (
    <p>Welcome to my profile!</p>
  );
}
```

```tsx filename="Contact.tsx"
export default function Contact() {
  return (
    <div>
      <p>Send me a message!</p>
      <textarea />
      <p>You can find me online here:</p>
      <ul>
        <li>admin@mysite.com</li>
        <li>+123456789</li>
      </ul>
    </div>
  );
}
```

By wrapping each tab in an Activity boundary, we preserve the DOM state:

```tsx filename="App.tsx"
import { Activity, useState } from 'react';
import TabButton from './TabButton.tsx';
import Home from './Home.tsx';
import Contact from './Contact.tsx';

export default function App() {
  const [activeTab, setActiveTab] = useState('contact');

  return (
    <>
      <TabButton
        isActive={activeTab === 'home'}
        onClick={() => setActiveTab('home')}
      >
        Home
      </TabButton>
      <TabButton
        isActive={activeTab === 'contact'}
        onClick={() => setActiveTab('contact')}
      >
        Contact
      </TabButton>

      <hr />

      <Activity mode={activeTab === 'home' ? 'visible' : 'hidden'}>
        <Home />
      </Activity>
      <Activity mode={activeTab === 'contact' ? 'visible' : 'hidden'}>
        <Contact />
      </Activity>
    </>
  );
}
```

---

### Pre-rendering content that is likely to become visible

Activity boundaries can also prepare content that the user has not seen yet. 

```tsx
<Activity mode="hidden">
  <SlowComponent />
</Activity>
```

When an Activity is hidden during initial render, its children render in the background at a lower priority, without mounting Effects. This pre-rendering lets components load data or code ahead of time so they appear instantly when made visible.

> **Note:** Only data read from a source that activates a Suspense boundary (such as a Promise read with `use`) is fetched during pre-rendering. Activity does not detect data fetched inside an Effect.

---

### Speeding up interactions during page load

React uses **Selective Hydration** to hydrate initial HTML in chunks. This allows some components to become interactive before others finish loading. 

Activity boundaries divide the component tree into independent units, allowing them to participate in Selective Hydration. Even if a page never hides content, wrapping sections in Activity boundaries lets React hydrate interactive parts of the page faster.

```tsx
function Page() {
  return (
    <>
      <Post />
      <Activity>
        <Comments />
      </Activity>
    </>
  );
}
```

---

## Troubleshooting

### My hidden components have unwanted side effects

Activity hides content via `display: none` and cleans up Effects. Most components handle this well, but DOM side effects (like playing audio or video) persist unless explicitly cleaned up.

For example, tags like `<video>`, `<audio>`, and `<iframe>` keep playing or running even when hidden by `display: none`. To fix this, use `useLayoutEffect` with a cleanup function to pause media when hidden:

```tsx
export default function VideoTab() {
  const ref = useRef();

  useLayoutEffect(() => {
    const videoRef = ref.current;

    return () => {
      videoRef.pause();
    };
  }, []);

  return (
    <video
      ref={ref}
      controls
      playsInline
      src="..."
    />
  );
}
```

We use `useLayoutEffect` instead of `useEffect` because cleanup is tied directly to the visual hiding of the UI.

> **Tip:** Use `<StrictMode>` in development to catch missing cleanup functions and ensure your components handle being hidden correctly.

### My hidden components have Effects that aren't running

When an Activity is hidden, all child Effects are cleaned up. React saves their state while keeping subscriptions inactive. If you rely on an Effect mounting to clean up side effects, move that work into the cleanup function of your Effect instead.
