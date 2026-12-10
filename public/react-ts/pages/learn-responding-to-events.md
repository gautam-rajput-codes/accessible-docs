# Responding to Events

> **In this page:**
> - Learn how to add event handlers to your JSX and write them cleanly.
> - Understand how events bubble up (propagate) and how to stop them.
> - Discover how to prevent default browser behavior and handle side effects.

React lets you add **event handlers** to your JSX. Event handlers are functions that run when users interact with your app—such as clicking buttons, hovering over elements, or typing into form inputs.

## Adding Event Handlers

To add an event handler, you define a function inside your component and pass it as a prop to an HTML tag (like `<button>`). 

Here is a button that does not do anything yet:

```tsx
export default function Button() {
  return (
    <button>
      I don't do anything
    </button>
  );
}
```

You can make it show a message when clicked in three simple steps:

1. Create a function named `handleClick` inside your `Button` component.
2. Put your logic inside that function (for example, using `alert`).
3. Add `onClick={handleClick}` to your `<button>` tag.

```tsx
export default function Button() {
  function handleClick() {
    alert('You clicked me!');
  }

  return (
    <button onClick={handleClick}>
      Click me
    </button>
  );
}
```

```css
button { margin-right: 10px; }
```

By convention, event handler names start with `handle` followed by the event name (such as `handleClick` or `handleMouseEnter`).

You can also write event handlers inline using an arrow function:

```tsx
<button onClick={() => {
  alert('You clicked me!');
}}>
  Click me
</button>
```

Inline handlers are convenient for very short pieces of code.

> **Common Pitfall:**
> 
> When passing an event handler, pass the function itself—**do not call it**.
> 
> | Correct (Passing a function) | Incorrect (Calling a function immediately) |
> | ---------------------------- | ------------------------------------------ |
> | `<button onClick={handleClick}>` | `<button onClick={handleClick()}>` |
> | `<button onClick={() => alert('hi')}>` | `<button onClick={alert('hi')}>` |
> 
> If you add parentheses like `handleClick()`, JavaScript runs the function **immediately** when the component renders, long before anyone clicks the button!

### Reading Props in Event Handlers

Because event handlers are declared inside components, they have direct access to component props. 

```tsx
type AlertButtonProps = {
  message: string;
  children: React.ReactNode;
};

function AlertButton({ message, children }: AlertButtonProps) {
  return (
    <button onClick={() => alert(message)}>
      {children}
    </button>
  );
}

export default function Toolbar() {
  return (
    <div>
      <AlertButton message="Playing!">
        Play Movie
      </AlertButton>
      <AlertButton message="Uploading!">
        Upload Image
      </AlertButton>
    </div>
  );
}
```

```css
button { margin-right: 10px; }
```

### Passing Event Handlers as Props

Often, parent components need to control what a child component does when clicked. For example, a generic `Button` component might be used to either play a movie or upload an image.

You can pass the event handler function down as a prop:

```tsx
type ButtonProps = {
  onClick: () => void;
  children: React.ReactNode;
};

function Button({ onClick, children }: ButtonProps) {
  return (
    <button onClick={onClick}>
      {children}
    </button>
  );
}

type PlayButtonProps = {
  movieName: string;
};

function PlayButton({ movieName }: PlayButtonProps) {
  function handlePlayClick() {
    alert(`Playing ${movieName}!`);
  }

  return (
    <Button onClick={handlePlayClick}>
      Play "{movieName}"
    </Button>
  );
}

function UploadButton() {
  return (
    <Button onClick={() => alert('Uploading!')}>
      Upload Image
    </Button>
  );
}

export default function Toolbar() {
  return (
    <div>
      <PlayButton movieName="Kiki's Delivery Service" />
      <UploadButton />
    </div>
  );
}
```

```css
button { margin-right: 10px; }
```

### Naming Event Handler Props

When building your own components, you can name event handler props whatever you like. By convention, start them with `on`, such as `onSmash` or `onPlayMovie`.

```tsx
type ButtonProps = {
  onSmash: () => void;
  children: React.ReactNode;
};

function Button({ onSmash, children }: ButtonProps) {
  return (
    <button onClick={onSmash}>
      {children}
    </button>
  );
}

export default function App() {
  return (
    <div>
      <Button onSmash={() => alert('Playing!')}>
        Play Movie
      </Button>
      <Button onSmash={() => alert('Uploading!')}>
        Upload Image
      </Button>
    </div>
  );
}
```

```css
button { margin-right: 10px; }
```

> **Note:**
> 
> Always use real HTML tags like `<button>` for click actions rather than `<div>`. Real buttons include important built-in accessibility features like keyboard navigation and focus management.

## Event Propagation

When you click an element inside a container, the click event fires on the element first, and then bubbles up (propagates) to its parent elements.

```tsx
export default function Toolbar() {
  return (
    <div className="Toolbar" onClick={() => {
      alert('You clicked on the toolbar!');
    }}>
      <button onClick={() => alert('Playing!')}>
        Play Movie
      </button>
      <button onClick={() => alert('Uploading!')}>
        Upload Image
      </button>
    </div>
  );
}
```

```css
.Toolbar {
  background: #aaa;
  padding: 5px;
}
button { margin: 5px; }
```

If you click a button, its handler runs first, followed by the toolbar `<div>`'s handler.

### Stopping Propagation

Every event handler receives an event object as its first argument, usually named `e`. You can call `e.stopPropagation()` to stop the event from bubbling up to parent components:

```tsx
type ButtonProps = {
  onClick: () => void;
  children: React.ReactNode;
};

function Button({ onClick, children }: ButtonProps) {
  return (
    <button onClick={e => {
      e.stopPropagation();
      onClick();
    }}>
      {children}
    </button>
  );
}

export default function Toolbar() {
  return (
    <div className="Toolbar" onClick={() => {
      alert('You clicked on the toolbar!');
    }}>
      <Button onClick={() => alert('Playing!')}>
        Play Movie
      </Button>
      <Button onClick={() => alert('Uploading!')}>
        Upload Image
      </Button>
    </div>
  );
}
```

```css
.Toolbar {
  background: #aaa;
  padding: 5px;
}
button { margin: 5px; }
```

> **Deep Dive:**
> 
> #### Capture Phase Events
> 
> If you ever need to catch events on child elements before propagation starts (such as for global analytics), you can append `Capture` to the event name, like `onClickCapture`. Events travel down during the capture phase before bubbling back up.

### Preventing Default Behavior

Some HTML elements have built-in browser behaviors. For example, clicking a submit button inside a `<form>` refreshes the entire page by default. 

You can prevent this default behavior by calling `e.preventDefault()`:

```tsx
export default function Signup() {
  return (
    <form onSubmit={e => {
      e.preventDefault();
      alert('Submitting!');
    }}>
      <input />
      <button>Send</button>
    </form>
  );
}
```

```css
button { margin-left: 5px; }
```

> **Note:**
> - `e.stopPropagation()` stops events from triggering parent handlers.
> - `e.preventDefault()` stops default browser actions (like page reloads on form submit).

## Can Event Handlers Have Side Effects?

Yes! Event handlers are the primary place in React where side effects belong. Unlike rendering functions, event handlers do not need to be pure. They can update values, change state, or trigger network requests.

## Key Takeaways

- Handle events by passing a function as a prop (like `onClick={handleClick}`).
- Pass functions, **do not call them** (avoid `onClick={handleClick()}`).
- Event handlers can access props because they are defined inside components.
- Name custom event handler props starting with `on` (such as `onPlayMovie`).
- Stop event bubbling by calling `e.stopPropagation()`.
- Stop default browser actions by calling `e.preventDefault()`.

## Practice

### Fix an Event Handler

Clicking this button is supposed to toggle the page background color between black and white, but nothing happens. Fix the error.

```tsx
export default function LightSwitch() {
  function handleClick() {
    let bodyStyle = document.body.style;
    if (bodyStyle.backgroundColor === 'black') {
      bodyStyle.backgroundColor = 'white';
    } else {
      bodyStyle.backgroundColor = 'black';
    }
  }

  return (
    <button onClick={handleClick()}>
      Toggle the lights
    </button>
  );
}
```

#### Solution

Remove the parentheses from `handleClick()` so the function is passed instead of called immediately:

```tsx
export default function LightSwitch() {
  function handleClick() {
    let bodyStyle = document.body.style;
    if (bodyStyle.backgroundColor === 'black') {
      bodyStyle.backgroundColor = 'white';
    } else {
      bodyStyle.backgroundColor = 'black';
    }
  }

  return (
    <button onClick={handleClick}>
      Toggle the lights
    </button>
  );
}
```

### Wire Up the Events

Connect the `ColorSwitch` button to its `onChangeColor` prop, and ensure clicking it does not trigger the parent's page click counter.

```tsx
type ColorSwitchProps = {
  onChangeColor: () => void;
};

export default function ColorSwitch({
  onChangeColor
}: ColorSwitchProps) {
  return (
    <button onClick={e => {
      e.stopPropagation();
      onChangeColor();
    }}>
      Change color
    </button>
  );
}
```
