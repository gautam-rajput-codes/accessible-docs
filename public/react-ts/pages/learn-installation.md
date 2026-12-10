# Installation

> **In this page:**
> - Learn how to try React instantly in your browser without installing anything.
> - Explore ways to start a new React app or add React to an existing project.
> - Understand how to build a React app from scratch or use recommended frameworks.

React is designed for gradual adoption. You can use as little or as much React as you need. Whether you want to test out React, add interactivity to an HTML page, or start a complex app, this guide will help you get started.

## Try React

You do not need to install anything to try React. You can edit code right in your browser.

```tsx
function Greeting({ name }: { name: string }) {
  return <h1>Hello, {name}</h1>;
}

export default function App() {
  return <Greeting name="world" />;
}
```

You can edit the code directly or open it in a new tab by pressing the "Fork" button in the upper right corner.

Most pages in the React documentation have sandboxes like this. Outside of the documentation, you can use online sandboxes such as [CodeSandbox](https://codesandbox.io/s/new), [StackBlitz](https://stackblitz.com/fork/react), or [CodePen](https://codepen.io/pen?template=QWYVwWN).

To try React locally on your computer, you can [download this HTML page](https://gist.githubusercontent.com/gaearon/0275b1e1518599bbeafcde4722e79ed1/raw/db72dcbf3384ee1708c4a07d3be79860db04bff0/example.html). Open it in your code editor and your web browser to see how it works.

## Creating a React App

If you want to start a new React app, we recommend using a full-stack React framework. You can learn more on the [Creating a React App](/learn/creating-a-react-app) page.

## Build a React App from Scratch

If a framework is not a good fit for your project, if you want to build your own custom setup, or if you simply want to learn how React works under the hood, you can [build a React app from scratch](/learn/build-a-react-app-from-scratch).

## Add React to an Existing Project

If you want to use React in an existing website or application built with other technologies, you can [add React to an existing project](/learn/add-react-to-an-existing-project).

> **Note:**
> ### Should I use Create React App?
> 
> No. Create React App is no longer maintained or recommended. For more details, read the official post on [Sunsetting Create React App](/blog/2025/02/14/sunsetting-create-react-app).

## Next Steps

Head over to the [Quick Start](/learn) guide to take a tour of the essential React concepts you will use every day.
