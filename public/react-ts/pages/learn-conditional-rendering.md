# Conditional Rendering

> **In this page:**
> * How to return different JSX based on a condition using `if` statements.
> * How to show or hide pieces of JSX using logical operators (`&&`, `? :`).
> * Common patterns and tips for writing clean conditional code.

Your components often need to display different things depending on different conditions. In React, you can conditionally render JSX using normal JavaScript syntax like `if` statements, `&&`, and `? :` operators.

## Conditionally Returning JSX

Let’s say you have a `PackingList` component that renders several `Item` components. Each item can be marked as packed or not:

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  return <li className="item">{name}</li>;
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item isPacked={true} name="Space suit" />
        <Item isPacked={true} name="Helmet with a golden leaf" />
        <Item isPacked={false} name="Photo of Tam" />
      </ul>
    </section>
  );
}
```

Some items have `isPacked={true}` instead of `false`. You want to add a checkmark icon (`✅`) to packed items. 

You can write an `if`/`else` statement to handle this:

```tsx
if (isPacked) {
  return <li className="item">{name} ✅</li>;
}
return <li className="item">{name}</li>;
```

If `isPacked` is `true`, this code returns a different JSX tree. Here is how it looks in the component:

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  if (isPacked) {
    return <li className="item">{name} ✅</li>;
  }
  return <li className="item">{name}</li>;
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item isPacked={true} name="Space suit" />
        <Item isPacked={true} name="Helmet with a golden leaf" />
        <Item isPacked={false} name="Photo of Tam" />
      </ul>
    </section>
  );
}
```

In React, control flow is handled entirely by JavaScript. You use standard `if` and `return` statements.

### Conditionally Returning Nothing with `null`

Sometimes, you might want to render nothing at all. For example, suppose you want to hide packed items completely. A React component must always return something. To return nothing, you can return `null`:

```tsx
if (isPacked) {
  return null;
}
return <li className="item">{name}</li>;
```

If `isPacked` is `true`, the component returns `null` and renders nothing. Otherwise, it returns the standard JSX.

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  if (isPacked) {
    return null;
  }
  return <li className="item">{name}</li>;
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item isPacked={true} name="Space suit" />
        <Item isPacked={true} name="Helmet with a golden leaf" />
        <Item isPacked={false} name="Photo of Tam" />
      </ul>
    </section>
  );
}
```

> **Note:** Returning `null` directly from a component is rarely needed. Instead, it is usually cleaner to conditionally include or exclude the component in the parent component's JSX.

## Conditionally Including JSX

In the previous example, both conditional branches shared very similar code:

```tsx
<li className="item">{name} ✅}
<li className="item">{name}
```

Duplicating markup can make your code harder to maintain. If you want to change the `className`, you would have to update it in multiple places. You can make your code DRY (Don't Repeat Yourself) by conditionally including only the specific part that changes.

### Conditional (Ternary) Operator (`? :`)

JavaScript provides a compact syntax for conditions called the **ternary operator**: `condition ? trueExpression : falseExpression`.

Instead of writing a full `if`/`else` block, you can write:

```tsx
return (
  <li className="item">
    {isPacked ? name + ' ✅' : name}
  </li>
);
```

Read this as: *"If `isPacked` is true, render `name + ' ✅'`, otherwise render `name`."*

> **Deep Dive:** **Are these examples equivalent?**
> JSX elements are lightweight descriptions, not real DOM nodes or stateful instances. Therefore, using a ternary operator inside JSX produces the exact same result as separate `if` returns.

You can also nest JSX inside the ternary operator, such as wrapping packed items in a `<del>` tag:

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  return (
    <li className="item">
      {isPacked ? (
        <del>
          {name + ' ✅'}
        </del>
      ) : (
        name
      )}
    </li>
  );
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item isPacked={true} name="Space suit" />
        <Item isPacked={true} name="Helmet with a golden leaf" />
        <Item isPacked={false} name="Photo of Tam" />
      </ul>
    </section>
  );
}
```

### Logical AND Operator (`&&`)

Another common shortcut is the JavaScript logical AND (`&&`) operator. Use it when you want to render some JSX only when a condition is true, and render nothing otherwise.

```tsx
return (
  <li className="item">
    {name} {isPacked && '✅'}
  </li>
);
```

Read this as: *"If `isPacked` is true, render the checkmark; otherwise, render nothing."*

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  return (
    <li className="item">
      {name} {isPacked && '✅'}
    </li>
  );
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item isPacked={true} name="Space suit" />
        <Item isPacked={true} name="Helmet with a golden leaf" />
        <Item isPacked={false} name="Photo of Tam" />
      </ul>
    </section>
  );
}
```

> **Common Pitfall:** **Don't put numbers on the left side of `&&`.**
> JavaScript converts the left side of `&&` to a boolean automatically. However, if the left side is `0`, JavaScript treats `0` as the result of the expression. React will then render the number `0` on the screen instead of rendering nothing!
> * **Incorrect:** `messageCount && <p>New messages</p>` (renders `0` when `messageCount` is `0`).
> * **Correct:** `messageCount > 0 && <p>New messages</p>`.

### Conditionally Assigning JSX to a Variable

When shortcuts become difficult to read, you can use a normal `let` variable with an `if` statement.

```tsx
let itemContent = name;
if (isPacked) {
  itemContent = name + " ✅";
}
return (
  <li className="item">
    {itemContent}
  </li>
);
```

Here is how it looks inside a component:

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  let itemContent = name;
  if (isPacked) {
    itemContent = name + " ✅";
  }
  return (
    <li className="item">
      {itemContent}
    </li>
  );
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item isPacked={true} name="Space suit" />
        <Item isPacked={true} name="Helmet with a golden leaf" />
        <Item isPacked={false} name="Photo of Tam" />
      </ul>
    </section>
  );
}
```

This approach is slightly more verbose, but it offers maximum flexibility when your conditional logic becomes complex.

## Key Takeaways

* In React, you control branching logic using standard JavaScript.
* You can return JSX conditionally using `if` statements.
* You can save JSX into variables and embed them using curly braces `{}`.
* `{cond ? <A /> : <B />}` renders `<A />` if `cond` is true, otherwise `<B />`.
* `{cond && <A />}` renders `<A />` if `cond` is true, otherwise renders nothing.
* Choose whichever syntax style makes your code easiest to read and maintain.

## Practice

### Show an Icon for Incomplete Items

Use the conditional operator (`cond ? a : b`) to render a `❌` if `isPacked` is not true.

```tsx
function Item({ name, isPacked }: { name: string; isPacked: boolean }) {
  return (
    <li className="item">
      {name} {isPacked ? '✅' : '❌'}
    </li>
  );
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item isPacked={true} name="Space suit" />
        <Item isPacked={true} name="Helmet with a golden leaf" />
        <Item isPacked={false} name="Photo of Tam" />
      </ul>
    </section>
  );
}
```

### Show Item Importance with `&&`

Use the `&&` operator to render `(Importance: X)` in italics, but only for items where `importance > 0`.

```tsx
function Item({ name, importance }: { name: string; importance: number }) {
  return (
    <li className="item">
      {name}
      {importance > 0 && ' '}
      {importance > 0 && <i>(Importance: {importance})</i>}
    </li>
  );
}

export default function PackingList() {
  return (
    <section>
      <h1>Sally Ride's Packing List</h1>
      <ul>
        <Item importance={9} name="Space suit" />
        <Item importance={0} name="Helmet with a golden leaf" />
        <Item importance={6} name="Photo of Tam" />
      </ul>
    </section>
  );
}
```
