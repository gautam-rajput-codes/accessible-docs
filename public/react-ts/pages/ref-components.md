# Built-in React Components

> **In this page:**
> - Learn about built-in components provided by React.
> - Discover how to group elements, measure performance, handle loading, and catch bugs.
> - Learn how to define your own custom components.

React provides special built-in components that you can use directly in your JSX to build your user interface.

## Built-in components

React comes with several built-in components for common tasks:

* [`<Fragment>`](/reference/react/Fragment) (or `<>...</>`): Group multiple JSX elements together without adding extra HTML nodes to the page.
* [`<Profiler>`](/reference/react/Profiler): Measure the rendering performance of your React component tree programmatically.
* [`<Suspense>`](/reference/react/Suspense): Display a loading fallback while your child components finish loading.
* [`<StrictMode>`](/reference/react/StrictMode): Turn on extra checks during development to help you catch bugs early.
* [`<Activity>`](/reference/react/Activity): Hide and restore the user interface and internal state of child components.
* [`<ViewTransition>`](/reference/react/ViewTransition): Animate changes across your component tree using Transitions and Suspense.

## Your own components

You can also [define your own components](/learn/your-first-component) as regular JavaScript or TypeScript functions.
