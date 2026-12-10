# State: A Component's Memory

> **In this page:**
> * What state is and why regular variables are not enough to remember data between renders.
> * How to use the `useState` Hook to add state variables and update component UI.
> * How to manage multiple state variables and understand state isolation (local state).

Components often need to change what is on the screen when a user interacts with them. 
For example, typing into a form updates the input field, clicking "Next" on an image gallery changes the photo, and clicking "Buy" adds a product to a shopping cart. 

Components need to "remember" things: the current input value, the current image, or the shopping cart contents. 
In React, this component-specific memory is called **state**.

## When a regular variable isn’t enough

Here is a component that shows a sculpture gallery. Clicking the "Next" button should show the next sculpture by changing the `index` to `1`, then `2`, and so on. 

However, **this does not work**. Try clicking the button below:

````tsx
import { sculptureList } from './data.js';

export default function Gallery() {
  let index = 0;

  function handleClick() {
    index = index + 1;
  }

  let sculpture = sculptureList[index];
  return (
    <>
      <button onClick={handleClick}>
        Next
      </button>
      <h2>
        <i>{sculpture.name} </i>
        by {sculpture.artist}
      </h2>
      <h3>
        ({index + 1} of {sculptureList.length})
      </h3>
      <img
        src={sculpture.url}
        alt={sculpture.alt}
      />
      <p>
        {sculpture.description}
      </p>
    </>
  );
}
````

````ts src/data.js
export const sculptureList = [{
  name: 'Homenaje a la Neurocirugía',
  artist: 'Marta Colvin Andrade',
  description: 'Although Colvin is predominantly known for abstract themes that allude to pre-Hispanic symbols, this gigantic sculpture, an homage to neurosurgery, is one of her most recognizable public art pieces.',
  url: 'https://react.dev/images/docs/scientists/Mx7dA2Y.jpg',
  alt: 'A bronze statue of two crossed hands delicately holding a human brain in their fingertips.'
}, {
  name: 'Floralis Genérica',
  artist: 'Eduardo Catalano',
  description: 'This enormous (75 ft. or 23m) silver flower is located in Buenos Aires. It is designed to move, closing its petals in the evening or when strong winds blow and opening them in the morning.',
  url: 'https://react.dev/images/docs/scientists/ZF6s192m.jpg',
  alt: 'A gigantic metallic flower sculpture with reflective mirror-like petals and strong stamens.'
}, {
  name: 'Eternal Presence',
  artist: 'John Woodrow Wilson',
  description: 'Wilson was known for his preoccupation with equality, social justice, as well as the essential and spiritual qualities of humankind. This massive (7ft. or 2,13m) bronze represents what he described as "a symbolic Black presence infused with a sense of universal humanity."',
  url: 'https://react.dev/images/docs/scientists/aTtVpES.jpg',
  alt: 'The sculpture depicting a human head seems ever-present and solemn. It radiates calm and serenity.'
}, {
  name: 'Moai',
  artist: 'Unknown Artist',
  description: 'Located on the Easter Island, there are 1,000 moai, or extant monumental statues, created by the early Rapa Nui people, which some believe represented deified ancestors.',
  url: 'https://react.dev/images/docs/scientists/RCwLEoQm.jpg',
  alt: 'Three monumental stone busts with the heads that are disproportionately large with somber faces.'
}, {
  name: 'Blue Nana',
  artist: 'Niki de Saint Phalle',
  description: 'The Nanas are triumphant creatures, symbols of femininity and maternity. Initially, Saint Phalle used fabric and found objects for the Nanas, and later on introduced polyester to achieve a more vibrant effect.',
  url: 'https://react.dev/images/docs/scientists/Sd1AgUOm.jpg',
  alt: 'A large mosaic sculpture of a whimsical dancing female figure in a colorful costume emanating joy.'
}, {
  name: 'Ultimate Form',
  artist: 'Barbara Hepworth',
  description: 'This abstract bronze sculpture is a part of The Family of Man series located at Yorkshire Sculpture Park. Hepworth chose not to create literal representations of the world but developed abstract forms inspired by people and landscapes.',
  url: 'https://react.dev/images/docs/scientists/2heNQDcm.jpg',
  alt: 'A tall sculpture made of three elements stacked on each other reminding of a human figure.'
}, {
  name: 'Cavaliere',
  artist: 'Lamidi Olonade Fakeye',
  description: "Descended from four generations of woodcarvers, Fakeye's work blended traditional and contemporary Yoruba themes.",
  url: 'https://react.dev/images/docs/scientists/wIdGuZwm.png',
  alt: 'An intricate wood sculpture of a warrior with a focused face on a horse adorned with patterns.'
}, {
  name: 'Big Bellies',
  artist: 'Alina Szapocznikow',
  description: "Szapocznikow is known for her sculptures of the fragmented body as a metaphor for the fragility and impermanence of youth and beauty. This sculpture depicts two very realistic large bellies stacked on top of each other, each around five feet (1,5m) tall.",
  url: 'https://react.dev/images/docs/scientists/AlHTAdDm.jpg',
  alt: 'The sculpture reminds a cascade of folds, quite different from bellies in classical sculptures.'
}, {
  name: 'Terracotta Army',
  artist: 'Unknown Artist',
  description: 'The Terracotta Army is a collection of terracotta sculptures depicting the armies of Qin Shi Huang, the first Emperor of China. The army consisted of more than 8,000 soldiers, 130 chariots with 520 horses, and 150 cavalry horses.',
  url: 'https://react.dev/images/docs/scientists/HMFmH6m.jpg',
  alt: '12 terracotta sculptures of solemn warriors, each with a unique facial expression and armor.'
}, {
  name: 'Lunar Landscape',
  artist: 'Louise Nevelson',
  description: 'Nevelson was known for scavenging objects from New York City debris, which she would later assemble into monumental constructions. In this one, she used disparate parts like a bedpost, juggling pin, and seat fragment, nailing and gluing them into boxes that reflect the influence of Cubism’s geometric abstraction of space and form.',
  url: 'https://react.dev/images/docs/scientists/rN7hY6om.jpg',
  alt: 'A black matte sculpture where the individual elements are initially indistinguishable.'
}, {
  name: 'Aureole',
  artist: 'Ranjani Shettar',
  description: 'Shettar merges the traditional and the modern, the natural and the industrial. Her art focuses on the relationship between man and nature. Her work was described as compelling both abstractly and figuratively, gravity defying, and a "fine synthesis of unlikely materials."',
  url: 'https://react.dev/images/docs/scientists/okTpbHhm.jpg',
  alt: 'A pale wire-like sculpture mounted on concrete wall and descending on the floor. It appears light.'
}, {
  name: 'Hippos',
  artist: 'Taipei Zoo',
  description: 'The Taipei Zoo commissioned a Hippo Square featuring submerged hippos at play.',
  url: 'https://react.dev/images/docs/scientists/6o5Vuyu.jpg',
  alt: 'A group of bronze hippo sculptures emerging from the sett sidewalk as if they were swimming.'
}];
````

````css
h2 { margin-top: 10px; margin-bottom: 0; }
h3 {
  margin-top: 5px;
  font-weight: normal;
  font-size: 100%;
}
img { width: 120px; height: 120px; }
button {
  display: block;
  margin-top: 10px;
  margin-bottom: 10px;
}
````

The `handleClick` event handler updates a local variable called `index`. However, two things prevent this change from appearing on the screen:

1. **Local variables do not persist between renders.** When React renders this component a second time, it runs it from scratch. It ignores any changes made to local variables.
2. **Changes to local variables do not trigger a re-render.** React does not realize that it needs to run the component function again with the new data.

To update a component with new data, you need two things:
1. **Retain** data between renders.
2. **Trigger** React to render the component again with the new data.

The `useState` Hook provides both of these things:
1. A **state variable** to keep data between renders.
2. A **state setter function** to update the variable and tell React to re-render the component.

## Adding a state variable

To add a state variable, import `useState` from React at the top of your file:

```tsx
import { useState } from 'react';
```

Then, replace this line:

```tsx
let index = 0;
```

with this line:

```tsx
const [index, setIndex] = useState(0);
```

Here, `index` is the state variable and `setIndex` is the setter function.

> **Note:** The `[` and `]` syntax is called *array destructuring*. It lets you read values from an array. The array returned by `useState` always contains exactly two items.

Here is how they work together inside your event handler:

```tsx
function handleClick() {
  setIndex(index + 1);
}
```

Now, clicking the "Next" button successfully switches the current sculpture:

````tsx
import { useState } from 'react';
import { sculptureList } from './data.js';

export default function Gallery() {
  const [index, setIndex] = useState(0);

  function handleClick() {
    setIndex(index + 1);
  }

  let sculpture = sculptureList[index];
  return (
    <>
      <button onClick={handleClick}>
        Next
      </button>
      <h2>
        <i>{sculpture.name} </i>
        by {sculpture.artist}
      </h2>
      <h3>
        ({index + 1} of {sculptureList.length})
      </h3>
      <img
        src={sculpture.url}
        alt={sculpture.alt}
      />
      <p>
        {sculpture.description}
      </p>
    </>
  );
}
````

### Meet your first Hook

In React, functions starting with `use` are called **Hooks**. 

Hooks are special functions that only work while React is rendering. They let you "hook into" React features like state.

> **Common Pitfall:** Hooks can only be called at the top level of your components or custom Hooks. You cannot call Hooks inside conditions, loops, or nested functions. Think of them as unconditional declarations of your component's needs.

### Anatomy of `useState`

When you call `useState`, you tell React that you want your component to remember a value:

```tsx
const [index, setIndex] = useState(0);
```

The single argument passed to `useState` is the **initial value** of your state variable. In this case, `useState(0)` sets the initial value of `index` to `0`.

Every time your component renders, `useState` returns an array with two items:
1. The **state variable** (`index`) containing the current value.
2. The **state setter function** (`setIndex`) to update the value and trigger a re-render.

## Giving a component multiple state variables

You can have as many state variables as you need in a single component. 

This example has two state variables: a number `index` and a boolean `showMore`:

````tsx
import { useState } from 'react';
import { sculptureList } from './data.js';

export default function Gallery() {
  const [index, setIndex] = useState(0);
  const [showMore, setShowMore] = useState(false);

  function handleNextClick() {
    setIndex(index + 1);
  }

  function handleMoreClick() {
    setShowMore(!showMore);
  }

  let sculpture = sculptureList[index];
  return (
    <>
      <button onClick={handleNextClick}>
        Next
      </button>
      <h2>
        <i>{sculpture.name} </i>
        by {sculpture.artist}
      </h2>
      <h3>
        ({index + 1} of {sculptureList.length})
      </h3>
      <button onClick={handleMoreClick}>
        {showMore ? 'Hide' : 'Show'} details
      </button>
      {showMore && <p>{sculpture.description}</p>}
      <img
        src={sculpture.url}
        alt={sculpture.alt}
      />
    </>
  );
}
````

Having multiple state variables is great when their data is independent, such as `index` and `showMore`. If you find that two state variables often change together, it may be cleaner to combine them into one.

## State is isolated and private

State is completely **local** to each component on the screen. 

If you render the same component twice, each copy gets its own completely independent state. Changing one does not affect the other.

This makes state completely private to the component where it is declared. Parent components cannot read or change it directly.

## Key Takeaways

* Use a state variable when a component needs to remember some information between renders.
* State variables are created by calling the `useState` Hook.
* Hooks are special functions that start with `use`. They can only be called at the top level of a component.
* The `useState` Hook returns a pair of values: the current state and a function to update it.
* You can have multiple state variables in a single component. State is completely local and private to each component instance.

## Practice

### 1. Fix a crashing component

This component has a bug. It crashes when you click the "Next" or "Previous" button because `index` goes out of bounds. Fix the code so it wraps around or stops correctly.

````tsx
import { useState } from 'react';
import { sculptureList } from './data.js';

export default function Gallery() {
  const [index, setIndex] = useState(0);
  const [showMore, setShowMore] = useState(false);

  function handleNextClick() {
    setIndex(index + 1);
  }

  function handlePrevClick() {
    setIndex(index - 1);
  }

  function handleMoreClick() {
    setShowMore(!showMore);
  }

  let sculpture = sculptureList[index];
  return (
    <>
      <button onClick={handlePrevClick}>
        Previous
      </button>
      <button onClick={handleNextClick}>
        Next
      </button>
      <h2>
        <i>{sculpture.name} </i>
        by {sculpture.artist}
      </h2>
      <h3>
        ({index + 1} of {sculptureList.length})
      </h3>
      <button onClick={handleMoreClick}>
        {showMore ? 'Hide' : 'Show'} details
      </button>
      {showMore && <p>{sculpture.description}</p>}
      <img
        src={sculpture.url}
        alt={sculpture.alt}
      />
    </>
  );
}
````

> **Solution:**
> 
> To prevent `index` from going out of bounds, you can check the array length before updating:
> 
> ````tsx
> function handleNextClick() {
>   if (index < sculptureList.length - 1) {
>     setIndex(index + 1);
>   } else {
>     setIndex(0);
>   }
> }
> 
> function handlePrevClick() {
>   if (index > 0) {
>     setIndex(index - 1);
>   } else {
>     setIndex(sculptureList.length - 1);
>   }
> }
> ````

### 2. Remove unnecessary state

When the button is clicked, this example should ask for the user's name and display an alert greeting them. However, it uses state incorrectly, causing the alert to show the previous name or an empty string. Fix the code by removing the unnecessary state variable.

````tsx
import { useState } from 'react';

export default function FeedbackForm() {
  const [name, setName] = useState('');

  function handleClick() {
    setName(prompt('What is your name?'));
    alert(`Hello, ${name}!`);
  }

  return (
    <button onClick={handleClick}>
      Greet
    </button>
  );
}
````

> **Solution:**
> 
> Use a regular local variable instead of state, because the value does not need to persist across re-renders for this simple event handler:
> 
> ````tsx
> export default function FeedbackForm() {
>   function handleClick() {
>     const name = prompt('What is your name?');
>     alert(`Hello, ${name}!`);
>   }
> 
>   return (
>     <button onClick={handleClick}>
>       Greet
>     </button>
>   );
> }
> ````
