# Forms and Events

> **In this page:**
> - How to type event handlers inline or separately in React with TypeScript.
> - How to handle form submissions and use type assertions for form inputs.
> - A reference list of common React event types.

## Inline Event Handlers

If performance is not an issue, inlining handlers is the easiest approach. You can use TypeScript's type inference and contextual typing automatically:

```tsx
const el = (
  <button
    onClick={(event) => {
      /* event will be correctly typed automatically! */
    }}
  />
);
```

## Separate Event Handlers

When you need to define your event handler separately, your IDE and TypeScript type definitions help with autocomplete. Here is an example of typing an `onChange` event for a form input:

```tsx
type State = {
  text: string;
};
class App extends React.Component<Props, State> {
  state = {
    text: "",
  };

  // typing on RIGHT hand side of =
  onChange = (e: React.FormEvent<HTMLInputElement>): void => {
    this.setState({ text: e.currentTarget.value });
  };
  render() {
    return (
      <div>
        <input type="text" value={this.state.text} onChange={this.onChange} />
      </div>
    );
  }
}
```

[View in the TypeScript Playground](https://www.typescriptlang.org/play/?jsx=2#code/JYWwDg9gTgLgBAJQKYEMDG8BmUIjgcilQ3wFgAoCtAGxQGc64BBMMOJADxiQDsATRsnQwAdAGFckHrxgAeCnDgBvAL4AaBcs2KA9Drg8IcMDjB1tcblwBccOjCjAeAcwDcmlRQB8W8ovso3HAAvL6KilYwtgBE0R7ulH5wepYAnmBOznAQPIgAkgDiABIAKnAAFij8dsB8SNmYIZo5YpUu9aEAFEi2QhgiAGLQIACiAG4ysqUAsgAyeTxgAK4wI9RIIDJeAJS2YxC1IT5KFjDlwHQidEgwAMowgUidSpacUewiaEtQRDwwJSgoM4biIxihqEt6iptglFCpYXBfnUoJ1tmFwkQYN9cp0LIpZHxgGMvHjwrInMt4DB0khgtFItE4GCIbSlGcLlcHtwRJEVNkeK0qsDgmzzpcWm1gXydCSkuE4LIdITiRYYR4KCogA)

### Alternative Event Handler Typing

Instead of typing the arguments and return values with `React.FormEvent<>` and `void`, you can alternatively apply types to the event handler itself:

```tsx
// typing on LEFT hand side of =
onChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
  this.setState({ text: e.currentTarget.value });
};
```

> **Deep Dive:** Why two ways to do the same thing?
> The first method uses an inferred method signature `(e: React.FormEvent<HTMLInputElement>): void` and the second method enforces a type of the delegate provided by `@types/react`. So `React.ChangeEventHandler<>` is simply a blessed typing by `@types/react`, whereas you can think of the inferred method as more artisanally hand-rolled. Either way it is a good pattern to know. [See our GitHub PR for more](https://github.com/typescript-cheatsheets/react/pull/24).

> **Note:** Starting with React v19.2.10 `FormEvent` and `FormEventHandler` are deprecated and should be replaced with `SubmitEvent` and `SubmitEventHandler`. The older event types will still work but trigger a deprecation message.

## Typing `onSubmit` with Uncontrolled Components in a Form

If you do not care about the type of the event, you can just use `React.SyntheticEvent`. If your target form has custom named inputs that you would like to access, you can use a type assertion:

```tsx
<form
  ref={formRef}
  onSubmit={(e: React.SyntheticEvent) => {
    e.preventDefault();
    const target = e.target as typeof e.target & {
      email: { value: string };
      password: { value: string };
    };
    const email = target.email.value; // typechecks!
    const password = target.password.value; // typechecks!
    // etc...
  }}
>
  <div>
    <label>
      Email:
      <input type="email" name="email" />
    </label>
  </div>
  <div>
    <label>
      Password:
      <input type="password" name="password" />
    </label>
  </div>
  <div>
    <input type="submit" value="Log in" />
  </div>
</form>
```

[View in the TypeScript Playground](https://www.typescriptlang.org/play/?jsx=2#code/JYWwDg9gTgLgBAJQKYEMDG8BmUIjgcilQ3wFgAoCtCAOwGctoRlM4BeRYmAOgFc6kLABQBKClVoM4AMSbs4o9gD4FFOHAA8mJmrhFMbAN7aozJJgC+u2gGVeAIxDAYRoUgBcndDxsBPGjAAFkgwwGgAogBuSAEiynCGuupI3GBE0QEAIuYovAA2MKIA3Elw1PTwMChQAOYh8ilVtfUodHAwvmBIEKyN1XXwAGQJpckgKMB5noZwkSh5vB5wDFDANDVwFiXk6rtwYK10AO7QACbTs-OLnitrG1ulDzu75VJI45PyTQPc7xN53DmCyQRTgAHowe1Okg0ME0ABrOgAQlKr3gBzoxzOX36IVShxOUFOgKuIPBkI6XVhMMRKOe6ghcBCaG4rN0Fis5CUug0p2AkW59M0eRQ9iQeUFe3U4Q+U1GmjWYF4lWhbAARH9Jmq4DQUCAkOrNXltWDJbsNGCRWKJTywXyBTz7Wb1BoreLnbsAAoEs7ueUaRXKqFddUYrFE7W6-Whn0R8Eei1um3PC1Ox38hOBlUhtV0BxOGDaoGLdUAGQgGzWJrNqYzFAtJhAgpEQA)

Of course, if you are making any sort of significant form, you should use [Formik](https://jaredpalmer.com/formik) or [React Hook Form](https://react-hook-form.com/), which are written in TypeScript.

## List of Event Types

| Event Type       | Description |
| ---------------- | ----------- |
| AnimationEvent   | CSS Animations. |
| ChangeEvent      | Changing the value of `<input>`, `<select>` and `<textarea>` element. |
| ClipboardEvent   | Using copy, paste and cut events. |
| CompositionEvent | Events that occur due to the user indirectly entering text (e.g. depending on Browser and PC setup, a popup window may appear with additional characters). |
| DragEvent        | Drag and drop interaction with a pointer device (e.g. mouse). |
| FocusEvent       | Event that occurs when elements get or lose focus. |
| FormEvent        | Event that occurs whenever a form or form element gets/loses focus, a form element value is changed or the form is submitted. |
| InvalidEvent     | Fired when validity restrictions of an input fail (e.g. `<input type="number" max="10">` and someone inserts number 20). |
| KeyboardEvent    | User interaction with the keyboard. Each event describes a single key interaction. |
| InputEvent       | Event that occurs before the value of `<input>`, `<select>` and `<textarea>` changes. |
| MouseEvent       | Events that occur due to the user interacting with a pointing device (e.g. mouse). |
| PointerEvent     | Events that occur due to user interaction with a variety of pointing devices such as mouse, pen/stylus, and touchscreen supporting multi-touch. Recommended unless developing for older browsers (IE10 or Safari 12). Extends UIEvent. |
| TouchEvent       | Events that occur due to the user interacting with a touch device. Extends UIEvent. |
| TransitionEvent  | CSS Transition. Not fully browser supported. Extends UIEvent. |
| UIEvent          | Base Event for Mouse, Touch and Pointer events. |
| WheelEvent       | Scrolling on a mouse wheel or similar input device. (Note: `wheel` event should not be confused with the `scroll` event). |
| SyntheticEvent   | The base event for all above events. Should be used when unsure about event type. |
