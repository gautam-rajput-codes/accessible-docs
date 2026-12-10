# PureComponent

> **In this page:**
> - What `PureComponent` is and how it skips re-renders for unchanged props and state.
> - How to use `PureComponent` in React class components.
> - How to migrate from class `PureComponent` to modern function components using `memo`.

> **Common Pitfall:**
> 
> We recommend defining components as functions instead of classes. [See how to migrate](#alternatives).

`PureComponent` is similar to [`Component`](/reference/react/Component), but it automatically skips re-rendering if your props and state stay the same. 

Class components are still supported by React, but we do not recommend using them in new code.

```tsx
import { PureComponent } from 'react';

class Greeting extends PureComponent<{ name: string }> {
  render() {
    return <h1>Hello, {this.props.name}!</h1>;
  }
}
```

---

## Reference

### `PureComponent`

To skip re-rendering a class component when its props and state do not change, extend `PureComponent` instead of [`Component`](/reference/react/Component):

```tsx
import { PureComponent } from 'react';

class Greeting extends PureComponent<{ name: string }> {
  render() {
    return <h1>Hello, {this.props.name}!</h1>;
  }
}
```

`PureComponent` is a subclass of `Component` and supports all standard `Component` APIs. 

Extending `PureComponent` is equivalent to writing a custom [`shouldComponentUpdate`](/reference/react/Component#shouldcomponentupdate) method that performs a shallow comparison of props and state.

---

## Usage

### Skipping unnecessary re-renders for class components

React normally re-renders a component whenever its parent re-renders. 

As an optimization, you can prevent React from re-rendering a component if its new props and state are identical to the old ones. Class components can do this by extending `PureComponent`:

```tsx
class Greeting extends PureComponent<{ name: string }> {
  render() {
    return <h1>Hello, {this.props.name}!</h1>;
  }
}
```

A React component should always have pure rendering logic. This means it must return the same output if its props, state, and context have not changed. 

By using `PureComponent`, you tell React that your component follows this rule. React will then skip re-rendering as long as your props and state stay the same. However, your component will still re-render if a context it uses changes.

In this example, notice that the `Greeting` component re-renders when `name` changes (because it is a prop), but does **not** re-render when `address` changes (because `address` is not passed to `Greeting` as a prop):

```tsx
import { PureComponent, useState } from 'react';

interface GreetingProps {
  name: string;
}

class Greeting extends PureComponent<GreetingProps> {
  render() {
    console.log("Greeting was rendered at", new Date().toLocaleTimeString());
    return <h3>Hello{this.props.name && ', '}{this.props.name}!</h3>;
  }
}

export default function MyApp() {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  return (
    <>
      <label>
        Name: 
        <input value={name} onChange={e => setName(e.target.value)} />
      </label>
      <label>
        Address: 
        <input value={address} onChange={e => setAddress(e.target.value)} />
      </label>
      <Greeting name={name} />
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

> **Common Pitfall:**
> 
> We recommend defining components as functions instead of classes. [See how to migrate](#alternatives).

---

## Alternatives

### Migrating from a `PureComponent` class component to a function

We recommend using function components instead of class components in new code. 

If you have an existing class component using `PureComponent`, you can convert it to a function component wrapped in [`memo`](/reference/react/memo).

Here is the original class component code:

```tsx
import { PureComponent, useState } from 'react';

interface GreetingProps {
  name: string;
}

class Greeting extends PureComponent<GreetingProps> {
  render() {
    console.log("Greeting was rendered at", new Date().toLocaleTimeString());
    return <h3>Hello{this.props.name && ', '}{this.props.name}!</h3>;
  }
}

export default function MyApp() {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  return (
    <>
      <label>
        Name: 
        <input value={name} onChange={e => setName(e.target.value)} />
      </label>
      <label>
        Address: 
        <input value={address} onChange={e => setAddress(e.target.value)} />
      </label>
      <Greeting name={name} />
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

Here is how you convert it to a function component using `memo`:

```tsx
import { memo, useState } from 'react';

interface GreetingProps {
  name: string;
}

const Greeting = memo(function Greeting({ name }: GreetingProps) {
  console.log("Greeting was rendered at", new Date().toLocaleTimeString());
  return <h3>Hello{name && ', '}{name}!</h3>;
});

export default function MyApp() {
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  return (
    <>
      <label>
        Name: 
        <input value={name} onChange={e => setName(e.target.value)} />
      </label>
      <label>
        Address: 
        <input value={address} onChange={e => setAddress(e.target.value)} />
      </label>
      <Greeting name={name} />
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

> **Note:**
> 
> Unlike `PureComponent`, [`memo`](/reference/react/memo) does not compare old and new state. In function components, calling a state setter function with the same state already prevents re-renders by default, even without `memo`.
