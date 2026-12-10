# Add React to an Existing Project

> **In this page:**
> - How to add React to a whole section or subroute of an existing website.
> - How to set up a modular JavaScript environment with Vite.
> - How to render interactive React components inside specific parts of an existing HTML page.

> **Note:**
> If you want to build locally, you need to install [Node.js](https://nodejs.org/en/). While you can try React online or in a basic HTML file, most development tools require Node.js.

## Using React for an Entire Subroute of Your Existing Website

Imagine you have a website at `example.com` built with another technology like Ruby on Rails. You want all pages starting with `example.com/some-app/` to be built with React. 

Here is the recommended setup:

1. **Build your React app** using a [React-based framework](/learn/creating-a-react-app).
2. **Set the base path** to `/some-app` in your framework settings ([Next.js basePath docs](https://nextjs.org/docs/app/api-reference/config/next-config-js/basePath), [Gatsby path prefix docs](https://www.gatsbyjs.com/docs/how-to/previews-deploys-hosting/path-prefix/)).
3. **Configure your server or proxy** so that all requests under `/some-app/` go to your React app.

This approach lets your React app use the best practices built into modern frameworks. 

Many frameworks are full-stack and let your app use a server. If you cannot run JavaScript on a server, you can export static files (like static HTML, CSS, and JS) and serve them at `/some-app/`.

## Using React for Part of Your Existing Page

Suppose you have an existing page built with server tools like Rails or client tools like Backbone. You want to add interactive React components to specific places on that page. This is a very common approach!

You can do this in two steps:

1. **Set up a modular JavaScript environment.** This lets you use JSX syntax, split your code with `import` and `export`, and use packages from [npm](https://www.npmjs.com/).
2. **Render your React components** in the exact spots where you want them on the page.

### Step 1: Set up a modular JavaScript environment

A modular environment lets you write components across multiple files and use npm packages like React. How you set this up depends on your current project:

* **If your app already uses `import` statements:** Check if writing `<div />` causes a syntax error. If it does, you may need to [configure Babel with the React preset](https://babeljs.io/docs/babel-preset-react) to support JSX.
* **If your app does not compile JavaScript modules:** Set it up using [Vite](https://vite.dev/). Vite has integrations for backend frameworks like Rails, Django, and Laravel. If your framework is missing, follow the [Vite backend integration guide](https://vite.dev/guide/backend-integration.html).

To test your setup, run this command in your project folder:

```bash
npm install react react-dom
```

Next, add these lines to the top of your main JavaScript file (such as `index.js` or `main.js`):

```html
<!DOCTYPE html>
<html>
  <head><title>My app</title></head>
  <body>
    <!-- Your existing page content -->
    <div id="root"></div>
  </body>
</html>
```

```js
import { createRoot } from 'react-dom/client';

// Clear existing HTML content
document.body.innerHTML = '<div id="app"></div>';

// Render your React component instead
const root = createRoot(document.getElementById('app'));
root.render(<h1>Hello, world</h1>);
```

If your entire page content is replaced by "Hello, world!", your setup is working!

> **Note:**
> Setting up a modular JavaScript environment in an older project can feel challenging at first, but it is well worth it. If you get stuck, ask for help in our [community resources](/community) or the [Vite Chat](https://chat.vite.dev/).

### Step 2: Render React components anywhere on the page

In the previous test, you replaced the entire page content. In a real app, you want to keep your existing HTML and render React inside specific elements.

First, remove the test code that cleared `document.body`. 

Instead, open your HTML template and add a unique `id` attribute to the tag where you want your React component to live:

```html
<!-- ... somewhere in your html ... -->
<nav id="navigation"></nav>
<!-- ... more html ... -->
```

Next, find that HTML element using `document.getElementById` and pass it to `createRoot`:

```html
<!DOCTYPE html>
<html>
  <head><title>My app</title></head>
  <body>
    <p>This paragraph is part of HTML.</p>
    <nav id="navigation"></nav>
    <p>This paragraph is also part of HTML.</p>
  </body>
</html>
```

```js
import { createRoot } from 'react-dom/client';

function NavigationBar() {
  return <h1>Hello from React!</h1>;
}

const domNode = document.getElementById('navigation');
const root = createRoot(domNode);
root.render(<NavigationBar />);
```

Your original HTML content stays intact, and your `NavigationBar` React component appears right inside the `<nav id="navigation">` element. Read the [`createRoot` documentation](/reference/react-dom/client/createRoot#rendering-a-page-partially-built-with-react) to learn more.

When adding React to an existing project, start with small interactive components like buttons. Gradually move upward until your entire page uses React. If your whole page eventually runs on React, consider migrating to [a full React framework](/learn/creating-a-react-app).

## Using React Native in an Existing Native Mobile App

You can also add [React Native](https://reactnative.dev/) to existing native mobile apps. If you have an existing Android app (Java or Kotlin) or iOS app (Objective-C or Swift), follow the [React Native integration guide](https://reactnative.dev/docs/integration-with-existing-apps) to add React Native screens.
