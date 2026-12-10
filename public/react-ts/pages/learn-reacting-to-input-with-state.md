# Reacting to Input with State

> **In this page:**
> * How declarative UI programming differs from imperative UI programming
> * How to identify and switch between different visual states of a component
> * How to manage component state using React's `useState`

React lets you build user interfaces (UIs) declaratively. 
Instead of updating every single part of the UI manually, you describe the different states your component can be in. 
Then, React switches between those states based on user input. 
This approach matches how designers think about UIs.

## How Declarative UI Compares to Imperative

When you design interactions, you think about how the UI changes when the user takes an action. 
Consider a form where a user submits an answer:

* When typing, the **Submit** button becomes enabled.
* When clicking **Submit**, the form and button become disabled, and a loading spinner appears.
* If the request succeeds, the form hides, and a success message appears.
* If the request fails, an error message appears, and the form becomes enabled again.

In **imperative programming**, you write exact step-by-step instructions to manipulate each UI element. 
Imagine riding in a car and telling the driver every single turn to make. 
The driver just follows your commands without knowing the final destination. 
If your directions are wrong, you get lost. 
It is called *imperative* because you command every single element (like the spinner or button) on how to update.

Here is how that form looks using plain browser DOM manipulation without React:

```js
async function handleFormSubmit(e) {
  e.preventDefault();
  disable(textarea);
  disable(button);
  show(loadingMessage);
  hide(errorMessage);
  try {
    await submitForm(textarea.value);
    show(successMessage);
    hide(form);
  } catch (err) {
    show(errorMessage);
    errorMessage.textContent = err.message;
  } finally {
    hide(loadingMessage);
    enable(textarea);
    enable(button);
  }
}

function handleTextareaChange() {
  if (textarea.value.length === 0) {
    disable(button);
  } else {
    enable(button);
  }
}

function hide(el) {
  el.style.display = 'none';
}

function show(el) {
  el.style.display = '';
}

function enable(el) {
  el.disabled = false;
}

function disable(el) {
  el.disabled = true;
}

function submitForm(answer) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (answer.toLowerCase() === 'istanbul') {
        resolve();
      } else {
        reject(new Error('Good guess but a wrong answer. Try again!'));
      }
    }, 1500);
  });
}

let form = document.getElementById('form');
let textarea = document.getElementById('textarea');
let button = document.getElementById('button');
let loadingMessage = document.getElementById('loading');
let errorMessage = document.getElementById('error');
let successMessage = document.getElementById('success');
form.onsubmit = handleFormSubmit;
textarea.oninput = handleTextareaChange;
```

```json
{
  "hardReloadOnChange": true
}
```

```html
<form id="form">
  <h2>City quiz</h2>
  <p>
    What city is located on two continents?
  </p>
  <textarea id="textarea"></textarea>
  <br />
  <button id="button" disabled>Submit</button>
  <p id="loading" style="display: none">Loading...</p>
  <p id="error" style="display: none; color: red;"></p>
</form>
<h1 id="success" style="display: none">That's right!</h1>

<style>
* { box-sizing: border-box; }
body { font-family: sans-serif; margin: 20px; padding: 0; }
</style>
```

Manipulating the UI imperatively works for small examples. 
However, it becomes very difficult to manage in larger apps. 
Adding a new element or interaction requires checking all existing code to avoid bugs.

React solves this problem. 
In React, you do not manipulate UI elements directly. 
You do not call enable, disable, show, or hide methods yourself. 
Instead, you declare what you want to show, and React figures out how to update the DOM. 
Think of getting into a taxi and telling the driver your destination. 
The driver figures out the route and gets you there safely.

## Thinking About UI Declaratively

To build this form in React, follow these five steps:

1. **Identify** your component's different visual states.
2. **Determine** what triggers those state changes.
3. **Represent** the state in memory using `useState`.
4. **Remove** any non-essential state variables.
5. **Connect** the event handlers to set the state.

### Step 1: Identify Your Component's Different Visual States

First, visualize all the visual states the user might see:

* **Empty**: The form has a disabled **Submit** button.
* **Typing**: The form has an enabled **Submit** button.
* **Submitting**: The form is disabled and a loading spinner appears.
* **Success**: A success message appears instead of the form.
* **Error**: Same as the typing state, but with an error message.

You can mock up these states before adding logic. 
Here is a visual mockup controlled by a `status` prop:

```js
export default function Form({
  status = 'empty'
}) {
  if (status === 'success') {
    return <h1>That's right!</h1>
  }
  return (
    <>
      <h2>City quiz</h2>
      <p>
        In which city is there a billboard that turns air into drinkable water?
      </p>
      <form>
        <textarea />
        <br />
        <button>
          Submit
        </button>
      </form>
    </>
  )
}
```

Try changing `status = 'empty'` to `status = 'success'` to see the success message. 
Here is a more complete prototype controlled by the `status` prop:

```js
export default function Form({
  status = 'empty'
}) {
  if (status === 'success') {
    return <h1>That's right!</h1>
  }
  return (
    <>
      <h2>City quiz</h2>
      <p>
        In which city is there a billboard that turns air into drinkable water?
      </p>
      <form>
        <textarea disabled={
          status === 'submitting'
        } />
        <br />
        <button disabled={
          status === 'empty' ||
          status === 'submitting'
        }>
          Submit
        </button>
        {status === 'error' &&
          <p className="Error">
            Good guess but a wrong answer. Try again!
          </p>
        }
      </form>
      </>
  );
}
```

```css
.Error { color: red; }
```

> **Deep Dive:**
> #### Displaying Many Visual States at Once
> If a component has many visual states, you can display them all on one page (often called a "living styleguide" or "storybook"):
> 
> ```js
> import Form from './Form.js';
> 
> let statuses = [
>   'empty',
>   'typing',
>   'submitting',
>   'success',
>   'error',
> ];
> 
> export default function App() {
>   return (
>     <>
>       {statuses.map(status => (
>         <section key={status}>
>           <h4>Form ({status}):</h4>
>           <Form status={status} />
>         </section>
>       ))}
>     </>
>   );
> }
> ```
> 
> ```js
> export default function Form({ status }) {
>   if (status === 'success') {
>     return <h1>That's right!</h1>
>   }
>   return (
>     <form>
>       <textarea disabled={
>         status === 'submitting'
>       } />
>       <br />
>       <button disabled={
>         status === 'empty' ||
>         status === 'submitting'
>       }>
>         Submit
>       </button>
>       {status === 'error' &&
>         <p className="Error">
>           Good guess but a wrong answer. Try again!
>         </p>
>       }
>     </form>
>   );
> }
> ```
> 
> ```css
> section { border-bottom: 1px solid #aaa; padding: 20px; }
> h4 { color: #222; }
> body { margin: 0; }
> .Error { color: red; }
> ```

### Step 2: Determine What Triggers State Changes

You trigger state updates in response to two kinds of inputs:

* **Human inputs:** Clicking a button, typing in a field, or following a link.
* **Computer inputs:** A network response arriving, a timer completing, or an image loading.

In both cases, you must set state variables to update the UI. 
For this form, you change state based on:

* **Changing the text input** (human): switches between *Empty* and *Typing* states.
* **Clicking the Submit button** (human): switches to the *Submitting* state.
* **Successful network response** (computer): switches to the *Success* state.
* **Failed network response** (computer): switches to the *Error* state with an error message.

> **Note:**
> Human inputs often require event handlers!

### Step 3: Represent the State in Memory with `useState`

Next, represent your component's visual states in memory using `useState`. 
Keep it simple: use as few moving pieces as possible.

Start with essential data, such as the user's `answer` and any network `error`:

```js
const [answer, setAnswer] = useState('');
const [error, setError] = useState(null);
```

Then, add a state variable for the visual status. 
If you are unsure how to structure it, start by adding enough state to cover every possibility:

```js
const [isEmpty, setIsEmpty] = useState(true);
const [isTyping, setIsTyping] = useState(false);
const [isSubmitting, setIsSubmitting] = useState(false);
const [isSuccess, setIsSuccess] = useState(false);
const [isError, setIsError] = useState(false);
```

Refactoring your state is a normal part of the development process.

### Step 4: Remove Any Non-Essential State Variables

Avoid duplicating state. 
Your goal is to prevent impossible states where memory does not match any valid UI. 
Ask yourself these questions:

* **Does this state cause a paradox?** For example, `isTyping` and `isSubmitting` cannot both be `true`. Combine them into a single `status` variable (`'typing'`, `'submitting'`, or `'success'`).
* **Is the information available in another state variable?** `isEmpty` and `isTyping` can be derived from `answer.length === 0`.
* **Can you get the information from the inverse of another state?** `isError` is not needed if you check `error !== null`.

After cleaning up, you are left with three essential state variables:

```js
const [answer, setAnswer] = useState('');
const [error, setError] = useState(null);
const [status, setStatus] = useState('typing'); // 'typing', 'submitting', or 'success'
```

> **Deep Dive:**
> #### Eliminating "Impossible" States with a Reducer
> To model complex states even more precisely, you can extract state logic into a reducer. Reducers let you unify multiple state variables into a single object and consolidate all related logic.

### Step 5: Connect Event Handlers to Set State

Finally, create event handlers that update your state variables. 
Here is the fully functional form component:

```js
import { useState } from 'react';

export default function Form() {
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState(null);
  const [status, setStatus] = useState('typing');

  if (status === 'success') {
    return <h1>That's right!</h1>
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus('submitting');
    try {
      await submitForm(answer);
      setStatus('success');
    } catch (err) {
      setStatus('typing');
      setError(err);
    }
  }

  function handleTextareaChange(e) {
    setAnswer(e.target.value);
  }

  return (
    <>
      <h2>City quiz</h2>
      <p>
        In which city is there a billboard that turns air into drinkable water?
      </p>
      <form onSubmit={handleSubmit}>
        <textarea
          value={answer}
          onChange={handleTextareaChange}
          disabled={status === 'submitting'}
        />
        <br />
        <button disabled={
          answer.length === 0 ||
          status === 'submitting'
        }>
          Submit
        </button>
        {error !== null &&
          <p className="Error">
            {error.message}
          </p>
        }
      </form>
    </>
  );
}

function submitForm(answer) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      let shouldError = answer.toLowerCase() !== 'lima'
      if (shouldError) {
        reject(new Error('Good guess but a wrong answer. Try again!'));
      } else {
        resolve();
      }
    }, 1500);
  });
}
```

```css
.Error { color: red; }
```

This declarative code is much easier to maintain and extend than the imperative version.

## Key Takeaways

* Declarative programming means describing the UI for each visual state instead of micromanaging DOM elements.
* When building a component:
  1. Identify all its visual states.
  2. Determine human and computer triggers for state changes.
  3. Model the state using `useState`.
  4. Remove non-essential state to avoid bugs and paradoxes.
  5. Connect event handlers to set state.

## Practice

### Add and Remove a CSS Class

Make it so that clicking on the picture *removes* the `background--active` CSS class from the outer `<div>`, and *adds* the `picture--active` class to the `<img>`. Clicking the background again restores the original classes.

```js
export default function Picture() {
  return (
    <div className="background background--active">
      <img
        className="picture"
        alt="Rainbow houses in Kampung Pelangi, Indonesia"
        src="https://react.dev/images/docs/scientists/5qwVYb1.jpeg"
      />
    </div>
  );
}
```

```css
body { margin: 0; padding: 0; height: 250px; }

.background {
  width: 100vw;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #eee;
}

.background--active {
  background: #a6b5ff;
}

.picture {
  width: 200px;
  height: 200px;
  border-radius: 10px;
  border: 5px solid transparent;
}

.picture--active {
  border: 5px solid #a6b5ff;
}
```

#### Solution

A single boolean state variable (`isActive`) is enough to track whether the image is active. 
Calculate the CSS classes based on this state, and use `e.stopPropagation()` so clicking the image does not trigger the background click handler:

```js
import { useState } from 'react';

export default function Picture() {
  const [isActive, setIsActive] = useState(false);

  let backgroundClassName = 'background';
  let pictureClassName = 'picture';
  if (isActive) {
    pictureClassName += ' picture--active';
  } else {
    backgroundClassName += ' background--active';
  }

  return (
    <div
      className={backgroundClassName}
      onClick={() => setIsActive(false)}
    >
      <img
        onClick={e => {
          e.stopPropagation();
          setIsActive(true);
        }}
        className={pictureClassName}
        alt="Rainbow houses in Kampung Pelangi, Indonesia"
        src="https://react.dev/images/docs/scientists/5qwVYb1.jpeg"
      />
    </div>
  );
}
```

```css
body { margin: 0; padding: 0; height: 250px; }

.background {
  width: 100vw;
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: #eee;
}

.background--active {
  background: #a6b5ff;
}

.picture {
  width: 200px;
  height: 200px;
  border-radius: 10px;
  border: 5px solid transparent;
}

.picture--active {
  border: 5px solid #a6b5ff;
}
```

### Profile Editor

Here is a profile form template. Reimplement it in React so that clicking **Edit Profile** toggles input fields and updates the welcome message in real time.

```js
export default function EditProfile() {
  return (
    <form>
      <label>
        First name:{' '}
        <b>Jane</b>
        <input />
      </label>
      <label>
        Last name:{' '}
        <b>Jacobs</b>
        <input />
      </label>
      <button type="submit">
        Edit Profile
      </button>
      <p><i>Hello, Jane Jacobs!</i></p>
    </form>
  );
}
```

```css
label { display: block; margin-bottom: 20px; }
```

#### Solution

Use state variables for `firstName`, `lastName`, and `isEditing`. Use conditional rendering to show or hide the inputs:

```js
import { useState } from 'react';

export default function EditProfile() {
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState('Jane');
  const [lastName, setLastName] = useState('Jacobs');

  return (
    <form onSubmit={e => {
      e.preventDefault();
      setIsEditing(!isEditing);
    }}>
      <label>
        First name:{' '}
        {isEditing ? (
          <input
            value={firstName}
            onChange={e => {
              setFirstName(e.target.value)
            }}
          />
        ) : (
          <b>{firstName}</b>
        )}
      </label>
      <label>
        Last name:{' '}
        {isEditing ? (
          <input
            value={lastName}
            onChange={e => {
              setLastName(e.target.value)
            }}
          />
        ) : (
          <b>{lastName}</b>
        )}
      </label>
      <button type="submit">
        {isEditing ? 'Save' : 'Edit'} Profile
      </button>
      <p><i>Hello, {firstName} {lastName}!</i></p>
    </form>
  );
}
```

```css
label { display: block; margin-bottom: 20px; }
```

### Refactor the Imperative Solution Without React

Here is the original imperative solution:

```js
function handleFormSubmit(e) {
  e.preventDefault();
  if (editButton.textContent === 'Edit Profile') {
    editButton.textContent = 'Save Profile';
    hide(firstNameText);
    hide(lastNameText);
    show(firstNameInput);
    show(lastNameInput);
  } else {
    editButton.textContent = 'Edit Profile';
    hide(firstNameInput);
    hide(lastNameInput);
    show(firstNameText);
    show(lastNameText);
  }
}

function handleFirstNameChange() {
  firstNameText.textContent = firstNameInput.value;
  helloText.textContent = (
    'Hello ' +
    firstNameInput.value + ' ' +
    lastNameInput.value + '!'
  );
}

function handleLastNameChange() {
  lastNameText.textContent = lastNameInput.value;
  helloText.textContent = (
    'Hello ' +
    firstNameInput.value + ' ' +
    lastNameInput.value + '!'
  );
}

function hide(el) {
  el.style.display = 'none';
}

function show(el) {
  el.style.display = '';
}

let form = document.getElementById('form');
let editButton = document.getElementById('editButton');
let firstNameInput = document.getElementById('firstNameInput');
let firstNameText = document.getElementById('firstNameText');
let lastNameInput = document.getElementById('lastNameInput');
let lastNameText = document.getElementById('lastNameText');
let helloText = document.getElementById('helloText');
form.onsubmit = handleFormSubmit;
firstNameInput.oninput = handleFirstNameChange;
lastNameInput.oninput = handleLastNameChange;
```

```json
{
  "hardReloadOnChange": true
}
```

```html
<form id="form">
  <label>
    First name:
    <b id="firstNameText">Jane</b>
    <input
      id="firstNameInput"
      value="Jane"
      style="display: none">
  </label>
  <label>
    Last name:
    <b id="lastNameText">Jacobs</b>
    <input
      id="lastNameInput"
      value="Jacobs"
      style="display: none">
  </label>
  <button type="submit" id="editButton">Edit Profile</button>
  <p><i id="helloText">Hello, Jane Jacobs!</i></p>
</form>

<style>
* { box-sizing: border-box; }
body { font-family: sans-serif; margin: 20px; padding: 0; }
label { display: block; margin-bottom: 20px; }
</style>
```

#### Solution

Refactor the imperative code to track explicit state and update the DOM in an `updateDOM` function:

```js
let firstName = 'Jane';
let lastName = 'Jacobs';
let isEditing = false;

function handleFormSubmit(e) {
  e.preventDefault();
  setIsEditing(!isEditing);
}

function handleFirstNameChange(e) {
  setFirstName(e.target.value);
}

function handleLastNameChange(e) {
  setLastName(e.target.value);
}

function setFirstName(value) {
  firstName = value;
  updateDOM();
}

function setLastName(value) {
  lastName = value;
  updateDOM();
}

function setIsEditing(value) {
  isEditing = value;
  updateDOM();
}

function updateDOM() {
  if (isEditing) {
    editButton.textContent = 'Save Profile';
    hide(firstNameText);
    hide(lastNameText);
    show(firstNameInput);
    show(lastNameInput);
  } else {
    editButton.textContent = 'Edit Profile';
    hide(firstNameInput);
    hide(lastNameInput);
    show(firstNameText);
    show(lastNameText);
  }
  firstNameText.textContent = firstName;
  lastNameText.textContent = lastName;
  helloText.textContent = (
    'Hello ' +
    firstName + ' ' +
    lastName + '!'
  );
}

function hide(el) {
  el.style.display = 'none';
}

function show(el) {
  el.style.display = '';
}

let form = document.getElementById('form');
let editButton = document.getElementById('editButton');
let firstNameInput = document.getElementById('firstNameInput');
let firstNameText = document.getElementById('firstNameText');
let lastNameInput = document.getElementById('lastNameInput');
let lastNameText = document.getElementById('lastNameText');
let helloText = document.getElementById('helloText');
form.onsubmit = handleFormSubmit;
firstNameInput.oninput = handleFirstNameChange;
lastNameInput.oninput = handleLastNameChange;
```

```json
{
  "hardReloadOnChange": true
}
```

```html
<form id="form">
  <label>
    First name:
    <b id="firstNameText">Jane</b>
    <input
      id="firstNameInput"
      value="Jane"
      style="display: none">
  </label>
  <label>
    Last name:
    <b id="lastNameText">Jacobs</b>
    <input
      id="lastNameInput"
      value="Jacobs"
      style="display: none">
  </label>
  <button type="submit" id="editButton">Edit Profile</button>
  <p><i id="helloText">Hello, Jane Jacobs!</i></p>
</form>

<style>
* { box-sizing: border-box; }
body { font-family: sans-serif; margin: 20px; padding: 0; }
label { display: block; margin-bottom: 20px; }
</style>
```
