# React Reference Overview

> **In this page:**
> - Explore core React features, hooks, and built-in components.
> - Learn about React DOM, React Compiler, and ESLint plugins.
> - Review the essential Rules of React for writing clean, reliable code.

This section provides detailed reference documentation for working with React. For a beginner introduction to React, please check the [Learn](/learn) section.

The React reference documentation is divided into helpful categories:

## React

Programmatic React features:

* [Hooks](/reference/react/hooks) - Use different React features from your components.
* [Components](/reference/react/components) - Built-in components that you can use in your JSX.
* [APIs](/reference/react/apis) - APIs that help you define components.
* [Directives](/reference/rsc/directives) - Provide instructions to bundlers compatible with React Server Components.

## React DOM

React DOM features only support web applications that run in the browser DOM environment:

* [Hooks](/reference/react-dom/hooks) - Hooks for web applications running in the browser.
* [Components](/reference/react-dom/components) - Built-in browser HTML and SVG components supported by React.
* [APIs](/reference/react-dom) - Methods supported only in web applications.
* [Client APIs](/reference/react-dom/client) - Render React components on the client (in the browser).
* [Server APIs](/reference/react-dom/server) - Render React components to HTML on the server.
* [Static APIs](/reference/react-dom/static) - Generate static HTML for React components.

## React Compiler

The React Compiler is a build-time optimization tool that automatically memoizes your React components and values:

* [Configuration](/reference/react-compiler/configuration) - Configuration options for the React Compiler.
* [Directives](/reference/react-compiler/directives) - Function-level directives to control compilation.
* [Compiling Libraries](/reference/react-compiler/compiling-libraries) - Guide for shipping pre-compiled library code.

## ESLint Plugin React Hooks

The [ESLint plugin for React Hooks](/reference/eslint-plugin-react-hooks) helps you follow the Rules of React:

* [Lints](/reference/eslint-plugin-react-hooks) - Detailed documentation for each lint rule with examples.

## Rules of React

React has rules for writing clear patterns that produce high-quality applications:

* [Components and Hooks must be pure](/reference/rules/components-and-hooks-must-be-pure) – Purity makes your code easier to understand and debug. It also lets React optimize your components automatically.
* [React calls Components and Hooks](/reference/rules/react-calls-components-and-hooks) – React manages rendering components and hooks when needed to give users a fast experience.
* [Rules of Hooks](/reference/rules/rules-of-hooks) – Hooks are JavaScript functions with strict rules about where you can call them.

## Legacy APIs

* [Legacy APIs](/reference/react/legacy) - Older APIs exported from the `react` package. They are not recommended for new code.
