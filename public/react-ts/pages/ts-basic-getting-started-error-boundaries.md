# Error Boundaries

> **In this page:**
> - How to use the `react-error-boundary` package with built-in TypeScript support.
> - How to build your own custom error boundary component in TypeScript.

## Option 1: Using `react-error-boundary`

[React-error-boundary](https://github.com/bvaughn/react-error-boundary) is a lightweight, ready-to-use package for this scenario. It comes with built-in TypeScript support. 

Using this package helps you avoid writing class components, which are less common in modern React.

## Option 2: Writing Your Custom Error Boundary Component

If you prefer not to add a new npm package, you can write your own `ErrorBoundary` component.

```tsx
import React, { Component, ErrorInfo, ReactNode } from "react";

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(_: Error): State {
    // Update state so the next render will show the fallback UI.
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return <h1>Sorry.. there was an error</h1>;
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
```
