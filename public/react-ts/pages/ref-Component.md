# Component

> **In this page:**
> - Learn how React class components work using `Component`, `props`, `state`, and `render`.
> - Understand lifecycle methods like `componentDidMount`, `componentDidUpdate`, and `componentWillUnmount`.
> - See how to migrate class components to modern function components with Hooks.

> **Common Pitfall:**
> We recommend defining components as functions instead of classes. Class components are still supported by React, but we don't recommend using them in new code.

`Component` is the base class for React components defined as JavaScript classes. 

```js
class Greeting extends Component {
  render() {
    return <h1>Hello, {this.props.name}!</h1>;
  }
}
```

---

## Reference

### `Component`

To define a React component as a class, extend the built-in `Component` class and define a `render` method:

```js
import { Component } from 'react';

class Greeting extends Component {
  render() {
    return <h1>Hello, {this.props.name}!</h1>;
  }
}
```

Only the `render` method is required. Other methods are optional.

---

### `context`

The context of a class component is available as `this.context`. It is only available if you specify which context you want to receive using `static contextType`.

A class component can only read one context at a time.

```js
class Button extends Component {
  static contextType = ThemeContext;

  render() {
    const theme = this.context;
    const className = 'button-' + theme;
    return (
      <button className={className}>
        {this.props.children}
      </button>
    );
  }
}
```

> **Note:**
> Reading `this.context` in class components is equivalent to `useContext` in function components.

---

### `props`

The props passed to a class component are available as `this.props`.

```js
class Greeting extends Component {
  render() {
    return <h1>Hello, {this.props.name}!</h1>;
  }
}

<Greeting name="Taylor" />
```

> **Note:**
> Reading `this.props` in class components is equivalent to declaring props in function components.

---

### `state`

The state of a class component is available as `this.state`. The `state` field must be an object. Do not mutate the state directly. If you wish to change the state, call `setState` with the new state.

```js
class Counter extends Component {
  state = {
    age: 42,
  };

  handleAgeChange = () => {
    this.setState({
      age: this.state.age + 1
    });
  };

  render() {
    return (
      <>
        <button onClick={this.handleAgeChange}>
        Increment age
        </button>
        <p>You are {this.state.age}.</p>
      </>
    );
  }
}
```

> **Note:**
> Defining `state` in class components is equivalent to calling `useState` in function components.

---

### `constructor(props)`

The constructor runs before your class component mounts (gets added to the screen). Typically, a constructor is only used for two purposes in React. It lets you declare state and bind your class methods to the class instance:

```js
class Counter extends Component {
  constructor(props) {
    super(props);
    this.state = { counter: 0 };
    this.handleClick = this.handleClick.bind(this);
  }

  handleClick() {
    // ...
  }
}
```

If you use modern JavaScript syntax, constructors are rarely needed. Instead, you can use public class fields:

```js
class Counter extends Component {
  state = { counter: 0 };

  handleClick = () => {
    // ...
  }
}
```

A constructor should not contain any side effects or subscriptions.

#### Parameters

* `props`: The component's initial props.

#### Returns

`constructor` should not return anything.

#### Caveats

* Do not run any side effects or subscriptions in the constructor. Use `componentDidMount` for that instead.
* Inside a constructor, you must call `super(props)` before any other statement. If you don't, `this.props` will be `undefined`.
* Constructor is the only place where you can assign `this.state` directly. In all other methods, use `this.setState()`. Do not call `setState` in the constructor.
* When using server rendering, the constructor runs on the server too, followed by `render`. Lifecycle methods like `componentDidMount` do not run on the server.
* In Strict Mode, React calls `constructor` twice in development to help you spot accidental side effects.

---

### `componentDidCatch(error, info)`

If you define `componentDidCatch`, React calls it when a child component throws an error during rendering. This lets you log the error in production.

Typically, it is used together with `static getDerivedStateFromError` to display an error message to the user. A component with these methods is called an **Error Boundary**.

#### Parameters

* `error`: The error that was thrown.
* `info`: An object containing additional information, including `componentStack`.

#### Returns

`componentDidCatch` should not return anything.

#### Caveats

* In development, errors caught by `componentDidCatch` will bubble up to `window`. In production, they will not bubble up.

---

### `componentDidMount()`

If you define `componentDidMount`, React calls it when your component is added to the screen. This is a common place to start data fetching, set up subscriptions, or manipulate DOM nodes.

```js
class ChatRoom extends Component {
  state = {
    serverUrl: 'https://localhost:1234'
  };

  componentDidMount() {
    this.setupConnection();
  }

  componentDidUpdate(prevProps, prevState) {
    if (
      this.props.roomId !== prevProps.roomId ||
      this.state.serverUrl !== prevState.serverUrl
    ) {
      this.destroyConnection();
      this.setupConnection();
    }
  }

  componentWillUnmount() {
    this.destroyConnection();
  }

  // ...
}
```

#### Parameters

`componentDidMount` does not take any parameters.

#### Returns

`componentDidMount` should not return anything.

#### Caveats

* In Strict Mode, React calls `componentDidMount`, immediately calls `componentWillUnmount`, and calls `componentDidMount` again to test cleanup logic.

---

### `componentDidUpdate(prevProps, prevState, snapshot?)`

React calls `componentDidUpdate` immediately after your component re-renders with updated props or state. It is not called for the initial render.

#### Parameters

* `prevProps`: Props before the update.
* `prevState`: State before the update.
* `snapshot`: Value returned from `getSnapshotBeforeUpdate`, if implemented.

#### Returns

`componentDidUpdate` should not return anything.

#### Caveats

* Will not be called if `shouldComponentUpdate` returns `false`.
* Always wrap updates inside conditions comparing `this.props` to `prevProps` to avoid infinite loops.

---

### `componentWillUnmount()`

React calls `componentWillUnmount` before your component is removed from the screen. Use this to cancel data fetching or remove subscriptions.

#### Parameters

`componentWillUnmount` does not take any parameters.

#### Returns

`componentWillUnmount` should not return anything.

---

### `forceUpdate(callback?)`

Forces a component to re-render without calling `shouldComponentUpdate`. Avoid using `forceUpdate` when possible; rely on props and state instead.

#### Parameters

* **optional** `callback`: Called after the update is committed.

#### Returns

`forceUpdate` does not return anything.

---

### `getSnapshotBeforeUpdate(prevProps, prevState)`

Called immediately before React updates the DOM. Enables your component to capture information from the DOM (like scroll position) before it changes.

#### Parameters

* `prevProps`: Props before the update.
* `prevState`: State before the update.

#### Returns

Returns a snapshot value of any type, or `null`.

---

### `render()`

The `render` method is required in a class component. It specifies what appears on the screen and should return a React node (such as JSX).

```js
import { Component } from 'react';

class Greeting extends Component {
  render() {
    return <h1>Hello, {this.props.name}!</h1>;
  }
}
```

#### Parameters

`render` does not take any parameters.

#### Returns

Can return any valid React node (JSX, strings, numbers, portals, null, etc.).

#### Caveats

* `render` must be a pure function with no side effects.

---

### `setState(nextState, callback?)`

Call `setState` to update your component's state and trigger a re-render.

```js
class Form extends Component {
  state = {
    name: 'Taylor',
  };

  handleNameChange = (e) => {
    this.setState({
      name: e.target.value
    });
  }

  render() {
    return (
      <>
        <input value={this.state.name} onChange={this.handleNameChange} />
        <p>Hello, {this.state.name}.</p>
      </>
    );
  }
}
```

> **Common Pitfall:**
> Calling `setState` does not change `this.state` immediately in the currently executing code. It only affects what `this.state` returns on the next render.

#### Parameters

* `nextState`: An object to shallowly merge into `state`, or an updater function taking `prevState` and `props`.
* **optional** `callback`: Called after the state update is committed.

#### Returns

`setState` does not return anything.

---

### `shouldComponentUpdate(nextProps, nextState, nextContext)`

Called before rendering when new props or state are received. Return `false` to skip re-rendering for performance optimization.

#### Parameters

* `nextProps`: Next props.
* `nextState`: Next state.
* `nextContext`: Next context.

#### Returns

Returns `true` by default to allow re-rendering, or `false` to skip.

---

### `static contextType`

Specifies the context object that `this.context` reads in a class component.

```js
class Button extends Component {
  static contextType = ThemeContext;

  render() {
    return <button className={'button-' + this.context}>{this.props.children}</button>;
  }
}
```

---

### `static defaultProps`

Defines default values for missing or `undefined` props.

```js
class Button extends Component {
  static defaultProps = {
    color: 'blue'
  };

  render() {
    return <button className={this.props.color}>click me</button>;
  }
}
```

---

### `static getDerivedStateFromError(error)`

Called when a child component throws an error during rendering. Returns an object to update state and display fallback UI.

#### Parameters

* `error`: The error thrown.

#### Returns

Returns state object to update component state.

---

### `static getDerivedStateFromProps(props, state)`

Called right before `render` on initial mount and subsequent updates when state depends on changes in props over time.

#### Parameters

* `props`: Next props.
* `state`: Next state.

#### Returns

Returns an object to update state, or `null`.

---

## Usage

### Defining a class component

To define a class component, extend `Component` and implement a `render` method:

```tsx
import { Component } from 'react';

class Greeting extends Component<{ name: string }> {
  render() {
    return <h1>Hello, {this.props.name}!</h1>;
  }
}

export default function App() {
  return (
    <>
      <Greeting name="Sara" />
      <Greeting name="Cahal" />
      <Greeting name="Edite" />
    </>
  );
}
```

---

### Adding state to a class component

Assign an object to `state` and call `this.setState()` to update it:

```tsx
import { Component } from 'react';

interface State {
  name: string;
  age: number;
}

export default class Counter extends Component<{}, State> {
  state: State = {
    name: 'Taylor',
    age: 42,
  };

  handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    this.setState({
      name: e.target.value
    });
  }

  handleAgeChange = () => {
    this.setState({
      age: this.state.age + 1
    });
  };

  render() {
    return (
      <>
        <input
          value={this.state.name}
          onChange={this.handleNameChange}
        />
        <button onClick={this.handleAgeChange}>
          Increment age
        </button>
        <p>Hello, {this.state.name}. You are {this.state.age}.</p>
      </>
    );
  }
}
```

---

### Adding lifecycle methods to a class component

Use `componentDidMount`, `componentDidUpdate`, and `componentWillUnmount` to manage connections or subscriptions.

```tsx
import { Component } from 'react';

interface Props {
  roomId: string;
}

interface State {
  serverUrl: string;
}

export default class ChatRoom extends Component<Props, State> {
  state: State = {
    serverUrl: 'https://localhost:1234'
  };

  connection: any = null;

  componentDidMount() {
    this.setupConnection();
  }

  componentDidUpdate(prevProps: Props, prevState: State) {
    if (
      this.props.roomId !== prevProps.roomId ||
      this.state.serverUrl !== prevState.serverUrl
    ) {
      this.destroyConnection();
      this.setupConnection();
    }
  }

  componentWillUnmount() {
    this.destroyConnection();
  }

  setupConnection() {
    // Connect logic...
  }

  destroyConnection() {
    // Disconnect logic...
  }

  render() {
    return <h1>Welcome to {this.props.roomId}</h1>;
  }
}
```

---

### Catching rendering errors with an Error Boundary

Implement an Error Boundary component using `static getDerivedStateFromError` and `componentDidCatch`.

```tsx
import * as React from 'react';

interface Props {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(_error: any): State {
    return { hasError: true };
  }

  componentDidCatch(error: any, info: any) {
    console.error(error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
```

---

## Practice

### Migrating a simple component from a class to a function

Convert class components to function components using TypeScript and clean props:

```tsx
interface GreetingProps {
  name: string;
}

function Greeting({ name }: GreetingProps) {
  return <h1>Hello, {name}!</h1>;
}

export default function App() {
  return (
    <>
      <Greeting name="Sara" />
      <Greeting name="Cahal" />
      <Greeting name="Edite" />
    </>
  );
}
```

---

### Migrating a component with state from a class to a function

Replace `this.state` and `this.setState` with the `useState` Hook:

```tsx
import { useState } from 'react';

export default function Counter() {
  const [name, setName] = useState<string>('Taylor');
  const [age, setAge] = useState<number>(42);

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    setName(e.target.value);
  }

  function handleAgeChange() {
    setAge(age + 1);
  }

  return (
    <>
      <input
        value={name}
        onChange={handleNameChange}
      />
      <button onClick={handleAgeChange}>
        Increment age
      </button>
      <p>Hello, {name}. You are {age}.</p>
    </>
  );
}
```

---

## Key Takeaways

- Class components use `Component`, `this.props`, `this.state`, and the `render` method.
- Lifecycle methods (`componentDidMount`, `componentDidUpdate`, `componentWillUnmount`) manage setup and cleanup.
- Function components and Hooks (`useState`, `useEffect`, `useContext`) are modern, recommended alternatives to classes.
