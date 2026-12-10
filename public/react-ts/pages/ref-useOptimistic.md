# useOptimistic

> **In this page:**
> - Learn how `useOptimistic` lets you update your UI immediately before network requests finish.
> - Understand how to use reducers and setter functions to handle complex state changes.
> - Troubleshoot common warnings like updates outside transitions or during render.

`useOptimistic` is a React Hook that lets you optimistically update your user interface while an asynchronous action is running.

```tsx
const [optimisticState, setOptimistic] = useOptimistic(value, reducer?);
```

---

## Reference

### `useOptimistic(value, reducer?)`

Call `useOptimistic` at the top level of your component to create optimistic state for a value.

```tsx
import { useOptimistic } from 'react';

function MyComponent({name, todos}) {
  const [optimisticAge, setOptimisticAge] = useOptimistic(28);
  const [optimisticName, setOptimisticName] = useOptimistic(name);
  const [optimisticTodos, setOptimisticTodos] = useOptimistic(todos, todoReducer);
  // ...
}
```

#### Parameters

* `value`: The initial value returned when there are no pending actions.
* **optional** `reducer(currentState, action)`: A pure function that specifies how the optimistic state updates. It takes the current state and an action, then returns the next optimistic state.

#### Returns

`useOptimistic` returns an array with two items:

1. `optimisticState`: The current optimistic state. It equals `value` unless an action is pending. When pending, it equals the value returned by your `reducer` (or the value passed to the setter if no reducer was provided).
2. The `set` function: A function that lets you update the optimistic state inside an action.

---

### `set` functions, like `setOptimistic(optimisticState)`

The `set` function returned by `useOptimistic` updates the state during an action. You can pass the next state directly or use an updater function:

```tsx
const [optimisticLike, setOptimisticLike] = useOptimistic(false);
const [optimisticSubs, setOptimisticSubs] = useOptimistic(subs);

function handleClick() {
  startTransition(async () => {
    setOptimisticLike(true);
    setOptimisticSubs(a => a + 1);
    await saveChanges();
  });
}
```

#### Parameters

* `optimisticState`: The value you want the optimistic state to be during an action. If you provided a `reducer`, this value is passed as the second argument to your reducer.
* If you pass a function, it is treated as an updater function. It must be pure, take the pending state as its only argument, and return the next optimistic state.

#### Returns

The `set` function does not return a value.

#### Caveats

* You must call the `set` function inside an action (such as `startTransition` or an Action prop). If you call it outside an action, React logs a warning and the optimistic state only renders briefly.

> **Deep Dive:**
> 
> #### How optimistic state works
> 
> `useOptimistic` lets you show a temporary value while an action runs:
> 
> ```tsx
> const [value, setValue] = useState('a');
> const [optimistic, setOptimistic] = useOptimistic(value);
> 
> startTransition(async () => {
>   setOptimistic('b');
>   const newValue = await saveChanges('b');
>   setValue(newValue);
> });
> ```
> 
> When you call the setter inside an action, `useOptimistic` triggers a re-render to show the temporary state immediately. Otherwise, it returns the base `value`.
> 
> **How the update flows:**
> 
> 1. **Update immediately**: Calling `setOptimistic('b')` causes React to render `'b'` right away.
> 2. **Await action**: If your action awaits a promise, React keeps showing `'b'`.
> 3. **Schedule real update**: Calling `setValue(newValue)` schedules an update to your real state.
> 4. **Commit together**: When the transition finishes, both the real state and optimistic state converge in a single render commit.
> 
> > **Note:**
> > Optimistic state is temporary. It only renders while an action is in progress. Once the real state updates, both values synchronize.
> 

---

## Usage

### Adding optimistic state to a component

Call `useOptimistic` at the top level of your component to declare one or more optimistic states.

```tsx
import { useOptimistic } from 'react';

function MyComponent({age, name, todos}) {
  const [optimisticAge, setOptimisticAge] = useOptimistic(age);
  const [optimisticName, setOptimisticName] = useOptimistic(name);
  const [optimisticTodos, setOptimisticTodos] = useOptimistic(todos, reducer);
  // ...
}
```

Actions are functions called inside `startTransition`:

```tsx
function onAgeChange(e) {
  startTransition(async () => {
    setOptimisticAge(42);
    const newAge = await postAge(42);
    setAge(newAge);
  });
}
```

React renders the optimistic age `42` right away while waiting for the server response, then updates to the real `newAge` when finished.

---

### Using optimistic state in Action props

In an Action prop (like form actions), you can call the setter directly without `startTransition`.

```tsx
import { useState, startTransition } from 'react';
import EditName from './EditName';

export default function App() {
  const [name, setName] = useState('Alice');

  return <EditName name={name} action={setName} />;
}
```

```tsx
import { useOptimistic, startTransition } from 'react';
import { updateName } from './actions.js';

export default function EditName({ name, action }) {
  const [optimisticName, setOptimisticName] = useOptimistic(name);

  async function submitAction(formData) {
    const newName = formData.get('name');
    setOptimisticName(newName);

    const updatedName = await updateName(newName);
    startTransition(() => {
      action(updatedName);
    });
  }

  return (
    <form action={submitAction}>
      <p>Your name is: {optimisticName}</p>
      <p>
        <label>Change it: </label>
        <input
          type="text"
          name="name"
          disabled={name !== optimisticName}
        />
      </p>
    </form>
  );
}
```

```tsx
export async function updateName(name: string) {
  await new Promise((res) => setTimeout(res, 1000));
  return name;
}
```

---

### Adding pending states to buttons

You can use `useOptimistic` to show pending feedback on buttons:

```tsx
import { useState, startTransition } from 'react';
import Button from './Button';
import { submitForm } from './actions.js';

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <div>
      <Button action={async () => {
        await submitForm();
        startTransition(() => {
          setCount(c => c + 1);
        });
      }}>Increment</Button>
      {count > 0 && <p>Submitted {count}!</p>}
    </div>
  );
}
```

```tsx
import { useOptimistic, startTransition } from 'react';

export default function Button({ action, children }) {
  const [isPending, setIsPending] = useOptimistic(false);

  return (
    <button
      disabled={isPending}
      onClick={() => {
        startTransition(async () => {
          setIsPending(true);
          await action();
        });
      }}
    >
      {isPending ? 'Submitting...' : children}
    </button>
  );
}
```

```tsx
export async function submitForm() {
  await new Promise((res) => setTimeout(res, 1000));
}
```

---

### Updating props or state optimistically

You can wrap props or state in `useOptimistic` to update it immediately when clicked.

```tsx
import { useState, useOptimistic, startTransition } from 'react';
import { toggleLike } from './actions.js';

export default function App() {
  const [isLiked, setIsLiked] = useState(false);
  const [optimisticIsLiked, setOptimisticIsLiked] = useOptimistic(isLiked);

  function handleClick() {
    startTransition(async () => {
      const newValue = !optimisticIsLiked;
      setOptimisticIsLiked(newValue);
      const updatedValue = await toggleLike(newValue);

      startTransition(() => {
        setIsLiked(updatedValue);
      });
    });
  }

  return (
    <button onClick={handleClick}>
      {optimisticIsLiked ? '❤️ Unlike' : '🤍 Like'}
    </button>
  );
}
```

```tsx
export async function toggleLike(value: boolean) {
  return await new Promise((res) => setTimeout(() => res(value), 1000));
}
```

---

### Updating multiple values together

When an optimistic update affects multiple related values, use a reducer to keep them in sync.

```tsx
import { useState, startTransition } from 'react';
import { followUser, unfollowUser } from './actions.js';
import FollowButton from './FollowButton';

export default function App() {
  const [user, setUser] = useState({
    name: 'React',
    isFollowing: false,
    followerCount: 10500
  });

  async function followAction(shouldFollow) {
    if (shouldFollow) {
      await followUser(user.name);
    } else {
      await unfollowUser(user.name);
    }
    startTransition(() => {
      setUser(current => ({
        ...current,
        isFollowing: shouldFollow,
        followerCount: current.followerCount + (shouldFollow ? 1 : -1)
      }));
    });
  }

  return <FollowButton user={user} followAction={followAction} />;
}
```

```tsx
import { useOptimistic, startTransition } from 'react';

export default function FollowButton({ user, followAction }) {
  const [optimisticState, updateOptimistic] = useOptimistic(
    { isFollowing: user.isFollowing, followerCount: user.followerCount },
    (current, isFollowing) => ({
      isFollowing,
      followerCount: current.followerCount + (isFollowing ? 1 : -1)
    })
  );

  function handleClick() {
    const newFollowState = !optimisticState.isFollowing;
    startTransition(async () => {
      updateOptimistic(newFollowState);
      await followAction(newFollowState);
    });
  }

  return (
    <div>
      <p><strong>{user.name}</strong></p>
      <p>{optimisticState.followerCount} followers</p>
      <button onClick={handleClick}>
        {optimisticState.isFollowing ? 'Unfollow' : 'Follow'}
      </button>
    </div>
  );
}
```

```tsx
export async function followUser(name: string) {
  await new Promise((res) => setTimeout(res, 1000));
}

export async function unfollowUser(name: string) {
  await new Promise((res) => setTimeout(res, 1000));
}
```

---

### Optimistically adding to a list

When you need to optimistically add items to a list, use a reducer:

```tsx
import { useState, startTransition } from 'react';
import { addTodo } from './actions.js';
import TodoList from './TodoList';

export default function App() {
  const [todos, setTodos] = useState([
    { id: 1, text: 'Learn React' }
  ]);

  async function addTodoAction(newTodo) {
    const savedTodo = await addTodo(newTodo);
    startTransition(() => {
      setTodos(todos => [...todos, savedTodo]);
    });
  }

  return <TodoList todos={todos} addTodoAction={addTodoAction} />;
}
```

```tsx
import { useOptimistic, startTransition } from 'react';

export default function TodoList({ todos, addTodoAction }) {
  const [optimisticTodos, addOptimisticTodo] = useOptimistic(
    todos,
    (currentTodos, newTodo) => [
      ...currentTodos,
      { id: newTodo.id, text: newTodo.text, pending: true }
    ]
  );

  function handleAddTodo(text) {
    const newTodo = { id: crypto.randomUUID(), text: text };
    startTransition(async () => {
      addOptimisticTodo(newTodo);
      await addTodoAction(newTodo);
    });
  }

  return (
    <div>
      <button onClick={() => handleAddTodo('New todo')}>Add Todo</button>
      <ul>
        {optimisticTodos.map(todo => (
          <li key={todo.id}>
            {todo.text} {todo.pending && "(Adding...)"}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

```tsx
export async function addTodo(todo: any) {
  await new Promise((res) => setTimeout(res, 1000));
  return { ...todo, pending: false };
}
```

---

### Handling multiple action types

When you need to handle multiple types of optimistic updates (such as adding, removing, or updating quantities), use action objects with a reducer:

```tsx
import { useState, startTransition } from 'react';
import { addToCart, removeFromCart, updateQuantity } from './actions.js';
import ShoppingCart from './ShoppingCart';

export default function App() {
  const [cart, setCart] = useState([]);

  const cartActions = {
    async add(item) {
      await addToCart(item);
      startTransition(() => {
        setCart(current => {
          const exists = current.find(i => i.id === item.id);
          if (exists) {
            return current.map(i =>
              i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
            );
          }
          return [...current, { ...item, quantity: 1 }];
        });
      });
    },
    async remove(id) {
      await removeFromCart(id);
      startTransition(() => {
        setCart(current => current.filter(item => item.id !== id));
      });
    },
    async updateQuantity(id, quantity) {
      await updateQuantity(id, quantity);
      startTransition(() => {
        setCart(current =>
          current.map(item =>
            item.id === id ? { ...item, quantity } : item
          )
        );
      });
    }
  };

  return <ShoppingCart cart={cart} cartActions={cartActions} />;
}
```

```tsx
import { useOptimistic, startTransition } from 'react';

export default function ShoppingCart({ cart, cartActions }) {
  const [optimisticCart, dispatch] = useOptimistic(
    cart,
    (currentCart, action) => {
      switch (action.type) {
        case 'add':
          const exists = currentCart.find(item => item.id === action.item.id);
          if (exists) {
            return currentCart.map(item =>
              item.id === action.item.id
                ? { ...item, quantity: item.quantity + 1, pending: true }
                : item
            );
          }
          return [...currentCart, { ...action.item, quantity: 1, pending: true }];
        case 'remove':
          return currentCart.filter(item => item.id !== action.id);
        case 'update_quantity':
          return currentCart.map(item =>
            item.id === action.id
              ? { ...item, quantity: action.quantity, pending: true }
              : item
          );
        default:
          return currentCart;
      }
    }
  );

  function handleAdd(item) {
    startTransition(async () => {
      dispatch({ type: 'add', item });
      await cartActions.add(item);
    });
  }

  function handleRemove(id) {
    startTransition(async () => {
      dispatch({ type: 'remove', id });
      await cartActions.remove(id);
    });
  }

  function handleUpdateQuantity(id, quantity) {
    startTransition(async () => {
      dispatch({ type: 'update_quantity', id, quantity });
      await cartActions.updateQuantity(id, quantity);
    });
  }

  const total = optimisticCart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <div>
      <h2>Shopping Cart</h2>
      <div style={{ marginBottom: 16 }}>
        <button onClick={() => handleAdd({
          id: 1, name: 'T-Shirt', price: 25
        })}>
          Add T-Shirt ($25)
        </button>{' '}
        <button onClick={() => handleAdd({
          id: 2, name: 'Mug', price: 15
        })}>
          Add Mug ($15)
        </button>
      </div>
      {optimisticCart.length === 0 ? (
        <p>Your cart is empty</p>
      ) : (
        <ul>
          {optimisticCart.map(item => (
            <li key={item.id}>
              {item.name} - ${item.price} × {item.quantity} = ${item.price * item.quantity}
              <button
                onClick={() => handleRemove(item.id)}
                style={{ marginLeft: 8 }}
              >
                Remove
              </button>
              {item.pending && ' ...'}
            </li>
          ))}
        </ul>
      )}
      <p><strong>Total: ${total}</strong></p>
    </div>
  );
}
```

```tsx
export async function addToCart(item: any) {
  await new Promise((res) => setTimeout(res, 800));
}

export async function removeFromCart(id: any) {
  await new Promise((res) => setTimeout(res, 800));
}

export async function updateQuantity(id: any, quantity: any) {
  await new Promise((res) => setTimeout(res, 800));
}
```

---

### Optimistic delete with error recovery

When deleting items optimistically, you should handle errors gracefully so the UI rolls back if the server request fails.

```tsx
import { useState, startTransition } from 'react';
import { deleteItem } from './actions.js';
import ItemList from './ItemList';

export default function App() {
  const [items, setItems] = useState([
    { id: 1, name: 'Learn React' },
    { id: 2, name: 'Build an app' },
    { id: 3, name: 'Deploy to production' },
  ]);

  async function deleteAction(id) {
    await deleteItem(id);
    startTransition(() => {
      setItems(current => current.filter(item => item.id !== id));
    });
  }

  return <ItemList items={items} deleteAction={deleteAction} />;
}
```

```tsx
import { useState, useOptimistic, startTransition } from 'react';

export default function ItemList({ items, deleteAction }) {
  const [error, setError] = useState(null);
  const [optimisticItems, removeItem] = useOptimistic(
    items,
    (currentItems, idToRemove) =>
      currentItems.map(item =>
        item.id === idToRemove
          ? { ...item, deleting: true }
          : item
      )
  );

  function handleDelete(id) {
    setError(null);
    startTransition(async () => {
      removeItem(id);
      try {
        await deleteAction(id);
      } catch (e) {
        setError(e.message);
      }
    });
  }

  return (
    <div>
      <h2>Your Items</h2>
      <ul>
        {optimisticItems.map(item => (
          <li
            key={item.id}
            style={{
              opacity: item.deleting ? 0.5 : 1,
              textDecoration: item.deleting ? 'line-through' : 'none',
              transition: 'opacity 0.2s'
            }}
          >
            {item.name}
            <button
              onClick={() => handleDelete(item.id)}
              disabled={item.deleting}
              style={{ marginLeft: 8 }}
            >
              {item.deleting ? 'Deleting...' : 'Delete'}
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p style={{ color: 'red', padding: 8, background: '#fee' }}>
          {error}
        </p>
      )}
    </div>
  );
}
```

```tsx
export async function deleteItem(id: number) {
  await new Promise((res) => setTimeout(res, 1000));
  if (id === 3) {
    throw new Error('Cannot delete. Permission denied.');
  }
}
```

---

## Troubleshooting

### An optimistic state update occurred outside a Transition or Action

You must call the optimistic setter function inside `startTransition` or an Action prop. If you call it outside, the optimistic state will briefly appear and then immediately revert.

```tsx
// 🚩 Incorrect: outside a transition
function handleClick() {
  setOptimistic(newValue);
}

// ✅ Correct: inside a transition
function handleClick() {
  startTransition(async () => {
    setOptimistic(newValue);
  });
}
```

### Cannot update optimistic state while rendering

You cannot call the optimistic setter during the render phase. Call it only inside event handlers, effects, or callbacks.

```tsx
// 🚩 Incorrect: calling during render
function MyComponent() {
  const [isPending, setPending] = useOptimistic(false);
  setPending(true); // Not allowed!
}

// ✅ Correct: calling inside an event handler
function MyComponent() {
  const [isPending, setPending] = useOptimistic(false);

  function handleClick() {
    startTransition(() => {
      setPending(true);
    });
  }
}
```

### My optimistic updates show stale values

If your optimistic state seems to be based on old data, use an updater function or reducer so your update is relative to the current state.

```tsx
// May show stale data
const [optimistic, setOptimistic] = useOptimistic(count);
setOptimistic(5);

// Better: relative updates handle state changes correctly
const [optimistic, adjust] = useOptimistic(count, (current, delta) => current + delta);
adjust(1);
```
