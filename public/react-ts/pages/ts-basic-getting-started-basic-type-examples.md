# Typing Component Props

> **In this page:**
> - Learn how to type basic React component props like strings, numbers, arrays, and functions.
> - Explore advanced React prop types like `React.ReactNode`, `CSSProperties`, and event handlers.
> - Compare TypeScript `type` aliases and `interface` declarations.

This guide helps React developers quickly learn how to use TypeScript with component props.

## Basic Prop Types Examples

TypeScript lets you define the exact shape of your component's props using a `type` alias or an `interface`. 

Here is a quick reference showing common TypeScript types used in React apps:

```tsx
type AppProps = {
  message: string;
  count: number;
  disabled: boolean;
  /** array of strings */
  names: string[];
  /** string literals to specify exact string values, with a union type */
  status: "waiting" | "success";
  /** an object with known properties */
  obj: {
    id: string;
    title: string;
  };
  /** array of objects */
  objArr: {
    id: string;
    title: string;
  }[];
  /** any non-primitive value (rarely used as a placeholder) */
  obj2: object;
  /** an interface with no required properties */
  obj3: {};
  /** a dictionary object with any number of properties of the same type */
  dict1: {
    [key: string]: MyTypeHere;
  };
  dict2: Record<string, MyTypeHere>; // same as dict1
  /** function that does not take or return anything */
  onClick: () => void;
  /** function that takes a number ID */
  onChange: (id: number) => void;
  /** function that takes an input change event */
  onChangeEvent: (event: React.ChangeEvent<HTMLInputElement>) => void;
  /** alternative function syntax that takes a button click event */
  onClickEvent(event: React.MouseEvent<HTMLButtonElement>): void;
  /** any function (not recommended) */
  onSomething: Function;
  /** an optional prop */
  optional?: OptionalType;
  /** state setter function from `useState` */
  setState: React.Dispatch<React.SetStateAction<number>>;
};
```

### `object` as the non-primitive type

The `object` type can be confusing. It does not mean "any JavaScript object." Instead, it means "any non-primitive type." 

- It represents anything that is **not** a `number`, `bigint`, `string`, `boolean`, `symbol`, `null`, or `undefined`.
- You will rarely need to use `object` in regular React components.

### Empty interface, `{}` and `Object`

An empty interface (`{}`), an empty type (`{}`), and `Object` all represent "any non-nullish value." They do **not** mean "an empty object." 

> **Common Pitfall:** Using these types often leads to bugs and confusion. It is usually best to avoid them.

```ts
interface AnyNonNullishValue {} 

let value: AnyNonNullishValue;

// These are allowed:
value = 1;
value = "foo";
value = () => alert("foo");
value = {};
value = { foo: "bar" };

// These cause errors:
value = undefined;
value = null;
```

## Useful React Prop Type Examples

Some components accept other React elements, styles, or handle form events. Here are the types you need for those cases:

```tsx
export declare interface AppProps {
  /** Best choice: accepts anything React can render */
  children?: React.ReactNode;
  /** A single React element */
  childrenElement: React.JSX.Element;
  /** To pass through style props */
  style?: React.CSSProperties;
  /** Form events where the generic parameter is the target type */
  onChange?: React.FormEventHandler<HTMLInputElement>;
  /** Impersonate button props without forwarding its ref */
  props: Props & React.ComponentPropsWithoutRef<"button">;
  /** Impersonate component props and forward its ref */
  props2: Props & React.ComponentPropsWithRef<MyButtonWithForwardRef>;
}
```

> **Deep Dive:** What is the difference between `React.JSX.Element` and `React.ReactNode`?
> - `React.JSX.Element` is the object returned when you call `React.createElement`.
> - `React.ReactNode` is much broader. It includes everything a component can possibly return (elements, strings, numbers, fragments, `null`, and `undefined`).

## Types vs Interfaces

A common question in TypeScript is: *Should I use `type` or `interface` for my props?*

### Summary Rule of Thumb

> Use `interface` until you need a feature of `type`.

### Detailed Guidance

Here are some helpful guidelines:

- Use `interface` when authoring a public library API. This allows consumers to extend your types using declaration merging if definitions are missing.
- Use `type` for your React Component Props and State for consistency.
- Types are required when you need union types (e.g., `type Status = "idle" | "loading"`).

### Quick Comparison Table

| Feature | Type | Interface |
| :--- | :---: | :---: |
| Can describe functions | ✅ | ✅ |
| Can describe constructors | ✅ | ✅ |
| Can describe tuples | ✅ | ✅ |
| Can be extended by interfaces | ⚠️ | ✅ |
| Can be extended by classes | ❌ | ✅ |
| Can be implemented by classes (`implements`) | ⚠️ | ✅ |
| Can intersect another one of its kind | ✅ | ⚠️ |
| Can create a union with another one | ✅ | ❌ |
| Can create mapped types | ✅ | ❌ |
| Expands in error messages | ✅ | ❌ |
| Can be augmented via declaration merging | ❌ | ✅ |
| Can be recursive | ⚠️ | ✅ |

*(⚠️ = works in some cases)*

## Key Takeaways

- Define component props clearly using a `type` alias or an `interface`.
- Use `React.ReactNode` for generic `children` props so your components accept text, numbers, and elements.
- Use `interface` by default, but use `type` when you need unions or mapped types.
