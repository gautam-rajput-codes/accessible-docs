# Legacy React APIs

> **In this page:**
> - Learn about older React APIs that are not recommended for new code.
> - See alternatives for legacy class components and element manipulation functions.
> - Review APIs that were completely removed in React 19.

## Overview

These APIs are exported from the `react` package. However, they are not recommended for use in newly written code. Please check the linked individual API pages for suggested modern alternatives.

## Legacy APIs

Here are the legacy APIs still available:

* **`Children`**: Lets you manipulate and transform the JSX received as the `children` prop. [See alternatives.](/reference/react/Children#alternatives)
* **`cloneElement`**: Lets you create a React element using another element as a starting point. [See alternatives.](/reference/react/cloneElement#alternatives)
* **`Component`**: Lets you define a React component as a JavaScript class. [See alternatives.](/reference/react/Component#alternatives)
* **`createElement`**: Lets you create a React element. Typically, you should use JSX instead.
* **`createRef`**: Creates a ref object which can contain an arbitrary value. [See alternatives.](/reference/react/createRef#alternatives)
* **`forwardRef`**: Lets your component expose a DOM node to a parent component using a [ref.](/learn/manipulating-the-dom-with-refs)
* **`isValidElement`**: Checks whether a value is a React element. Typically used with [`cloneElement`.](/reference/react/cloneElement)
* **`PureComponent`**: Similar to [`Component`](/reference/react/Component), but it skips re-renders when props are the same. [See alternatives.](/reference/react/PureComponent#alternatives)

## Removed APIs

These APIs were removed in React 19:

* **`createFactory`**: Use JSX instead.
* **Class Components (`static contextTypes`)**: Use [`static contextType`](#static-contexttype) instead.
* **Class Components (`static childContextTypes`)**: Use [`static contextType`](#static-contexttype) instead.
* **Class Components (`static getChildContext`)**: Use [`Context`](/reference/react/createContext#provider) instead.
* **Class Components (`static propTypes`)**: Use a type system like [TypeScript](https://www.typescriptlang.org/) instead.
* **Class Components (`this.refs`)**: Use [`createRef`](/reference/react/createRef) instead.
