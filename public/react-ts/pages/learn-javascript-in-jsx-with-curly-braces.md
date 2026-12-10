# JavaScript in JSX with Curly Braces

> **In this page:**
> - How to use strings and JavaScript variables inside JSX.
> - How to call JavaScript functions and pass objects using curly braces.
> - Common mistakes when rendering objects as text.

JSX lets you write HTML-like markup inside JavaScript files. This keeps your user interface and logic together in one place. 

When you want to use JavaScript variables or logic inside your markup, you can open a window into JavaScript using curly braces `{}`.

## Passing strings with quotes

When you pass a text string to a JSX attribute, put it in single or double quotes:

```js
export default function Avatar() {
  return (
    <img
      className="avatar"
      src="https://react.dev/images/docs/scientists/7vQD0fPs.jpg"
      alt="Gregorio Y. Zara"
    />
  );
}
```

```css
.avatar { border-radius: 50%; height: 90px; }
```

Here, `"https://react.dev/images/docs/scientists/7vQD0fPs.jpg"` and `"Gregorio Y. Zara"` are literal text strings.

What if you want to set the `src` or `alt` text dynamically from JavaScript? You can use a JavaScript value by replacing the quotes (`"`) with curly braces (`{` and `}`):

```js
export default function Avatar() {
  const avatar = 'https://react.dev/images/docs/scientists/7vQD0fPs.jpg';
  const description = 'Gregorio Y. Zara';
  return (
    <img
      className="avatar"
      src={avatar}
      alt={description}
    />
  );
}
```

```css
.avatar { border-radius: 50%; height: 90px; }
```

Notice the difference:
- `className="avatar"` passes the literal string `"avatar"` to style the image.
- `src={avatar}` reads the value stored inside the JavaScript variable named `avatar`.

## Using curly braces: A window into the JavaScript world

Because JSX is an extension of JavaScript, you can run JavaScript code right inside your markup using curly braces `{ }`. 

For example, this component stores a scientist's name in a variable (`name`) and displays it inside an `<h1>` tag:

```js
export default function TodoList() {
  const name = 'Gregorio Y. Zara';
  return (
    <h1>{name}'s To Do List</h1>
  );
}
```

Try changing `'Gregorio Y. Zara'` to another name like `'Hedy Lamarr'` to see how the title updates.

You can put any valid JavaScript expression inside curly braces, including function calls like `formatDate()`:

```js
const today = new Date();

function formatDate(date) {
  return new Intl.DateTimeFormat(
    'en-US',
    { weekday: 'long' }
  ).format(date);
}

export default function TodoList() {
  return (
    <h1>To Do List for {formatDate(today)}</h1>
  );
}
```

### Where to use curly braces

You can only use curly braces in two places inside JSX:

1. **As text content** directly inside an HTML tag: `<h1>{name}'s To Do List</h1>` works. You cannot use curly braces for the HTML tag names themselves (e.g., `<{tag}>` is invalid).
2. **As attributes** immediately following the `=` sign: `src={avatar}` reads the variable `avatar`. Writing `src="{avatar}"` would pass the literal string `"{avatar}"` instead.

## Using "double curlies": CSS and other objects in JSX

You can pass JavaScript objects into JSX as well. Since JavaScript objects are also written with curly braces (like `{ name: "Hedy Lamarr", inventions: 5 }`), passing an object inside JSX requires two sets of curly braces: `person={{ name: "Hedy Lamarr", inventions: 5 }}`.

You will often see this when applying inline CSS styles. React encourages using CSS classes for most styling, but when you need inline styles, you pass an object to the `style` attribute:

```js
export default function TodoList() {
  return (
    <ul style={{
      backgroundColor: 'black',
      color: 'pink'
    }}>
      <li>Improve the videophone</li>
      <li>Prepare aeronautics lectures</li>
      <li>Work on the alcohol-fuelled engine</li>
    </ul>
  );
}
```

```css
body { padding: 0; margin: 0 }
ul { padding: 20px 20px 20px 40px; margin: 0; }
```

When you format it across multiple lines, you can see the object clearly inside the JSX curlies:

```js
<ul style={
  {
    backgroundColor: 'black',
    color: 'pink'
  }
}>
```

Whenever you see double curly braces `{{` and `}}` in JSX, remember: it is just a JavaScript object placed inside JSX curly braces.

> **Common Pitfall:**
> Inline `style` properties must be written in camelCase. For example, the HTML style `background-color: black` becomes `backgroundColor: 'black'` in React.

## More fun with JavaScript objects and curly braces

You can group multiple values into a single JavaScript object and reference them in your JSX:

```js
const person = {
  name: 'Gregorio Y. Zara',
  theme: {
    backgroundColor: 'black',
    color: 'pink'
  }
};

export default function TodoList() {
  return (
    <div style={person.theme}>
      <h1>{person.name}'s Todos</h1>
      <img
        className="avatar"
        src="https://react.dev/images/docs/scientists/7vQD0fPs.jpg"
        alt="Gregorio Y. Zara"
      />
      <ul>
        <li>Improve the videophone</li>
        <li>Prepare aeronautics lectures</li>
        <li>Work on the alcohol-fuelled engine</li>
      </ul>
    </div>
  );
}
```

```css
body { padding: 0; margin: 0 }
body > div > div { padding: 20px; }
.avatar { border-radius: 50%; height: 90px; }
```

Here, the `person` object holds both a `name` string and a `theme` object. The component then reads these values using `person.theme` and `person.name`.

## Key Takeaways

- JSX attributes inside quotes are passed as plain strings.
- Curly braces let you use JavaScript variables and expressions inside your markup.
- Curly braces work inside tag text or immediately after `=` in attributes.
- Double curly braces `{{` and `}}` represent a JavaScript object placed inside JSX curly braces.

## Practice

### 1. Fix the mistake

This code crashes because it tries to render an entire object directly into the markup:

```js
const person = {
  name: 'Gregorio Y. Zara',
  theme: {
    backgroundColor: 'black',
    color: 'pink'
  }
};

export default function TodoList() {
  return (
    <div style={person.theme}>
      <h1>{person}'s Todos</h1>
      <img
        className="avatar"
        src="https://react.dev/images/docs/scientists/7vQD0fPs.jpg"
        alt="Gregorio Y. Zara"
      />
      <ul>
        <li>Improve the videophone</li>
        <li>Prepare aeronautics lectures</li>
        <li>Work on the alcohol-fuelled engine</li>
      </ul>
    </div>
  );
}
```

```css
body { padding: 0; margin: 0 }
body > div > div { padding: 20px; }
.avatar { border-radius: 50%; height: 90px; }
```

> **Hint:** Look at what is placed inside the curly braces. Are you rendering a string or an object?

> **Solution:**
> React throws an error (`Objects are not valid as a React child`) because `<h1>{person}'s Todos</h1>` attempts to render the entire `person` object as text. 
> 
> Fix it by rendering the string property `person.name` instead:
>
> ```js
> const person = {
>   name: 'Gregorio Y. Zara',
>   theme: {
>     backgroundColor: 'black',
>     color: 'pink'
>   }
> };
> 
> export default function TodoList() {
>   return (
>     <div style={person.theme}>
>       <h1>{person.name}'s Todos</h1>
>       <img
>         className="avatar"
>         src="https://react.dev/images/docs/scientists/7vQD0fPs.jpg"
>         alt="Gregorio Y. Zara"
>       />
>       <ul>
>         <li>Improve the videophone</li>
>         <li>Prepare aeronautics lectures</li>
>         <li>Work on the alcohol-fuelled engine</li>
>       </ul>
>     </div>
>   );
> }
> ```
> 
> ```css
> body { padding: 0; margin: 0 }
> body > div > div { padding: 20px; }
> .avatar { border-radius: 50%; height: 90px; }
> ```

### 2. Extract information into an object

Extract the image URL into the `person` object.

> **Solution:**
> Move the image URL into a property named `imageUrl` on the `person` object, and access it with `{person.imageUrl}` in the `<img>` tag:
>
> ```js
> const person = {
>   name: 'Gregorio Y. Zara',
>   imageUrl: "https://react.dev/images/docs/scientists/7vQD0fPs.jpg",
>   theme: {
>     backgroundColor: 'black',
>     color: 'pink'
>   }
> };
> 
> export default function TodoList() {
>   return (
>     <div style={person.theme}>
>       <h1>{person.name}'s Todos</h1>
>       <img
>         className="avatar"
>         src={person.imageUrl}
>         alt="Gregorio Y. Zara"
>       />
>       <ul>
>         <li>Improve the videophone</li>
>         <li>Prepare aeronautics lectures</li>
>         <li>Work on the alcohol-fuelled engine</li>
>       </ul>
>     </div>
>   );
> }
> ```
> 
> ```css
> body { padding: 0; margin: 0 }
> body > div > div { padding: 20px; }
> .avatar { border-radius: 50%; height: 90px; }
> ```

### 3. Write an expression inside JSX curly braces

In the code below, the image URL is split into multiple parts: `baseUrl`, `imageId`, `imageSize`, and file extension. Fix the `src` attribute so it combines these pieces correctly using JavaScript string concatenation.

```js
const baseUrl = 'https://react.dev/images/docs/scientists/';
const person = {
  name: 'Gregorio Y. Zara',
  imageId: '7vQD0fP',
  imageSize: 's',
  theme: {
    backgroundColor: 'black',
    color: 'pink'
  }
};

export default function TodoList() {
  return (
    <div style={person.theme}>
      <h1>{person.name}'s Todos</h1>
      <img
        className="avatar"
        src="{baseUrl}{person.imageId}{person.imageSize}.jpg"
        alt={person.name}
      />
      <ul>
        <li>Improve the videophone</li>
        <li>Prepare aeronautics lectures</li>
        <li>Work on the alcohol-fuelled engine</li>
      </ul>
    </div>
  );
}
```

```css
body { padding: 0; margin: 0 }
body > div > div { padding: 20px; }
.avatar { border-radius: 50%; }
```

> **Solution:**
> Combine the variables inside curly braces using the `+` operator:
>
> ```js
> const baseUrl = 'https://react.dev/images/docs/scientists/';
> const person = {
>   name: 'Gregorio Y. Zara',
>   imageId: '7vQD0fP',
>   imageSize: 's',
>   theme: {
>     backgroundColor: 'black',
>     color: 'pink'
>   }
> };
> 
> export default function TodoList() {
>   return (
>     <div style={person.theme}>
>       <h1>{person.name}'s Todos</h1>
>       <img
>         className="avatar"
>         src={baseUrl + person.imageId + person.imageSize + '.jpg'}
>         alt={person.name}
>       />
>       <ul>
>         <li>Improve the videophone</li>
>         <li>Prepare aeronautics lectures</li>
>         <li>Work on the alcohol-fuelled engine</li>
>       </ul>
>     </div>
>   );
> }
> ```
> 
> ```css
> body { padding: 0; margin: 0 }
> body > div > div { padding: 20px; }
> .avatar { border-radius: 50%; }
> ```
>
> Alternatively, you can move this logic into a helper function:
>
> ```js src/App.js
> import { getImageUrl } from './utils.js'
> 
> const person = {
>   name: 'Gregorio Y. Zara',
>   imageId: '7vQD0fP',
>   imageSize: 's',
>   theme: {
>     backgroundColor: 'black',
>     color: 'pink'
>   }
> };
> 
> export default function TodoList() {
>   return (
>     <div style={person.theme}>
>       <h1>{person.name}'s Todos</h1>
>       <img
>         className="avatar"
>         src={getImageUrl(person)}
>         alt={person.name}
>       />
>       <ul>
>         <li>Improve the videophone</li>
>         <li>Prepare aeronautics lectures</li>
>         <li>Work on the alcohol-fuelled engine</li>
>       </ul>
>     </div>
>   );
> }
> ```
> 
> ```js src/utils.js
> export function getImageUrl(person) {
>   return (
>     'https://react.dev/images/docs/scientists/' +
>     person.imageId +
>     person.imageSize +
>     '.jpg'
>   );
> }
> ```
> 
> ```css
> body { padding: 0; margin: 0 }
> body > div > div { padding: 20px; }
> .avatar { border-radius: 50%; }
> ```
