# Typing default props

> **In this page:**
> - How to set default values for function component props in React 19.
> - How to use `static defaultProps` with class components.
> - Tips for library authors regarding `LibraryManagedAttributes`.

## Function components

Starting with React 19, `defaultProps` no longer works on function components. Instead, you should use default values directly in your parameter destructuring. TypeScript will automatically treat those props as optional.

```tsx
type GreetProps = { age?: number };

const Greet = ({ age = 21 }: GreetProps) => {
  // ...
};
```

If you want to keep your default values separate—for example, to share them across multiple components—you can store them in a constant and use the `satisfies` operator:

```tsx
type GreetProps = { age?: number };

const defaultProps = { age: 21 } satisfies GreetProps;

const Greet = ({ age = defaultProps.age }: GreetProps) => {
  // ...
};
```

> **Common Pitfall:** Setting `Greet.defaultProps = { age: 21 }` on a function component will not work in React 19. React ignores this value at runtime, and TypeScript's `FunctionComponent` type no longer supports it.

## Class components

Class components still support `static defaultProps`. 

The recommended approach is to define your props type with required properties, and then define `static defaultProps`. TypeScript and JSX will automatically use `LibraryManagedAttributes` to make those props optional where you use the component.

```tsx
type GreetProps = {
  age: number;
};

class Greet extends React.Component<GreetProps> {
  static defaultProps = {
    age: 21,
  };

  render() {
    return <div>Hello, I am {this.props.age}</div>;
  }
}

// This works! `age` is optional when you use the component.
const el = <Greet />;
```

### Library authors: handling `LibraryManagedAttributes`

If you export your component's props type for other people to use, TypeScript will show `age` as required even though `defaultProps` makes it optional when using the component. 

`GreetProps` is your internal contract. JSX creates a separate external contract using `React.JSX.LibraryManagedAttributes`. 

If needed, you can compute this external contract explicitly:

```tsx
// Internal contract — do not export this
type GreetProps = {
  age: number;
};

class Greet extends React.Component<GreetProps> {
  static defaultProps = { age: 21 };
}

// External contract for your users
export type ApparentGreetProps = React.JSX.LibraryManagedAttributes<
  typeof Greet,
  GreetProps
>;
```

> **Note:** Most applications do not need this. Only library authors who re-export their component props types usually encounter this situation.
