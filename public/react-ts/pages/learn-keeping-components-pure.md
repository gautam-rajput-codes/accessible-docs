# Keeping Components Pure

> **In this page:**
> * What component purity is and how it helps you avoid bugs.
> * How to keep components pure by keeping side effects out of rendering.
> * How to use Strict Mode to find and fix mistakes.

Some JavaScript functions are **pure**. A pure function only performs a calculation and nothing else. By writing your components as pure functions, you can avoid an entire class of confusing bugs and unpredictable behavior as your app grows. 

To get these benefits, you must follow a few simple rules.

## Purity: Components as Formulas

In computer science, a pure function has two main characteristics:
* **It minds its own business.** It does not change any variables or objects that existed before it was called.
* **Same inputs, same output.** Given the same inputs, a pure function always returns the exact same result.

Think of a math formula, such as $y = 2x$. 
If $x = 2$, then $y = 4$. Always. 
If $x = 3$, then $y = 6$. Always. 

The result never changes based on the time of day or other external states. In JavaScript, a pure function looks like this:

```js
function double(number) {
  return 2 * number;
}
```

React is designed around this concept. **React assumes that every component you write is a pure function.** When you pass the same inputs (props), your component must always return the same JSX:

```js
function Recipe({ drinkers }) {
  return (
    <ol>
      <li>Boil {drinkers} cups of water.</li>
      <li>Add {drinkers} spoons of tea and {0.5 * drinkers} spoons of spice.</li>
      <li>Add {0.5 * drinkers} cups of milk to boil and sugar to taste.</li>
    </ol>
  );
}

export default function App() {
  return (
    <section>
      <h1>Spiced Chai Recipe</h1>
      <h2>For two</h2>
      <Recipe drinkers={2} />
      <h2>For a gathering</h2>
      <Recipe drinkers={4} />
    </section>
  );
}
```

When you pass `drinkers={2}` to `Recipe`, it always returns JSX containing `2 cups of water`. When you pass `drinkers={4}`, it always returns `4 cups of water`. 

Your components are like recipes: if you follow them without introducing new hidden ingredients during cooking, you get the exact same dish every time.

## Side Effects: Unintended Consequences

React's rendering process must always be pure. Components should only *return* their JSX, and not *change* any objects or variables that existed before rendering.

Here is an example of a component that breaks this rule:

```js
let guest = 0;

function Cup() {
  // Bad: changing a preexisting variable!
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

This component reads and writes a `guest` variable declared outside of it. Calling this component multiple times produces different JSX! If other components read `guest`, they will also produce unpredictable results depending on when they render.

You can fix this component by passing `guest` as a prop instead:

```js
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

Now your component is pure because the returned JSX depends only on the `guest` prop.

> **Deep Dive:**
> 
> #### Detecting impure calculations with Strict Mode
> 
> In React, there are three kinds of inputs you can read while rendering: **props**, **state**, and **context**. Always treat these inputs as read-only.
> 
> When you want to change something in response to user input, update state instead of writing to a variable. Never change preexisting variables or objects while your component is rendering.
> 
> React offers a **Strict Mode** that calls each component function twice during development. By calling component functions twice, Strict Mode helps find components that break these rules. 
> 
> Pure functions only calculate results, so calling them twice changes nothing. Strict Mode has no effect in production, so it will not slow down your app for users.

### Local Mutation: Your Component's Little Secret

The problem in the earlier example was that the component changed a *preexisting* variable while rendering. This is called **mutation**. Pure functions do not mutate variables outside their scope.

However, **it is completely fine to change variables and objects that you have *just* created during rendering.** For example:

```js
function Cup({ guest }) {
  return <h2>Tea cup for guest #{guest}</h2>;
}

export default function TeaGathering() {
  const cups = [];
  for (let i = 1; i <= 12; i++) {
    cups.push(<Cup key={i} guest={i} />);
  }
  return cups;
}
```

Here, the `cups` array was created inside `TeaGathering` during this specific render. No code outside of `TeaGathering` knows that this happened. This is called **local mutation**—it is completely safe and keeps your component pure.

## Where You Can Cause Side Effects

At some point, apps need to update the screen, start animations, or fetch data. These changes are called **side effects**. They happen *on the side*, not during rendering.

In React, side effects belong inside **event handlers**. Event handlers run when a user performs an action, such as clicking a button. Because event handlers do not run during rendering, **event handlers do not need to be pure.**

If you cannot find the right event handler for your side effect, you can use `useEffect` in your component to run it after rendering. However, use this as a last resort.

> **Deep Dive:**
> 
> #### Why does React care about purity?
> 
> Writing pure functions unlocks powerful capabilities:
> * **Server Rendering:** Components can run on the server, serving many user requests efficiently because they return the same result for the same inputs.
> * **Performance:** You can skip rendering components whose inputs have not changed, safely caching their results.
> * **Interrupted Rendering:** If data changes mid-render, React can stop and restart rendering without wasting time.

## Key Takeaways

* A component must be pure, meaning:
  * **Minds its own business:** It does not change any objects or variables that existed before rendering.
  * **Same inputs, same output:** Given the same inputs, it always returns the same JSX.
* Rendering can happen at any time, so components should not depend on each other's rendering sequence.
* Do not mutate any rendering inputs like props, state, or context. Use state setters to update data instead.
* Strive to express your component's logic in the JSX you return. Put side effects in event handlers or `useEffect`.

## Practice

### Fix a Broken Clock

This component tries to change the `<h1>` CSS class to `"night"` between midnight and 6 AM, and `"day"` at other times, but it modifies the DOM directly during rendering. Fix it by returning the correct class name:

```js src/Clock.js
export default function Clock({ time }) {
  const hours = time.getHours();
  let className;
  if (hours >= 0 && hours <= 6) {
    className = 'night';
  } else {
    className = 'day';
  }
  return (
    <h1 className={className}>
      {time.toLocaleTimeString()}
    </h1>
  );
}
```

### Fix a Broken Profile

Two `Profile` components are rendered side by side. When you collapse and expand the first profile, both profiles show the same person because they read from an external variable. Fix the bug by passing props:

```js src/Profile.js
import Panel from './Panel.js';
import { getImageUrl } from './utils.js';

export default function Profile({ person }) {
  return (
    <Panel>
      <Header person={person} />
      <Avatar person={person} />
    </Panel>
  );
}

function Header({ person }) {
  return <h1>{person.name}</h1>;
}

function Avatar({ person }) {
  return (
    <img
      className="avatar"
      src={getImageUrl(person)}
      alt={person.name}
      width={50}
      height={50}
    />
  );
}
```

### Fix a Broken Story Tray

The `StoryTray` component mutates the `stories` prop by pushing a "Create Story" item into it during rendering. Fix the issue by creating a copy of the array before modifying it:

```js src/StoryTray.js
export default function StoryTray({ stories }) {
  const storiesToDisplay = stories.slice();
  storiesToDisplay.push({
    id: 'create',
    label: 'Create Story'
  });

  return (
    <ul>
      {storiesToDisplay.map(story => (
        <li key={story.id}>
          {story.label}
        </li>
      ))}
    </ul>
  );
}
```
