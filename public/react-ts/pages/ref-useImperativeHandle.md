# useImperativeHandle

> **In this page:**
> - What `useImperativeHandle` is and how it customizes a ref handle.
> - How to use it in React with TypeScript.
> - When to use custom imperative methods versus regular props.

`useImperativeHandle` is a React Hook that lets you customize the handle exposed as a [ref](/learn/manipulating-the-dom-with-refs).

```ts
useImperativeHandle(ref, createHandle, dependencies?)
```

---

## Reference

### `useImperativeHandle(ref, createHandle, dependencies?)`

Call `useImperativeHandle` at the top level of your component to customize the ref handle it exposes:

```ts
import { useImperativeHandle } from 'react';
import type { Ref } from 'react';

interface MyInputHandle {
  focus: () => void;
}

interface MyInputProps {
  ref?: Ref<MyInputHandle>;
}

function MyInput({ ref }: MyInputProps) {
  useImperativeHandle(ref, () => {
    return {
      // ... your methods ...
    };
  }, []);
}
```

[See more examples below.](#usage)

#### Parameters

* `ref`: The `ref` you received as a prop in your component.
* `createHandle`: A function that takes no arguments and returns the ref handle you want to expose. This handle can have any type. Usually, it is an object with custom methods.
* **optional** `dependencies`: The list of all reactive values referenced inside `createHandle`. Reactive values include props, state, and other variables inside your component body. React compares each dependency using [`Object.is`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is). If a dependency changes, `createHandle` runs again, and the new handle is assigned to the ref.

> **Note:**
> Starting with React 19, `ref` is available directly as a prop. In React 18 and earlier, you needed [`forwardRef`](/reference/react/forwardRef).

#### Returns

`useImperativeHandle` returns `undefined`.

---

## Usage

### Exposing a custom ref handle to the parent component

To give a parent component access to a DOM node, you pass the `ref` prop directly to that node:

```ts
import type { Ref } from 'react';

interface MyInputProps {
  ref?: Ref<HTMLInputElement>;
}

function MyInput({ ref }: MyInputProps) {
  return <input ref={ref} />;
}
```

When you do this, the parent gets the raw `<input>` DOM node. 

Sometimes, you want to hide the raw DOM node and only expose specific functions. To do this, call `useImperativeHandle` at the top level of your component:

```ts
import { useImperativeHandle } from 'react';
import type { Ref } from 'react';

interface MyInputHandle {
  focus: () => void;
}

interface MyInputProps {
  ref?: Ref<MyInputHandle>;
}

function MyInput({ ref }: MyInputProps) {
  useImperativeHandle(ref, () => {
    return {
      // ... your methods ...
    };
  }, []);

  return <input />;
}
```

Notice that the `ref` prop is no longer attached directly to the `<input>` element.

Instead, keep the real browser DOM in a separate internal ref. Then use `useImperativeHandle` to expose only the methods you want the parent to call:

```ts
import { useRef, useImperativeHandle } from 'react';
import type { Ref } from 'react';

export interface MyInputHandle {
  focus: () => void;
  scrollIntoView: () => void;
}

interface MyInputProps {
  ref?: Ref<MyInputHandle>;
  placeholder?: string;
}

function MyInput({ ref, placeholder }: MyInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => {
    return {
      focus() {
        inputRef.current?.focus();
      },
      scrollIntoView() {
        inputRef.current?.scrollIntoView();
      },
    };
  }, []);

  return <input placeholder={placeholder} ref={inputRef} />;
}

export default MyInput;
```

Now, if a parent component gets a ref to `MyInput`, it can call `focus` and `scrollIntoView`. However, it cannot access the underlying `<input>` DOM node directly.

```tsx
import { useRef } from 'react';
import MyInput from './MyInput.js';
import type { MyInputHandle } from './MyInput.js';

export default function Form() {
  const ref = useRef<MyInputHandle>(null);

  function handleClick() {
    ref.current?.focus();
    // This will cause a TypeScript error because the DOM node isn't exposed:
    // ref.current.style.opacity = 0.5;
  }

  return (
    <form>
      <MyInput placeholder="Enter your name" ref={ref} />
      <button type="button" onClick={handleClick}>
        Edit
      </button>
    </form>
  );
}
```

```css
input {
  margin: 5px;
}
```

---

### Exposing your own imperative methods

The methods you expose do not have to match standard DOM methods. For example, a `Post` component can expose a custom `scrollAndFocusAddComment` method. This lets the parent `Page` scroll the comment list and focus the input field with a single click:

```tsx
import { useRef } from 'react';
import Post from './Post.js';
import type { PostHandle } from './Post.js';

export default function Page() {
  const postRef = useRef<PostHandle>(null);

  function handleClick() {
    postRef.current?.scrollAndFocusAddComment();
  }

  return (
    <>
      <button onClick={handleClick}>
        Write a comment
      </button>
      <Post ref={postRef} />
    </>
  );
}
```

```tsx
import { useRef, useImperativeHandle } from 'react';
import CommentList from './CommentList.js';
import AddComment from './AddComment.js';
import type { Ref } from 'react';
import type { CommentListHandle } from './CommentList.js';
import type { AddCommentHandle } from './AddComment.js';

export interface PostHandle {
  scrollAndFocusAddComment: () => void;
}

interface PostProps {
  ref?: Ref<PostHandle>;
}

function Post({ ref }: PostProps) {
  const commentsRef = useRef<CommentListHandle>(null);
  const addCommentRef = useRef<AddCommentHandle>(null);

  useImperativeHandle(ref, () => {
    return {
      scrollAndFocusAddComment() {
        commentsRef.current?.scrollToBottom();
        addCommentRef.current?.focus();
      }
    };
  }, []);

  return (
    <>
      <article>
        <p>Welcome to my blog!</p>
      </article>
      <CommentList ref={commentsRef} />
      <AddComment ref={addCommentRef} />
    </>
  );
}

export default Post;
```

```tsx
import { useRef, useImperativeHandle } from 'react';
import type { Ref } from 'react';

export interface CommentListHandle {
  scrollToBottom: () => void;
}

interface CommentListProps {
  ref?: Ref<CommentListHandle>;
}

function CommentList({ ref }: CommentListProps) {
  const divRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => {
    return {
      scrollToBottom() {
        const node = divRef.current;
        if (node) {
          node.scrollTop = node.scrollHeight;
        }
      }
    };
  }, []);

  const comments = [];
  for (let i = 0; i < 50; i++) {
    comments.push(<p key={i}>Comment #{i}</p>);
  }

  return (
    <div className="CommentList" ref={divRef}>
      {comments}
    </div>
  );
}

export default CommentList;
```

```tsx
import type { Ref } from 'react';

export type AddCommentHandle = HTMLInputElement;

interface AddCommentProps {
  ref?: Ref<AddCommentHandle>;
}

function AddComment({ ref }: AddCommentProps) {
  return <input placeholder="Add comment..." ref={ref} />;
}

export default AddComment;
```

```css
.CommentList {
  height: 100px;
  overflow: scroll;
  border: 1px solid black;
  margin-top: 20px;
  margin-bottom: 20px;
}
```

> **Common Pitfall:**
> **Do not overuse refs.** Use refs only for imperative actions that cannot be expressed as props—such as scrolling, focusing, triggering animations, or selecting text.
> 
> **If you can express something with props, do not use a ref.** For example, instead of exposing an imperative `{ open, close }` handle from a `Modal` component, pass an `isOpen` prop like `<Modal isOpen={isOpen} />`.
