# Build a React app from Scratch

> **In this page:**
> - Learn why you might build a React app from scratch instead of using a framework.
> - Discover how to install build tools like Vite, Parcel, or Rsbuild.
> - Understand how to set up routing, data fetching, code-splitting, and performance patterns.

If your app has special needs, if you want to build your own custom setup, or if you simply want to learn how React works underneath, you can build a React app from scratch.

> **Deep Dive:**
> **Consider using a framework**
> 
> Starting from scratch is a simple way to learn React. However, building from scratch means you are building your own custom framework. As your app grows, you will need to solve complex problems like routing, data fetching, and server-side rendering (SSR) entirely on your own.
> 
> Frameworks recommended by React already solve these problems for you. They also help your app run faster by avoiding network request waterfalls.
> 
> Choose this path only if you are comfortable solving these advanced problems yourself. Otherwise, check out [Creating a React App](/learn/creating-a-react-app).

## Step 1: Install a build tool

To build an app from scratch, you first need a build tool. Popular choices include `vite`, `parcel`, and `rsbuild`. These tools bundle your code, provide a local development server, and help you deploy your app.

### Vite

[Vite](https://vite.dev/) is a fast and modern build tool for web projects.

```bash
npm create vite@latest my-app -- --template react-ts
```

Vite comes with helpful defaults and a rich plugin ecosystem for fast refresh, JSX, and TypeScript. It is already used by recommended frameworks like [React Router](https://reactrouter.com/start/framework/installation).

### Parcel

[Parcel](https://parceljs.org/) offers a great out-of-the-box experience that scales from small projects to large production apps.

```bash
npm install --save-dev parcel
```

Parcel supports fast refresh, JSX, and TypeScript automatically. See [Parcel's React recipe](https://parceljs.org/recipes/react/#getting-started) to get started.

### Rsbuild

[Rsbuild](https://rsbuild.dev/) is powered by Rspack and provides a smooth development experience for React apps with pre-tuned performance defaults.

```bash
npx create-rsbuild --template react
```

Rsbuild includes built-in support for fast refresh, JSX, TypeScript, and styling. See [Rsbuild's React guide](https://rsbuild.dev/guide/framework/react) to get started.

> **Note:**
> **Metro for React Native**
> 
> If you are starting from scratch with React Native, you will need to use [Metro](https://metrobundler.dev/), the JavaScript bundler for React Native. Metro supports iOS and Android bundling, but lacks many features found in web build tools. We recommend Vite, Parcel, or Rsbuild unless your project requires React Native.

## Step 2: Build Common Application Patterns

The build tools above create simple single-page apps (SPAs). They do not include routing, data fetching, or advanced styling by default. You must choose and configure these tools yourself.

### Routing

Routing decides which page or content to show when a user visits a specific URL. A good router handles nested routes, route parameters, and query parameters. Routers can be configured in your code or defined based on your folder structure.

Modern routers also connect with data fetching, code splitting, and page rendering to make your app load faster.

We suggest using:
- [React Router](https://reactrouter.com/start/data/custom)
- [Tanstack Router](https://tanstack.com/router/latest)

### Data Fetching

Fetching data from a server is essential for most apps. Proper data fetching requires handling loading states, error states, and caching the fetched data.

Data-fetching libraries handle the hard work of downloading and caching data so you can focus on your components. 

> **Note:** Fetching data directly inside components can cause slow network waterfalls. Whenever possible, prefetch data using router loaders or server rendering.

If you are fetching data from REST APIs, we suggest:
- [TanStack Query](https://tanstack.com/query/)
- [SWR](https://swr.vercel.app/)
- [RTK Query](https://redux-toolkit.js.org/rtk-query/overview)

If you are fetching data from GraphQL APIs, we suggest:
- [Apollo](https://www.apollographql.com/docs/react)
- [Relay](https://relay.dev/)

### Code-splitting

Code-splitting breaks your app into smaller bundles that load only when needed. As your app grows, downloading all code at once can slow down initial loading times.

Splitting code by route helps reduce initial load times and improves metrics like [Largest Contentful Paint](https://web.dev/articles/lcp).

For code-splitting instructions, see your build tool documentation:
- [Vite build optimizations](https://vite.dev/guide/features.html#build-optimizations)
- [Parcel code splitting](https://parceljs.org/features/code-splitting/)
- [Rsbuild code splitting](https://rsbuild.dev/guide/optimization/code-splitting)

### Improving Application Performance

Basic build tools create single-page apps (SPAs). As your app grows, you may want to add advanced rendering patterns like Server-Side Rendering (SSR), Static Site Generation (SSG), or React Server Components (RSC).

- **Single-page apps (SPA):** Load a single HTML page and update it dynamically as you interact with the app. Easy to start, but initial load times can be slower.
- **Streaming Server-side rendering (SSR):** Renders pages on the server and sends fully rendered HTML to the browser. Improves performance but is more complex to set up. See [Vite's SSR guide](https://vite.dev/guide/ssr).
- **Static site generation (SSG):** Generates static HTML files at build time. Great for performance. See [Vite's SSG guide](https://vite.dev/guide/ssr.html#pre-rendering-ssg).
- **React Server Components (RSC):** Mixes server-only and interactive components in a single tree. Requires advanced expertise. See [Parcel's RSC examples](https://github.com/parcel-bundler/rsc-examples).

Using the right rendering strategy for each route improves key performance metrics like [Time to First Byte](https://web.dev/articles/ttfb), [First Contentful Paint](https://web.dev/articles/fcp), and [Largest Contentful Paint](https://web.dev/articles/lcp).

### And more...

Building an app from scratch requires solving many interconnected problems. If you prefer not to build and maintain your own framework setup, you can [get started with a recommended framework](/learn/creating-a-react-app) that includes these features out of the box.
