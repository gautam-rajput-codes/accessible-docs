# memo

> **In this page:**
> - Learn how `memo` lets you skip re-rendering a component when its props are unchanged.
> - Understand when to use `memo` for performance optimization and how React Compiler changes things.
> - Discover tips for minimizing prop changes and troubleshooting re-renders.

`memo` lets you skip re-rendering a component when its props are unchanged.

```tsx
const MemoizedComponent = memo(SomeComponent, arePropsEqual?)
```

> **Note:** [React Compiler](/learn/react-compiler) automatically applies the equivalent of `memo` to all components, reducing the need for manual memoization. You can use the compiler to handle component memoization automatically.

---

## Reference

### `memo(Component, arePropsEqual?)`

Wrap a component in `memo` to get a memoized version of that component. This memoized version will usually not re-render when its parent re-renders, as long as its props have not changed. But React may still re-render it: memoization is a performance optimization, not a guarantee.

```tsx
import { memo } from 'react';

const SomeComponent = memo(function SomeComponent(props) {
  // ...
});
```

[See more examples below.](#usage)

#### Parameters

* `Component`: The component you want to memoize. `memo` does not modify this component. Instead, it returns a new, memoized component. Any valid React component, including functions and [`forwardRef`](/reference/react/forwardRef) components, is accepted.
* **optional** `arePropsEqual`: A function with two arguments: the previous props and the new props. It should return `true` if the old and new props are equal (meaning the component will render the same output and behave the same). Otherwise, it should return `false`. Usually, you will not specify this function. By default, React compares each prop using [`Object.is`.](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is)

#### Returns

`memo` returns a new React component. It behaves just like the original component, except React will not re-render it when its parent re-renders unless its props have changed.

---

## Usage

### Skipping re-rendering when props are unchanged

Normally, React re-renders a component whenever its parent re-renders. With `memo`, you can prevent this re-render if the new props are the same as the old props. We call this a *memoized* component.

To memoize a component, wrap it in `memo` and use the returned value:

```tsx
const Greeting = memo(function Greeting({ name }) {
  return <h1>Hello, {name}!</h1>;
});

export default Greeting;
```

A React component must always have pure rendering logic. This means it must return the same output if its props, state, and context are unchanged. By using `memo`, you tell React that your component follows this rule. 

Even with `memo`, your component will still re-render if its own state changes or if a context it uses changes.

In this example, the `Greeting` component re-renders when `name` changes (because it is a prop), but not when `address` changes (because `address` is not passed to `Greeting`):

```tsx
import { memo, useState } from 'react';

export default function MyApp() {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  return (
    <>
      <label>
        Name: <input value={name} onChange={e => setName(e.target.value)} />
      </label>
      <label>
        Address: <input value={address} onChange={e => setAddress(e.target.value)} />
      </label>
      <Greeting name={name} />
    </>
  );
}

const Greeting = memo(function Greeting({ name }) {
  console.log("Greeting was rendered at", new Date().toLocaleTimeString());
  return <h3>Hello{name && ', '}{name}!</h3>;
});
```

```css
label {
  display: block;
  margin-bottom: 16px;
}
```

> **Note:** **You should only rely on `memo` as a performance optimization.** If your code does not work without it, find the underlying problem and fix it first. Then you can add `memo` to improve performance.

> **Deep Dive:**
> 
> #### Should you add memo everywhere?
> 
> If your app has coarse interactions (like replacing an entire page or section), memoization is usually unnecessary. If your app has granular interactions (like moving shapes in a drawing editor), memoization can be very helpful.
> 
> `memo` is valuable only when your component re-renders often with exact same props and its rendering logic is expensive. If there is no noticeable lag, `memo` is unnecessary. 
> 
> `memo` is useless if props are always different (for example, if you pass an inline object or function defined during rendering). That is why you often need [`useMemo`](/reference/react/useMemo#skipping-re-rendering-of-components) and [`useCallback`](/reference/react/useCallback#skipping-re-rendering-of-components) together with `memo`.
> 
> **In practice, you can avoid most memoization needs by following these rules:**
> 
> 1. Let wrapper components [accept JSX as children.](/learn/passing-props-to-a-component#passing-jsx-as-children) When the wrapper updates its own state, React knows its children do not need to re-render.
> 2. Prefer local state and avoid lifting state up further than necessary.
> 3. Keep your rendering logic pure. If re-rendering causes visual bugs, fix the bug instead of adding memoization.
> 4. Avoid unnecessary Effects that update state.
> 5. Remove unnecessary dependencies from your Effects.
> 
> If an interaction feels slow, use the React Developer Tools profiler to find which components benefit most from memoization.

---

### Updating a memoized component using state

Even when a component is memoized, it will still re-render when its own state changes. Memoization only applies to props passed from a parent component.

```tsx
import { memo, useState } from 'react';

export default function MyApp() {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  return (
    <>
      <label>
        Name: <input value={name} onChange={e => setName(e.target.value)} />
      </label>
      <label>
        Address: <input value={address} onChange={e => setAddress(e.target.value)} />
      </label>
      <Greeting name={name} />
    </>
  );
}

const Greeting = memo(function Greeting({ name }) {
  console.log('Greeting was rendered at', new Date().toLocaleTimeString());
  const [greeting, setGreeting] = useState('Hello');
  return (
    <>
      <h3>{greeting}{name && ', '}{name}!</h3>
      <GreetingSelector value={greeting} onChange={setGreeting} />
    </>
  );
});

function GreetingSelector({ value, onChange }) {
  return (
    <>
      <label>
        <input
          type="radio"
          checked={value === 'Hello'}
          onChange={e => onChange('Hello')}
        />
        Regular greeting
      </label>
      <label>
        <input
          type="radio"
          checked={value === 'Hello and welcome'}
          onChange={e => onChange('Hello and welcome')}
        />
        Enthusiastic greeting
      </label>
    </>
  );
}
```

```css
label {
  display: block;
  margin-bottom: 16px;
}
```

If you set a state variable to its current value, React skips re-rendering your component even without `memo`.

---

### Updating a memoized component using a context

A memoized component will still re-render when a context it uses changes. Memoization only concerns props passed from a parent component.

```tsx
import { createContext, memo, useContext, useState } from 'react';

const ThemeContext = createContext(null);

export default function MyApp() {
  const [theme, setTheme] = useState('dark');

  function handleClick() {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }

  return (
    <ThemeContext value={theme}>
      <button onClick={handleClick}>
        Switch theme
      </button>
      <Greeting name="Taylor" />
    </ThemeContext>
  );
}

const Greeting = memo(function Greeting({ name }) {
  console.log("Greeting was rendered at", new Date().toLocaleTimeString());
  const theme = useContext(ThemeContext);
  return (
    <h3 className={theme}>Hello, {name}!</h3>
  );
});
```

```css
label {
  display: block;
  margin-bottom: 16px;
}

.light {
  color: black;
  background-color: white;
}

.dark {
  color: white;
  background-color: black;
}
```

To re-render only when a part of the context changes, split your component in two. Read the context in the outer component, and pass the needed data down to a memoized child as a prop.

---

### Minimizing props changes

When you use `memo`, your component re-renders whenever any prop is not shallowly equal to its previous value. React compares props using [`Object.is`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is). For example, `Object.is(3, 3)` is `true`, but `Object.is({}, {})` is `false`.

To make `memo` effective, minimize prop changes. If a prop is an object, prevent the parent from re-creating it every render by using [`useMemo`:](/reference/react/useMemo)

```tsx
function Page() {
  const [name, setName] = useState('Taylor');
  const [age, setAge] = useState(42);

  const person = useMemo(
    () => ({ name, age }),
    [name, age]
  );

  return <Profile person={person} />;
}

const Profile = memo(function Profile({ person }) {
  // ...
});
```

An even better way is to pass individual values instead of a whole object:

```tsx
function Page() {
  const [name, setName] = useState('Taylor');
  const [age, setAge] = useState(42);
  return <Profile name={name} age={age} />;
}

const Profile = memo(function Profile({ name, age }) {
  // ...
});
```

You can also pass simplified boolean flags instead of complex values:

```tsx
function GroupsLanding({ person }) {
  const hasGroups = person.groups !== null;
  return <CallToAction hasGroups={hasGroups} />;
}

const CallToAction = memo(function CallToAction({ hasGroups }) {
  // ...
});
```

When passing a function to a memoized component, declare it outside the component or cache it with [`useCallback`](/reference/react/useCallback#skipping-re-rendering-of-components).

---

### Specifying a custom comparison function

In rare cases, you cannot easily minimize prop changes. You can then provide a custom comparison function as the second argument to `memo`:

```tsx
const Chart = memo(function Chart({ dataPoints }) {
  // ...
}, arePropsEqual);

function arePropsEqual(oldProps, newProps) {
  return (
    oldProps.dataPoints.length === newProps.dataPoints.length &&
    oldProps.dataPoints.every((oldPoint, index) => {
      const newPoint = newProps.dataPoints[index];
      return oldPoint.x === newPoint.x && oldPoint.y === newPoint.y;
    })
  );
}
```

> **Common Pitfall:**
> 
> If you provide a custom `arePropsEqual` function, **you must compare every prop, including functions.** If you return `true` when function props differ, your component may reference stale state and props, leading to confusing bugs.
> 
> Avoid deep equality checks unless you are certain the data structure is small and fixed in depth. Deep equality checks can become extremely slow and freeze your app.

---

### Do I still need React.memo if I use React Compiler?

When you enable [React Compiler](/learn/react-compiler), you typically do not need `React.memo` anymore because the compiler optimizes component re-rendering automatically.

**Without React Compiler**, you need `memo` to prevent re-renders when parent state updates:

```tsx
function Parent() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <h1>Seconds: {seconds}</h1>
      <ExpensiveChild name="John" />
    </>
  );
}

const ExpensiveChild = memo(function ExpensiveChild({ name }) {
  console.log('ExpensiveChild rendered');
  return <div>Hello, {name}!</div>;
});
```

**With React Compiler enabled**, the same optimization happens automatically without `memo`:

```tsx
function ExpensiveChild({ name }) {
  console.log('ExpensiveChild rendered');
  return <div>Hello, {name}!</div>;
}
```

The compiler automatically tracks props and skips re-renders when props remain unchanged. You can safely remove `React.memo` when using React Compiler.

> **Note:** The compiler's optimization also memoizes intermediate values and expensive computations within your components.

---

## Troubleshooting

### My component re-renders when a prop is an object, array, or function

React compares old and new props using shallow equality (`Object.is`). If you create a new object, array, or function on every render in the parent component, React considers the prop changed even if its contents or logic are identical. To fix this, [simplify props or memoize them in the parent component](#minimizing-props-changes).
