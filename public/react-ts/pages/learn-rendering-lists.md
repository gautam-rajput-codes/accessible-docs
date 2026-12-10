# Rendering Lists

> **In this page:**
> * How to render list components using JavaScript's `map()` method
> * How to filter lists using JavaScript's `filter()` method
> * Why and how to use unique keys for list items

## Rendering data from arrays

Often, you need to show several items or components based on data in an array. For example, you might have a list of people or comments. 

Instead of writing each item by hand, you can store your data in JavaScript arrays and use array methods like `map()` to generate your list items dynamically.

Here are the basic steps:

1. **Move** your data into an array:
```ts
const people = [
  'Creola Katherine Johnson: mathematician',
  'Mario José Molina-Pasquel Henríquez: chemist',
  'Mohammad Abdus Salam: physicist',
  'Percy Lavon Julian: chemist',
  'Subrahmanyan Chandrasekhar: astrophysicist'
];
```

2. **Map** over the array to turn each item into a JSX element:
```tsx
const listItems = people.map((person: string) => <li>{person}</li>);
```

3. **Return** the new list of items inside a `<ul>` tag:
```tsx
return <ul>{listItems}</ul>;
```

Here is a complete example:

```tsx
const people = [
  'Creola Katherine Johnson: mathematician',
  'Mario José Molina-Pasquel Henríquez: chemist',
  'Mohammad Abdus Salam: physicist',
  'Percy Lavon Julian: chemist',
  'Subrahmanyan Chandrasekhar: astrophysicist'
];

export default function List() {
  const listItems = people.map((person: string) =>
    <li>{person}</li>
  );
  return <ul>{listItems}</ul>;
}
```

> **Note:** The sandbox above will show a warning in your console: `Each child in a list should have a unique "key" prop.` We will learn how to fix this later in this page!

## Filtering arrays of items

Sometimes you only want to display certain items from an array based on a condition. You can use JavaScript's `filter()` method for this.

The `filter()` method tests each item with a function. If the function returns `true`, the item is kept. If it returns `false`, the item is excluded.

Here is an example where we filter the list to only show chemists:

```tsx
import { people } from './data.js';
import { getImageUrl } from './utils.js';

interface Person {
  id: number;
  name: string;
  profession: string;
  accomplishment: string;
  imageId: string;
}

export default function List() {
  const chemists = people.filter((person: Person) =>
    person.profession === 'chemist'
  );
  
  const listItems = chemists.map((person: Person) =>
    <li>
      <img
        src={getImageUrl(person)}
        alt={person.name}
      />
      <p>
        <b>{person.name}:</b>
        {' ' + person.profession + ' '}
        known for {person.accomplishment}
      </p>
    </li>
  );
  
  return <ul>{listItems}</ul>;
}
```

> **Common Pitfall:** 
> Arrow functions like `person => <li>...</li>` have an **implicit return**. They return the expression right after `=>` automatically.
> 
> However, if you add curly braces `{` and `}` after the arrow, you **must** write the `return` keyword explicitly:
> 
> ```tsx
> // Implicit return (no curly braces)
> const listItems = chemists.map((person: Person) =>
>   <li>{person.name}</li>
> );
> 
> // Explicit return (with curly braces)
> const listItems = chemists.map((person: Person) => {
>   return <li>{person.name}</li>;
> });
> ```

## Keeping list items in order with `key`

When you render lists in React, every item needs a **`key`** prop. A key is a unique string or number that identifies that specific item among its siblings:

```tsx
<li key={person.id}>...</li>
```

> **Note:** JSX elements directly inside a `map()` call always need keys.

Keys help React track items. This is crucial when list items move, get inserted, or get deleted.

Here is how you add keys using IDs from your data:

```tsx
import { people } from './data.js';
import { getImageUrl } from './utils.js';

interface Person {
  id: number;
  name: string;
  profession: string;
  accomplishment: string;
  imageId: string;
}

export default function List() {
  const listItems = people.map((person: Person) =>
    <li key={person.id}>
      <img
        src={getImageUrl(person)}
        alt={person.name}
      />
      <p>
        <b>{person.name}</b>
        {' ' + person.profession + ' '}
        known for {person.accomplishment}
      </p>
    </li>
  );
  return <ul>{listItems}</ul>;
}
```

> **Deep Dive:** 
> #### Displaying several DOM nodes for each list item
> If you need to render multiple DOM nodes for a single list item without adding an extra wrapper `<div>`, you can use React's `<Fragment>` component (imported from `'react'`) and give the key directly to the Fragment:
> 
> ```tsx
> import { Fragment } from 'react';
> 
> const listItems = people.map((person: Person) =>
>   <Fragment key={person.id}>
>     <h1>{person.name}</h1>
>     <p>{person.bio}</p>
>   </Fragment>
> );
> ```

### Where to get your `key`

* **Database data:** Use unique database IDs (`id`).
* **Local data:** Use an incrementing counter or `crypto.randomUUID()`.

### Rules of keys

* **Keys must be unique among siblings.** You can reuse the same key in different arrays.
* **Keys must never change.** Do not generate keys while rendering, or React will lose track of your items.

> **Common Pitfall:** 
> Do not use the array index as a key (e.g., `map((person, index) => <li key={index}>)`). If items are reordered, inserted, or deleted, using indexes causes subtle bugs. 
> 
> Also, do not generate random keys on the fly like `key={Math.random()}`. This recreates every DOM node on every render, which makes your app slow and loses user input.

## Key Takeaways

* Store data in arrays and objects outside your components when appropriate.
* Generate sets of components using JavaScript's `map()` method.
* Filter arrays using JavaScript's `filter()` method.
* Always assign a stable, unique `key` prop to each element inside a `map()` call so React can track item changes correctly.

## Practice

### Splitting a list in two

Below is an example showing all scientists in one list. 

Change the code to show two separate lists: **Chemists** and **Everyone Else**.

```tsx
import { people } from './data.js';
import { getImageUrl } from './utils.js';

interface Person {
  id: number;
  name: string;
  profession: string;
  accomplishment: string;
  imageId: string;
}

export default function List() {
  const chemists = people.filter((person: Person) =>
    person.profession === 'chemist'
  );
  const everyoneElse = people.filter((person: Person) =>
    person.profession !== 'chemist'
  );

  return (
    <article>
      <h1>Scientists</h1>
      <h2>Chemists</h2>
      <ul>
        {chemists.map((person: Person) =>
          <li key={person.id}>
            <img src={getImageUrl(person)} alt={person.name} />
            <p>
              <b>{person.name}:</b>
              {' ' + person.profession + ' '}
              known for {person.accomplishment}
            </p>
          </li>
        )}
      </ul>
      <h2>Everyone Else</h2>
      <ul>
        {everyoneElse.map((person: Person) =>
          <li key={person.id}>
            <img src={getImageUrl(person)} alt={person.name} />
            <p>
              <b>{person.name}:</b>
              {' ' + person.profession + ' '}
              known for {person.accomplishment}
            </p>
          </li>
        )}
      </ul>
    </article>
  );
}
```

### Nested lists

Make a list of recipes from this array. For each recipe, display its name as an `<h2>` and list its ingredients in a `<ul>`.

```tsx
import { recipes } from './data.js';

interface Recipe {
  id: string;
  name: string;
  ingredients: string[];
}

export default function RecipeList() {
  return (
    <div>
      <h1>Recipes</h1>
      {recipes.map((recipe: Recipe) =>
        <div key={recipe.id}>
          <h2>{recipe.name}</h2>
          <ul>
            {recipe.ingredients.map((ingredient: string) =>
              <li key={ingredient}>
                {ingredient}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
```
