# Passing Props to a Component

> **In this page:**
> * How to pass props from a parent component to a child component
> * How to read and destructure props in TypeScript and React
> * How to use default values, spread syntax, and the `children` prop

> **Introduction:**
> React components use **props** to communicate with each other. A parent component can pass information to its child components by giving them props. Props are similar to HTML attributes, but you can pass any JavaScript or TypeScript value through them, including objects, arrays, and functions.

## Familiar Props

Props are the information you pass to a JSX tag. For example, `className`, `src`, `alt`, `width`, and `height` are props you can pass to an `<img>` tag:

```tsx
function Avatar() {
  return (
    <img
      className="avatar"
      src="https://react.dev/images/docs/scientists/1bX5QH6.jpg"
      alt="Lin Lanying"
      width={100}
      height={100}
    />
  );
}

export default function Profile() {
  return (
    <Avatar />
  );
}
```

The props you pass to built-in HTML tags like `<img>` are predefined. But you can pass custom props to your own components, such as `<Avatar>`, to customize them.

## Passing Props to a Component

Imagine your `Profile` component does not pass any props to its child component, `Avatar`:

```tsx
export default function Profile() {
  return (
    <Avatar />
  );
}
```

You can give `Avatar` props in two simple steps.

### Step 1: Pass props to the child component

Pass props to `Avatar` by adding them like HTML attributes. For example, let's pass an object named `person` and a number named `size`:

```tsx
export default function Profile() {
  return (
    <Avatar
      person={{ name: 'Lin Lanying', imageId: '1bX5QH6' }}
      size={100}
    />
  );
}
```

> **Note:** If double curly braces after `person=` look unusual, remember they are simply a JavaScript object placed inside the JSX curly braces.

### Step 2: Read props inside the child component

You can read these props inside the `Avatar` component by listing their names inside curly braces `({ person, size })` right after `function Avatar`.

In TypeScript, you can also define an interface or type for your props to make your code type-safe:

```tsx
interface Person {
  name: string;
  imageId: string;
}

interface AvatarProps {
  person: Person;
  size: number;
}

function Avatar({ person, size }: AvatarProps) {
  // person and size are available here!
}
```

Here is a complete example using multiple avatars with different props:

```tsx
import { getImageUrl } from './utils.js';

interface Person {
  name: string;
  imageId: string;
}

interface AvatarProps {
  person: Person;
  size: number;
}

function Avatar({ person, size }: AvatarProps) {
  return (
    <img
      className="avatar"
      src={getImageUrl(person)}
      alt={person.name}
      width={size}
      height={size}
    />
  );
}

export default function Profile() {
  return (
    <div>
      <Avatar
        size={100}
        person={{
          name: 'Katsuko Saruhashi',
          imageId: 'YfeOqp2'
        }}
      />
      <Avatar
        size={80}
        person={{
          name: 'Aklilu Lemma',
          imageId: 'OKS67lh'
        }}
      />
      <Avatar
        size={50}
        person={{
          name: 'Lin Lanying',
          imageId: '1bX5QH6'
        }}
      />
    </div>
  );
}
```

Props let you think about parent and child components independently. You can change the `person` or `size` in `Profile` without worrying about how `Avatar` uses them.

You can think of props like adjustable knobs. In JavaScript and TypeScript, props are the sole argument passed to your component function. React components accept a single `props` object:

```tsx
function Avatar(props: { person: Person; size: number }) {
  let person = props.person;
  let size = props.size;
  // ...
}
```

Usually, you destructure the `props` object directly in the parameter list so you don't have to write `props.` every time.

> **Common Pitfall:**
> Don't forget the pair of curly braces `{` and `}` inside the parentheses `(` and `)` when declaring your props:
> 
> ```tsx
> function Avatar({ person, size }: AvatarProps) {
>   // ...
> }
> ```
> 
> This syntax is called **destructuring**. It unpacks the properties from the object passed into the function.

## Specifying a Default Value for a Prop

If you want a prop to have a default value when no value is provided, add `=` and the default value right after the parameter:

```tsx
function Avatar({ person, size = 100 }: { person: Person; size?: number }) {
  // ...
}
```

Now, if `<Avatar person={...} />` is rendered without a `size` prop, `size` defaults to `100`.

> **Note:** The default value is used only when the prop is completely missing or set to `undefined`. If you pass `null` or `0`, the default value is **not** used.

## Forwarding Props with the JSX Spread Syntax

Sometimes, passing props can feel repetitive:

```tsx
function Profile({ person, size, isSepia, thickBorder }) {
  return (
    <div className="card">
      <Avatar
        person={person}
        size={size}
        isSepia={isSepia}
        thickBorder={thickBorder}
      />
    </div>
  );
}
```

When a component forwards all its props to a child without using them directly, you can use the concise **spread syntax** (`...props`):

```tsx
function Profile(props) {
  return (
    <div className="card">
      <Avatar {...props} />
    </div>
  );
}
```

> **Deep Dive:**
> Use spread syntax with caution. If you use it in every component, it may hide which props your components actually rely on. Often, it is better to split your components and pass children as JSX.

## Passing JSX as Children

In React, you can nest built-in HTML tags:

```tsx
<div>
  <img />
</div>
```

You can also nest your own custom components the exact same way:

```tsx
<Card>
  <Avatar />
</Card>
```

When you nest content inside a component tag, the parent component receives that content in a prop named `children`. 

Here is how a `Card` component receives and renders its `children`:

```tsx
import Avatar from './Avatar.js';

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="card">
      {children}
    </div>
  );
}

export default function Profile() {
  return (
    <Card>
      <Avatar
        size={100}
        person={{
          name: 'Katsuko Saruhashi',
          imageId: 'YfeOqp2'
        }}
      />
    </Card>
  );
}
```

You can think of a component with a `children` prop as having an empty slot or "hole" that its parent can fill with any JSX.

## How Props Change Over Time

Props are not always static. A component may receive different props over time. 

For example, a clock component might receive a changing `time` prop every second and a `color` prop when the user picks a new color:

```tsx
export default function Clock({ color, time }: { color: string; time: string }) {
  return (
    <h1 style={{ color: color }}>
      {time}
    </h1>
  );
}
```

Props are **immutable** (unchangeable) snapshots. Every render receives a fresh set of props. 

> **Important:**
> Never try to modify your props directly inside a component. When you need to respond to user input or interactive changes, use **state** instead.

---

## Key Takeaways

* To pass props, add them to JSX attributes just like HTML.
* To read props, destructure them inside your component parameters, like `function Avatar({ person, size })`.
* Specify default values using `= value` in your destructuring parameters.
* Forward props cleanly using the spread syntax (`<Avatar {...props} />`).
* Nested JSX inside a component tag is automatically passed as the `children` prop.
* Props are read-only snapshots; use state when you need interactivity.

---

## Practice

### Challenge 1: Extract a Component

Extract a reusable `Profile` component out of the `Gallery` component below to remove duplicate markup.

```tsx
import { getImageUrl } from './utils.js';

export default function Gallery() {
  return (
    <div>
      <h1>Notable Scientists</h1>
      <section className="profile">
        <h2>Maria Skłodowska-Curie</h2>
        <img
          className="avatar"
          src={getImageUrl('szV5sdG')}
          alt="Maria Skłodowska-Curie"
          width={70}
          height={70}
        />
        <ul>
          <li>
            <b>Profession: </b>
            physicist and chemist
          </li>
          <li>
            <b>Awards: 4 </b>
            (Nobel Prize in Physics, Nobel Prize in Chemistry, Davy Medal, Matteucci Medal)
          </li>
          <li>
            <b>Discovered: </b>
            polonium (chemical element)
          </li>
        </ul>
      </section>
      <section className="profile">
        <h2>Katsuko Saruhashi</h2>
        <img
          className="avatar"
          src={getImageUrl('YfeOqp2')}
          alt="Katsuko Saruhashi"
          width={70}
          height={70}
        />
        <ul>
          <li>
            <b>Profession: </b>
            geochemist
          </li>
          <li>
            <b>Awards: 2 </b>
            (Miyake Prize for geochemistry, Tanaka Prize)
          </li>
          <li>
            <b>Discovered: </b>
            a method for measuring carbon dioxide in seawater
          </li>
        </ul>
      </section>
    </div>
  );
}
```

#### Solution

Here is how you can extract the `Profile` component:

```tsx
import { getImageUrl } from './utils.js';

interface ProfileProps {
  imageId: string;
  name: string;
  profession: string;
  awards: string[];
  discovery: string;
  imageSize?: number;
}

function Profile({
  imageId,
  name,
  profession,
  awards,
  discovery,
  imageSize = 70
}: ProfileProps) {
  return (
    <section className="profile">
      <h2>{name}</h2>
      <img
        className="avatar"
        src={getImageUrl(imageId)}
        alt={name}
        width={imageSize}
        height={imageSize}
      />
      <ul>
        <li><b>Profession:</b> {profession}</li>
        <li>
          <b>Awards: {awards.length} </b>
          ({awards.join(', ')})
        </li>
        <li>
          <b>Discovered: </b>
          {discovery}
        </li>
      </ul>
    </section>
  );
}

export default function Gallery() {
  return (
    <div>
      <h1>Notable Scientists</h1>
      <Profile
        imageId="szV5sdG"
        name="Maria Skłodowska-Curie"
        profession="physicist and chemist"
        discovery="polonium (chemical element)"
        awards={[
          'Nobel Prize in Physics',
          'Nobel Prize in Chemistry',
          'Davy Medal',
          'Matteucci Medal'
        ]}
      />
      <Profile
        imageId="YfeOqp2"
        name="Katsuko Saruhashi"
        profession="geochemist"
        discovery="a method for measuring carbon dioxide in seawater"
        awards={[
          'Miyake Prize for geochemistry',
          'Tanaka Prize'
        ]}
      />
    </div>
  );
}
```

### Challenge 2: Adjust Image Size Based on a Prop

Update the `Avatar` component so that if `size` is less than or equal to `90`, it requests a small thumbnail (`'s'`), and if it is larger, it requests a big thumbnail (`'b'`).

```tsx
import { getImageUrl } from './utils.js';

interface Person {
  name: string;
  imageId: string;
}

function Avatar({ person, size }: { person: Person; size: number }) {
  return (
    <img
      className="avatar"
      src={getImageUrl(person, 'b')}
      alt={person.name}
      width={size}
      height={size}
    />
  );
}

export default function Profile() {
  return (
    <Avatar
      size={40}
      person={{
        name: 'Gregorio Y. Zara',
        imageId: '7vQD0fP'
      }}
    />
  );
}
```

#### Solution

```tsx
import { getImageUrl } from './utils.js';

interface Person {
  name: string;
  imageId: string;
}

function Avatar({ person, size }: { person: Person; size: number }) {
  let thumbnailSize = size <= 90 ? 's' : 'b';
  return (
    <img
      className="avatar"
      src={getImageUrl(person, thumbnailSize)}
      alt={person.name}
      width={size}
      height={size}
    />
  );
}

export default function Profile() {
  return (
    <>
      <Avatar
        size={40}
        person={{
          name: 'Gregorio Y. Zara',
          imageId: '7vQD0fP'
        }}
      />
      <Avatar
        size={120}
        person={{
          name: 'Gregorio Y. Zara',
          imageId: '7vQD0fP'
        }}
      />
    </>
  );
}
```
