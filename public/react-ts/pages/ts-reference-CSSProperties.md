# CSSProperties

> **In this page:**
> - Learn how `CSSProperties` helps you type inline styles in React and TypeScript.
> - Understand how numbers, strings, vendor prefixes, and CSS variables work with `CSSProperties`.
> - See how to type individual CSS values and work with CSS-in-JS libraries.

`CSSProperties` is a TypeScript type for inline styles passed into the `style` prop. 

It comes from the [`csstype`](https://github.com/frenic/csstype) library. It covers every standard CSS property so you get autocompletion and value checking.

## Parameters

`CSSProperties` does not take any parameters.

## Usage

### Inline styles

You can use `CSSProperties` when passing inline styles directly to elements.

```tsx
function Banner() {
  return (
    <div style={{ backgroundColor: "papayawhip", padding: 16 }}>Hello</div>
  );
}
```

### Reusable style objects

You can pull style objects out to share them between elements. 

Annotate the object with `CSSProperties` so TypeScript checks your values:

```tsx
import { CSSProperties } from "react";

const card: CSSProperties = {
  borderRadius: 8,
  padding: 16,
  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1)",
};

function Card({ children }: { children: ReactNode }) {
  return <div style={card}>{children}</div>;
}
```

### Typing a `style` prop on your own component

If your component accepts and forwards a style object, type the prop as `CSSProperties` directly. This matches what standard HTML elements use:

```tsx
type BoxProps = {
  style?: CSSProperties;
  children?: ReactNode;
};

function Box({ style, children }: BoxProps) {
  return <div style={{ padding: 16, ...style }}>{children}</div>;
}
```

## Values: numbers vs strings

For properties that measure lengths, **numbers become pixels**. React adds `px` automatically. 

If you pass a string, React uses it as-is.

```tsx
<div style={{ width: 100 }} />       // Width becomes 100px
<div style={{ width: "100%" }} />    // Width becomes 100%
<div style={{ width: "10rem" }} />   // Width becomes 10rem
```

Some properties do not use units (such as `lineHeight`, `opacity`, `zIndex`, and `flexGrow`). Passing a number to these properties leaves it unitless.

## Vendor prefixes

Write vendor-prefixed properties in PascalCase instead of using leading hyphens:

```tsx
const style: CSSProperties = {
  WebkitTransform: "rotate(45deg)",
  MozAppearance: "none",
};
```

## Custom properties (CSS variables)

By default, `CSSProperties` does not allow arbitrary index keys. Writing a custom CSS variable directly causes a TypeScript error:

```tsx
// ❌ Type '{ "--accent": string; }' is not assignable to type 'CSSProperties'.
<div style={{ "--accent": "tomato" }} />
```

There are three common ways to fix this.

### 1. Type assertion (quickest)

You can cast the style object using `as CSSProperties`:

```tsx
<div style={{ "--accent": "tomato" } as CSSProperties} />
```

This works for quick one-off uses. However, you lose type-checking on the rest of the style object.

### 2. Intersection with an indexed type (recommended)

You can create a custom type that keeps normal type-checking while allowing any key that starts with `--`:

```tsx
type CSSPropertiesWithVars = CSSProperties & {
  [key: `--${string}`]: string | number;
};

const style: CSSPropertiesWithVars = {
  color: "white",
  "--accent": "tomato",
};

<div style={style} />;
```

### 3. Module augmentation (for a fixed set of variables)

If your project uses a specific set of CSS variables, you can augment `CSSProperties` once. This gives you autocompletion everywhere:

```tsx
// global.d.ts
import "react";

declare module "react" {
  interface CSSProperties {
    "--accent"?: string;
    "--spacing"?: string | number;
  }
}
```

After doing this, `style={{ "--accent": "tomato" }}` passes type-checking without any type assertions.

## Typing individual CSS values with `csstype`

If you want a prop that accepts only a single CSS value (such as a color or display value), import the [`csstype`](https://github.com/frenic/csstype) package and use the `Property` namespace:

```tsx
import type { Property } from "csstype";

type BadgeProps = {
  color?: Property.Color; // Accepts any valid CSS color
  display?: Property.Display;
};
```

`csstype` is already included with `@types/react`, so you do not need to install anything extra.

## CSS-in-JS libraries

Most CSS-in-JS libraries (such as Emotion, styled-components, Stitches, and vanilla-extract) augment `CSSProperties` on their own. 

This lets them support special features like nested selectors, pseudo-classes as object keys, or theme tokens. If your code accepts properties like `"&:hover"`, that feature comes from the library's augmentation, not from `@types/react` itself.
