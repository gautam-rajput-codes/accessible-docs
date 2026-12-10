# Extracting State Logic into a Reducer

> **In this page:**
> - What a reducer function is and how it works.
> - How to migrate from `useState` to `useReducer` in three simple steps.
> - When and why to use reducers for complex state logic.

> **Introduction:**
> Components with many state updates spread across multiple event handlers can get overwhelming. For these cases, you can combine all your state update logic outside your component into a single function called a **reducer**.

## Consolidate State Logic with a Reducer

As your components grow, it becomes harder to track how state updates happen. For example, the `TaskApp` component below holds an array of tasks in state and uses three different event handlers to add, remove, and edit tasks:

```tsx src/App.tsx
import { useState } from 'react';
import AddTask from './AddTask.js';
import TaskList from './TaskList.js';

interface Task {
  id: number;
  text: string;
  done: boolean;
}

export default function TaskApp() {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);

  function handleAddTask(text: string) {
    setTasks([
      ...tasks,
      {
        id: nextId++,
        text: text,
        done: false,
      },
    ]);
  }

  function handleChangeTask(task: Task) {
    setTasks(
      tasks.map((t) => {
        if (t.id === task.id) {
          return task;
        } else {
          return t;
        }
      })
    );
  }

  function handleDeleteTask(taskId: number) {
    setTasks(tasks.filter((t) => t.id !== taskId));
  }

  return (
    <>
      <h1>Prague itinerary</h1>
      <AddTask onAddTask={handleAddTask} />
      <TaskList
        tasks={tasks}
        onChangeTask={handleChangeTask}
        onDeleteTask={handleDeleteTask}
      />
    </>
  );
}

let nextId = 3;
const initialTasks: Task[] = [
  {id: 0, text: 'Visit Kafka Museum', done: true},
  {id: 1, text: 'Watch a puppet show', done: false},
  {id: 2, text: 'Lennon Wall pic', done: false},
];
```

```tsx src/AddTask.tsx hidden
import { useState } from 'react';

interface AddTaskProps {
  onAddTask: (text: string) => void;
}

export default function AddTask({onAddTask}: AddTaskProps) {
  const [text, setText] = useState('');
  return (
    <>
      <input
        placeholder="Add task"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        onClick={() => {
          setText('');
          onAddTask(text);
        }}>
        Add
      </button>
    </>
  );
}
```

```tsx src/TaskList.tsx hidden
import { useState } from 'react';

interface Task {
  id: number;
  text: string;
  done: boolean;
}

interface TaskListProps {
  tasks: Task[];
  onChangeTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
}

export default function TaskList({tasks, onChangeTask, onDeleteTask}: TaskListProps) {
  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>
          <TaskItem task={task} onChange={onChangeTask} onDelete={onDeleteTask} />
        </li>
      ))}
    </ul>
  );
}

interface TaskItemProps {
  task: Task;
  onChange: (task: Task) => void;
  onDelete: (taskId: number) => void;
}

function TaskItem({task, onChange, onDelete}: TaskItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  let taskContent;
  if (isEditing) {
    taskContent = (
      <>
        <input
          value={task.text}
          onChange={(e) => {
            onChange({
              ...task,
              text: e.target.value,
            });
          }}
        />
        <button onClick={() => setIsEditing(false)}>Save</button>
      </>
    );
  } else {
    taskContent = (
      <>
        {task.text}
        <button onClick={() => setIsEditing(true)}>Edit</button>
      </>
    );
  }
  return (
    <label>
      <input
        type="checkbox"
        checked={task.done}
        onChange={(e) => {
          onChange({
            ...task,
            done: e.target.checked,
          });
        }}
      />
      {taskContent}
      <button onClick={() => onDelete(task.id)}>Delete</button>
    </label>
  );
}
```

Each event handler calls `setTasks` to update the state. As the component grows, state logic scatters everywhere. 

To clean this up, you can move your state logic into a single function outside your component called a **reducer**.

You can migrate from `useState` to `useReducer` in three steps:

1. **Move** from setting state to dispatching actions.
2. **Write** a reducer function.
3. **Use** the reducer in your component.

---

### Step 1: Move from Setting State to Dispatching Actions

Your event handlers currently specify *what to do* by calling `setTasks`:

```tsx
function handleAddTask(text: string) {
  setTasks([
    ...tasks,
    {
      id: nextId++,
      text: text,
      done: false,
    },
  ]);
}

function handleChangeTask(task: Task) {
  setTasks(
    tasks.map((t) => {
      if (t.id === task.id) {
        return task;
      } else {
        return t;
      }
    })
  );
}

function handleDeleteTask(taskId: number) {
  setTasks(tasks.filter((t) => t.id !== taskId));
}
```

Remove all direct state-setting logic. Instead of telling React *what to do* directly, specify *what the user just did* by dispatching an **action** object.

```tsx
function handleAddTask(text: string) {
  dispatch({
    type: 'added',
    id: nextId++,
    text: text,
  });
}

function handleChangeTask(task: Task) {
  dispatch({
    type: 'changed',
    task: task,
  });
}

function handleDeleteTask(taskId: number) {
  dispatch({
    type: 'deleted',
    id: taskId,
  });
}
```

An **action** is a regular JavaScript or TypeScript object that describes what happened. By convention, it has a `type` string property and optional payload fields.

> **Note:**
> Action objects can have any shape, but naming the property `type` is standard practice. The type is specific to your component (for example, `'added'` or `'added_task'`).

---

### Step 2: Write a Reducer Function

A reducer function contains all your state update logic. It takes two arguments—the current `state` and an `action`—and returns the `next state`:

```tsx
function yourReducer(state: StateType, action: ActionType): StateType {
  // Return the next state for React to set
}
```

Here is how you write the reducer for tasks:

```tsx
type Action =
  | { type: 'added'; id: number; text: string }
  | { type: 'changed'; task: Task }
  | { type: 'deleted'; id: number };

function tasksReducer(tasks: Task[], action: Action): Task[] {
  switch (action.type) {
    case 'added': {
      return [
        ...tasks,
        {
          id: action.id,
          text: action.text,
          done: false,
        },
      ];
    }
    case 'changed': {
      return tasks.map((t) => {
        if (t.id === action.task.id) {
          return action.task;
        } else {
          return t;
        }
      });
    }
    case 'deleted': {
      return tasks.filter((t) => t.id !== action.id);
    }
    default: {
      throw Error('Unknown action: ' + (action as Action).type);
    }
  }
}
```

Because the reducer takes state as an argument, you can declare it **outside** your component. This keeps your component code clean and readable.

> **Tip:**
> It is standard convention to use `switch` statements inside reducers, wrapping each `case` in curly braces `{}` to prevent variable scope clashes. Always remember to `return` inside each case!

---

> **Deep Dive: Why are reducers called "reducers"?**
> Reducers are named after the JavaScript array `reduce()` method, which takes an array and accumulates multiple values into a single result (`arr.reduce((sum, num) => sum + num, 0)`).
> Similarly, a React reducer takes the current state and an action, accumulates them, and returns the next state over time.

---

### Step 3: Use the Reducer in Your Component

Import `useReducer` from React and replace `useState`:

```tsx
const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);
```

`useReducer` takes two arguments:
1. The reducer function (`tasksReducer`).
2. The initial state (`initialTasks`).

And it returns an array with two items:
1. The current state (`tasks`).
2. The `dispatch` function to send actions.

Here is the fully wired component:

```tsx src/App.tsx
import { useReducer } from 'react';
import AddTask from './AddTask.js';
import TaskList from './TaskList.js';

interface Task {
  id: number;
  text: string;
  done: boolean;
}

type Action =
  | { type: 'added'; id: number; text: string }
  | { type: 'changed'; task: Task }
  | { type: 'deleted'; id: number };

export default function TaskApp() {
  const [tasks, dispatch] = useReducer(tasksReducer, initialTasks);

  function handleAddTask(text: string) {
    dispatch({
      type: 'added',
      id: nextId++,
      text: text,
    });
  }

  function handleChangeTask(task: Task) {
    dispatch({
      type: 'changed',
      task: task,
    });
  }

  function handleDeleteTask(taskId: number) {
    dispatch({
      type: 'deleted',
      id: taskId,
    });
  }

  return (
    <>
      <h1>Prague itinerary</h1>
      <AddTask onAddTask={handleAddTask} />
      <TaskList
        tasks={tasks}
        onChangeTask={handleChangeTask}
        onDeleteTask={handleDeleteTask}
      />
    </>
  );
}

function tasksReducer(tasks: Task[], action: Action): Task[] {
  switch (action.type) {
    case 'added': {
      return [
        ...tasks,
        {
          id: action.id,
          text: action.text,
          done: false,
        },
      ];
    }
    case 'changed': {
      return tasks.map((t) => {
        if (t.id === action.task.id) {
          return action.task;
        } else {
          return t;
        }
      });
    }
    case 'deleted': {
      return tasks.filter((t) => t.id !== action.id);
    }
    default: {
      throw Error('Unknown action');
    }
  }
}

let nextId = 3;
const initialTasks: Task[] = [
  {id: 0, text: 'Visit Kafka Museum', done: true},
  {id: 1, text: 'Watch a puppet show', done: false},
  {id: 2, text: 'Lennon Wall pic', done: false},
];
```

---

## Comparing `useState` and `useReducer`

- **Code size:** `useState` requires less boilerplate upfront. `useReducer` requires a reducer function and action types, but helps when multiple event handlers update state in complex ways.
- **Readability:** When updates are simple, `useState` is great. When updates are complex, `useReducer` separates the *how* (reducer) from the *what happened* (event handlers).
- **Debugging:** With `useReducer`, you can log actions inside the reducer to trace every state change clearly.
- **Testing:** Reducers are pure functions independent of React components, making them very easy to test in isolation.
- **Preference:** They are fully equivalent; choose whichever fits your team and component best!

---

## Writing Reducers Well

1. **Reducers must be pure:** Given the same inputs, a reducer must always return the exact same output. Do not make network requests, set timeouts, or perform side effects inside a reducer.
2. **Each action describes a single user interaction:** Group multiple related changes into a single descriptive action rather than multiple discrete setters.

---

## Key Takeaways

- To migrate from `useState` to `useReducer`:
  1. Dispatch actions from event handlers.
  2. Write a pure reducer function that calculates the next state.
  3. Replace `useState` with `useReducer`.
- Reducers help structure complex state logic and make debugging easier.
- Reducers must always be pure functions.
- Each action should represent what the user did.

---

## Practice

### Task: Dispatch actions from event handlers

In this exercise, you need to add `dispatch` calls to `ContactList.tsx` and `Chat.tsx` based on the existing `messengerReducer.js`.

```tsx src/App.tsx
import { useReducer } from 'react';
import Chat from './Chat.js';
import ContactList from './ContactList.js';
import { initialState, messengerReducer } from './messengerReducer';

export default function Messenger() {
  const [state, dispatch] = useReducer(messengerReducer, initialState);
  const message = state.message;
  const contact = contacts.find((c) => c.id === state.selectedId)!;
  return (
    <div>
      <ContactList
        contacts={contacts}
        selectedId={state.selectedId}
        dispatch={dispatch}
      />
      <Chat
        key={contact.id}
        message={message}
        contact={contact}
        dispatch={dispatch}
      />
    </div>
  );
}

interface Contact {
  id: number;
  name: string;
  email: string;
}

const contacts: Contact[] = [
  {id: 0, name: 'Taylor', email: 'taylor@mail.com'},
  {id: 1, name: 'Alice', email: 'alice@mail.com'},
  {id: 2, name: 'Bob', email: 'bob@mail.com'},
];
```

```tsx src/messengerReducer.ts
export interface State {
  selectedId: number;
  message: string;
}

export type Action =
  | { type: 'changed_selection'; contactId: number }
  | { type: 'edited_message'; message: string };

export const initialState: State = {
  selectedId: 0,
  message: 'Hello',
};

export function messengerReducer(state: State, action: Action): State {
  switch (action.type) {
    case 'changed_selection': {
      return {
        ...state,
        selectedId: action.contactId,
        message: '',
      };
    }
    case 'edited_message': {
      return {
        ...state,
        message: action.message,
      };
    }
    default: {
      throw Error('Unknown action');
    }
  }
}
```
