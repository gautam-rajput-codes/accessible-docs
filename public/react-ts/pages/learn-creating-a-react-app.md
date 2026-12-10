> **In this page:**
> - Choosing a recommended full-stack React framework like Next.js, React Router, or Expo.
> - Exploring other frameworks and React's server architecture vision.
> - Learning how to start a React app from scratch if you prefer total control.

# Creating a React App

When you build a new app or website with React, we recommend starting with a framework. Frameworks help you deploy and scale your app easily.

However, if your app has unique needs, you want to build your own structure, or you want to learn the basics, you can also [build a React app from scratch](/learn/build-a-react-app-from-scratch).

## Full-stack frameworks

These recommended frameworks support all the features you need to deploy and scale your app in production. They use the latest React features and take full advantage of React’s architecture.

> **Note:**
> ### Full-stack frameworks do not require a server.
> 
> All the frameworks on this page support client-side rendering ([CSR](https://developer.mozilla.org/en-US/docs/Glossary/CSR)), single-page apps ([SPA](https://developer.mozilla.org/en-US/docs/Glossary/SPA)), and static-site generation ([SSG](https://developer.mozilla.org/en-US/docs/Glossary/SSG)). You can deploy these apps to a [CDN](https://developer.mozilla.org/en-US/docs/Glossary/CDN) or static hosting service without a server. 
> 
> These frameworks also let you add server-side rendering on individual routes when you need it. You can start with a client-only app. If your needs change later, you can add server features on specific pages without rewriting your app. Check your framework's documentation to learn how to configure this.

### Next.js (App Router)

[Next.js's App Router](https://nextjs.org/docs) is a React framework that uses React's architecture to build full-stack React apps.

To create a new Next.js app, run this command in your terminal:

```bash
npx create-next-app@latest
```

Next.js is maintained by [Vercel](https://vercel.com/). You can [deploy a Next.js app](https://nextjs.org/docs/app/building-your-application/deploying) to any hosting provider that supports Node.js or Docker containers, or to your own server. Next.js also supports [static export](https://nextjs.org/docs/app/building-your-application/deploying/static-exports) without a server.

### React Router (v7)

[React Router](https://reactrouter.com/start/framework/installation) is a popular routing library for React. You can pair it with Vite to create a full-stack React framework. It focuses on standard Web APIs and offers [ready-to-deploy templates](https://github.com/remix-run/react-router-templates) for different JavaScript platforms.

To create a new React Router project, run this command:

```bash
npx create-react-router@latest
```

React Router is maintained by [Shopify](https://www.shopify.com).

### Expo (for native apps)

[Expo](https://expo.dev/) is a React framework for creating Android, iOS, and web apps with native user interfaces. It provides an SDK for [React Native](https://reactnative.dev/) to make native mobile features easier to use.

To create a new Expo project, run this command:

```bash
npx create-expo-app@latest
```

If you are new to Expo, read the [Expo tutorial](https://docs.expo.dev/tutorial/introduction/). Expo is maintained by [Expo (the company)](https://expo.dev/about). Building apps with Expo is free, and you can submit them to app stores without restrictions. Expo also provides optional paid cloud services.

## Other frameworks

Other newer frameworks are also working toward our full-stack React vision:

- [TanStack Start (Beta)](https://tanstack.com/start/): A full-stack React framework powered by TanStack Router. It provides full-document server-side rendering (SSR), streaming, server functions, and bundling via Nitro and Vite.
- [RedwoodSDK](https://rwsdk.com/): A full-stack React framework with pre-installed packages and configuration to help you build web applications quickly.

> **Deep Dive:**
> ### Which features make up the React team’s full-stack architecture vision?
> 
> Next.js's App Router bundler implements the official [React Server Components specification](https://github.com/reactjs/rfcs/blob/main/text/0188-server-components.md). This lets you mix build-time, server-only, and interactive components in a single React component tree.
> 
> For example, you can write a server-only component as an `async` function that reads directly from a database or file system, then passes data to your interactive components:
> 
> ```js
> // This component runs *only* on the server (or during the build).
> async function Talks({ confId }) {
>   // 1. You are on the server, so you can query your data layer directly. No API endpoint required.
>   const talks = await db.Talks.findAll({ confId });
> 
>   // 2. Add rendering logic. This does not increase your browser JavaScript bundle size.
>   const videos = talks.map(talk => talk.video);
> 
>   // 3. Pass the data down to components that run in the browser.
>   return <SearchableVideoList videos={videos} />;
> }
> ```
> 
> Next.js's App Router also integrates [data fetching with Suspense](/blog/2022/03/29/react-v18#suspense-in-data-frameworks). This lets you show loading states (like skeleton placeholders) for different parts of your UI directly in your React tree:
> 
> ```js
> <Suspense fallback={<TalksLoading />}>
>   <Talks confId={conf.id} />
> </Suspense>
> ```
> 
> Server Components and Suspense are core React features, not exclusive to Next.js. However, adopting them requires implementation work at the framework level. The Next.js App Router is currently the most complete implementation. The React team is collaborating with bundler developers to make these features easier for other frameworks to adopt.

## Start From Scratch

If your app has special requirements, you want to build your own framework, or you want to learn how React works underneath, you can start from scratch.

Starting from scratch gives you full control, but you must choose your own tools for routing, data fetching, and other patterns. Recommended frameworks handle these details for you automatically.

If you want to build your own setup, read our guide on how to [build a React app from scratch](/learn/build-a-react-app-from-scratch). It explains how to set up a project using build tools like [Vite](https://vite.dev/), [Parcel](https://parceljs.org/), or [RSbuild](https://rsbuild.dev/).

---

*If you’re a framework author interested in being included on this page, [please let us know](https://github.com/reactjs/react.dev/issues/new?assignees=&labels=type%3A+framework&projects=&template=3-framework.yml&title=%5BFramework%5D%3A+).*
