# act

> **In this page:**
> - Learn how `act()` helps prepare components and process updates before tests make assertions.
> - See how to use `await act()` for rendering components and clicking buttons in tests.
> - Fix common environment setup warnings when writing tests with React.

`act` is a test helper to apply pending React updates before making assertions.

```tsx
await act(async actFn)
```

To prepare a component for assertions, wrap the code rendering it and performing updates inside an `await act()` call. This makes your test run closer to how React works in the browser.

> **Note:** You might find using `act()` directly a bit too verbose. To avoid some of the boilerplate, you could use a library like [React Testing Library](https://testing-library.com/docs/react-testing-library/intro), whose helpers are wrapped with `act()`.

---

## Reference

### `await act(async actFn)`

When writing UI tests, tasks like rendering, user events, or data fetching are units of interaction with a user interface. React provides a helper called `act()` that makes sure all updates related to these units have been processed and applied to the DOM before you make any checks.

The name `act` comes from the [Arrange-Act-Assert](https://wiki.c2.com/?ArrangeActAssert) pattern.

```tsx
it('renders with button disabled', async () => {
  await act(async () => {
    root.render(<TestComponent />)
  });
  expect(container.querySelector('button')).toBeDisabled();
});
```

> **Note:** We recommend using `act` with `await` and an `async` function. Although the sync version works in many cases, it doesn't work in all cases. Due to how React schedules updates internally, it is hard to predict when you can use the sync version. We will deprecate and remove the sync version in the future.

#### Parameters

* `async actFn`: An async function that wraps renders or user interactions for components being tested. Any updates triggered inside `actFn` are added to an internal queue and then applied together to the DOM. Because it is async, React also runs code that crosses async boundaries and flushes any scheduled updates.

#### Returns

`act` does not return anything.

## Usage

When testing a component, you can use `act` to make assertions about its output.

For example, suppose we have this `Counter` component. The usage examples below show how to test it:

```tsx
function Counter() {
  const [count, setCount] = useState(0);
  const handleClick = () => {
    setCount(prev => prev + 1);
  }

  useEffect(() => {
    document.title = `You clicked ${count} times`;
  }, [count]);

  return (
    <div>
      <p>You clicked {count} times</p>
      <button onClick={handleClick}>
        Click me
      </button>
    </div>
  )
}
```

### Rendering components in tests

To test the render output of a component, wrap the render inside `act()`:

```tsx
import {act} from 'react';
import ReactDOMClient from 'react-dom/client';
import Counter from './Counter';

it('can render and update a counter', async () => {
  const container = document.createElement('div');
  document.body.appendChild(container);

  // ✅ Render the component inside act().
  await act(() => {
    ReactDOMClient.createRoot(container).render(<Counter />);
  });

  const button = container.querySelector('button');
  const label = container.querySelector('p');
  expect(label.textContent).toBe('You clicked 0 times');
  expect(document.title).toBe('You clicked 0 times');
});
```

Here, we create a container, attach it to the document, and render the `Counter` component inside `act()`. This ensures the component renders and its effects run before we check the output.

### Dispatching events in tests

To test user events, wrap the event dispatch inside `act()`:

```tsx
import {act} from 'react';
import ReactDOMClient from 'react-dom/client';
import Counter from './Counter';

it('can render and update a counter', async () => {
  const container = document.createElement('div');
  document.body.appendChild(container);

  await act(async () => {
    ReactDOMClient.createRoot(container).render(<Counter />);
  });

  const button = container.querySelector('button');
  const label = container.querySelector('p');

  // ✅ Dispatch the event inside act().
  await act(async () => {
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });

  expect(label.textContent).toBe('You clicked 1 times');
  expect(document.title).toBe('You clicked 1 times');
});
```

Here, we render the component with `act`, and then dispatch the click event inside another `act()`. This ensures all updates from the event finish before we make assertions.

> **Common Pitfall:** Dispatching DOM events only works when the DOM container is added to the document. You can use a library like [React Testing Library](https://testing-library.com/docs/react-testing-library/intro) to reduce boilerplate code.

## Troubleshooting

### I'm getting an error: "The current testing environment is not configured to support act(...)"

Using `act` requires setting `global.IS_REACT_ACT_ENVIRONMENT=true` in your test environment. This ensures `act` is only used in a correct testing setup.

If you miss this setting, you will see an error like this:

```text
Warning: The current testing environment is not configured to support act(...)
```

To fix this, add the following line to your global setup file for React tests:

```ts
global.IS_REACT_ACT_ENVIRONMENT = true;
```

> **Note:** In testing frameworks like [React Testing Library](https://testing-library.com/docs/react-testing-library/intro), `IS_REACT_ACT_ENVIRONMENT` is already set for you automatically.
