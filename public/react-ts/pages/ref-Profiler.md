# <Profiler>

> **In this page:**
> - How to use `<Profiler>` to measure rendering performance programmatically.
> - What information the `onRender` callback provides.
> - Best practices for measuring different parts of your application.

`<Profiler>` lets you measure the rendering performance of a React tree programmatically.

```tsx
<Profiler id="App" onRender={onRender}>
  <App />
</Profiler>
```

## Reference

### `<Profiler>`

Wrap a component tree in a `<Profiler>` component to measure how long it takes to render.

```tsx
<Profiler id="App" onRender={onRender}>
  <App />
</Profiler>
```

#### Props

* `id`: A string that identifies the part of the user interface you are measuring.
* `onRender`: A callback function that React calls every time components within the profiled tree update. It receives information about what was rendered and how long it took.

#### Caveats

* Profiling adds extra performance overhead. Because of this, **profiling is disabled in production builds by default**. To use profiling in production, you must enable a special production build.

---

### `onRender` callback

React calls your `onRender` callback function with details about what was rendered.

```tsx
function onRender(
  id: string,
  phase: "mount" | "update" | "nested-update",
  actualDuration: number,
  baseDuration: number,
  startTime: number,
  commitTime: number
) {
  // Aggregate or log render timings...
}
```

#### Parameters

* `id`: The string `id` prop of the `<Profiler>` tree that just committed. This helps you identify which part of the tree updated if you use multiple profilers.
* `phase`: Tells you why the tree updated. It can be:
  * `"mount"`: The tree mounted for the first time.
  * `"update"`: The tree re-rendered due to a change in props, state, or Hooks.
  * `"nested-update"`: The tree re-rendered because a child component updated during render.
* `actualDuration`: The milliseconds spent rendering the `<Profiler>` and its descendants for the current update. This shows how well memoization (like `memo` and `useMemo`) is working. Ideally, this number should decrease significantly after the initial mount.
* `baseDuration`: The estimated milliseconds it would take to re-render the entire subtree without any memoization. It represents the worst-case rendering cost. Compare `actualDuration` against it to check if your optimizations work.
* `startTime`: A numeric timestamp for when React began rendering the current update.
* `commitTime`: A numeric timestamp for when React committed the current update. This value is shared across all profilers in a commit.

---

## Usage

### Measuring rendering performance programmatically

Wrap the `<Profiler>` component around any React tree to measure its performance.

```tsx
<App>
  <Profiler id="Sidebar" onRender={onRender}>
    <Sidebar />
  </Profiler>
  <PageContent />
</App>
```

It requires two props: an `id` string and an `onRender` callback function.

> **Common Pitfall:** Profiling adds performance overhead, so **it is disabled in production builds by default**. You must enable a special production build to use profiling in production.

> **Note:** `<Profiler>` gathers measurements programmatically. If you want an interactive tool, use the Profiler tab in React Developer Tools. Wrapped components also appear in the Component tracks of React Performance tracks.

---

### Measuring different parts of the application

You can use multiple `<Profiler>` components to measure different sections of your app:

```tsx
<App>
  <Profiler id="Sidebar" onRender={onRender}>
    <Sidebar />
  </Profiler>
  <Profiler id="Content" onRender={onRender}>
    <Content />
  </Profiler>
</App>
```

You can also nest `<Profiler>` components inside one another:

```tsx
<App>
  <Profiler id="Sidebar" onRender={onRender}>
    <Sidebar />
  </Profiler>
  <Profiler id="Content" onRender={onRender}>
    <Content>
      <Profiler id="Editor" onRender={onRender}>
        <Editor />
      </Profiler>
      <Preview />
    </Content>
  </Profiler>
</App>
```

> **Note:** Although `<Profiler>` is lightweight, use it only when needed because each instance adds CPU and memory overhead.
