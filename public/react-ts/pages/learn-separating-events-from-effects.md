# Separating Events from Effects

> **In this page:**
> - How to choose between an event handler and an Effect
> - Why Effects are reactive, and event handlers are not
> - What to do when you want a part of your Effect's code to not be reactive
> - What Effect Events are, and how to extract them from your Effects
> - How to read the latest props and state from Effects using Effect Events

Event handlers only re-run when you perform the same interaction again. Unlike event handlers, Effects re-synchronize if some value they read, like a prop or a state variable, is different from what it was during the last render. Sometimes, you also want a mix of both behaviors: an Effect that re-runs in response to some values but not others. This page will teach you how to do that.

## Choosing between event handlers and Effects

First, let's recap the difference between event handlers and Effects.

Imagine you are implementing a chat room component. Your requirements look like this:

1. Your component should automatically connect to the selected chat room.
2. When you click the "Send" button, it should send a message to the chat.

Every time you need to decide between an event handler and an Effect, ask yourself *why* the code needs to run.

### Event handlers run in response to specific interactions

Sending a message should happen *because* the user clicked the "Send" button. The user expects their message to be sent only when they click that button. Therefore, sending a message belongs in an event handler.

Event handlers let you handle specific user interactions:

```tsx
function ChatRoom({ roomId }: { roomId: string }) {
  const [message, setMessage] = useState('');

  function handleSendClick() {
    sendMessage(message);
  }

  return (
    <>
      <input value={message} onChange={e => setMessage(e.target.value)} />
      <button onClick={handleSendClick}>Send</button>
    </>
  );
}
```

With an event handler, you can be sure that `sendMessage(message)` will *only* run if the user presses the button.

### Effects run whenever synchronization is needed

Keeping the component connected to the chat room is different. The reason to run this code is not a specific interaction. It does not matter how the user navigated to the chat room. As long as they are looking at the screen, the component needs to stay connected to the chat server.

This is why connecting to a chat room is an Effect:

```tsx
function ChatRoom({ roomId }: { roomId: string }) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => {
      connection.disconnect();
    };
  }, [roomId]);
}
```

With this code, there is always an active connection to the selected chat server, regardless of user interactions. Whether the user just opened your app, selected a different room, or returned from another screen, your Effect keeps the component synchronized with the correct room.

```tsx
import { useState, useEffect } from 'react';
import { createConnection, sendMessage } from './chat.js';

const serverUrl = 'https://localhost:1234';

function ChatRoom({ roomId }: { roomId: string }) {
  const [message, setMessage] = useState('');

  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]);

  function handleSendClick() {
    sendMessage(message);
  }

  return (
    <>
      <h1>Welcome to the {roomId} room!</h1>
      <input value={message} onChange={e => setMessage(e.target.value)} />
      <button onClick={handleSendClick}>Send</button>
    </>
  );
}

export default function App() {
  const [roomId, setRoomId] = useState('general');
  const [show, setShow] = useState(false);
  return (
    <>
      <label>
        Choose the chat room:{' '}
        <select
          value={roomId}
          onChange={e => setRoomId(e.target.value)}
        >
          <option value="general">general</option>
          <option value="travel">travel</option>
          <option value="music">music</option>
        </select>
      </label>
      <button onClick={() => setShow(!show)}>
        {show ? 'Close chat' : 'Open chat'}
      </button>
      {show && <hr />}
      {show && <ChatRoom roomId={roomId} />}
    </>
  );
}
```

```ts src/chat.ts
export function sendMessage(message: string) {
  console.log('🔵 You sent: ' + message);
}

export function createConnection(serverUrl: string, roomId: string) {
  return {
    connect() {
      console.log('✅ Connecting to "' + roomId + '" room at ' + serverUrl + '...');
    },
    disconnect() {
      console.log('❌ Disconnected from "' + roomId + '" room at ' + serverUrl);
    }
  };
}
```

## Reactive values and reactive logic

Event handlers trigger manually when a user performs an interaction. Effects run automatically whenever synchronization is needed.

Props, state, and variables declared inside your component's body are called **reactive values**. They participate in the rendering data flow. Reactive values can change due to a re-render.

Event handlers and Effects respond to changes differently:

- **Logic inside event handlers is not reactive.** It will not run again unless the user performs the same interaction again. Event handlers can read reactive values without reacting to their changes.
- **Logic inside Effects is reactive.** If your Effect reads a reactive value, you must specify it as a dependency. When that value changes during a re-render, React re-runs your Effect with the new value.

### Logic inside event handlers is not reactive

Consider this line of code:

```tsx
sendMessage(message);
```

When the user edits the `message` input, they are just typing. They do not want to send the message yet. Therefore, `sendMessage(message)` should not be reactive. Placing it inside an event handler ensures it runs only on button clicks.

### Logic inside Effects is reactive

Consider these lines of code:

```tsx
const connection = createConnection(serverUrl, roomId);
connection.connect();
```

When the user changes the `roomId`, they expect to connect to a different room. You want this code to react to changes in `roomId`. Placing it inside an Effect ensures it re-runs whenever `roomId` changes.

## Extracting non-reactive logic out of Effects

Sometimes you want to mix reactive logic with non-reactive logic.

Imagine you want to show a notification when the user connects to the chat. You read the current `theme` (`dark` or `light`) from the props to display the notification in the correct color:

```tsx
function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.on('connected', () => {
      showNotification('Connected!', theme);
    });
    connection.connect();
    return () => {
      connection.disconnect();
    };
  }, [roomId, theme]);
}
```

Because `theme` is read inside the Effect, the linter requires you to include it in the dependency array. However, this causes the chat to re-connect every time the user toggles between the dark and light theme. You *do not* want the connection to restart when the theme changes.

You need a way to separate this non-reactive code from the reactive Effect.

### Declaring an Effect Event

You can use a special Hook called `useEffectEvent` to extract non-reactive logic out of your Effect:

```tsx
import { useEffect, useEffectEvent } from 'react';

function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => {
    showNotification('Connected!', theme);
  });

  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.on('connected', () => {
      onConnected();
    });
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]); // ✅ All dependencies declared
}
```

`onConnected` is an **Effect Event**. It acts like an event handler: the logic inside it is non-reactive, and it always accesses the latest props and state. 

Because `theme` is no longer read directly inside the Effect, you can remove it from the Effect's dependency array. **Effect Events are non-reactive and must be omitted from dependencies.**

```tsx
import { useState, useEffect } from 'react';
import { useEffectEvent } from 'react';
import { createConnection, sendMessage } from './chat.js';
import { showNotification } from './notifications.js';

const serverUrl = 'https://localhost:1234';

function ChatRoom({ roomId, theme }: { roomId: string; theme: string }) {
  const onConnected = useEffectEvent(() => {
    showNotification('Connected!', theme);
  });

  useEffect(() => {
    const connection = createConnection(serverUrl, roomId);
    connection.on('connected', () => {
      onConnected();
    });
    connection.connect();
    return () => connection.disconnect();
  }, [roomId]);

  return <h1>Welcome to the {roomId} room!</h1>;
}

export default function App() {
  const [roomId, setRoomId] = useState('general');
  const [isDark, setIsDark] = useState(false);
  return (
    <>
      <label>
        Choose the chat room:{' '}
        <select
          value={roomId}
          onChange={e => setRoomId(e.target.value)}
        >
          <option value="general">general</option>
          <option value="travel">travel</option>
          <option value="music">music</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={isDark}
          onChange={e => setIsDark(e.target.checked)}
        />
        Use dark theme
      </label>
      <hr />
      <ChatRoom
        roomId={roomId}
        theme={isDark ? 'dark' : 'light'}
      />
    </>
  );
}
```

```ts src/chat.ts
export function createConnection(serverUrl: string, roomId: string) {
  let connectedCallback: (() => void) | undefined;
  let timeout: NodeJS.Timeout;
  return {
    connect() {
      timeout = setTimeout(() => {
        if (connectedCallback) {
          connectedCallback();
        }
      }, 100);
    },
    on(event: string, callback: () => void) {
      if (connectedCallback) {
        throw Error('Cannot add the handler twice.');
      }
      if (event !== 'connected') {
        throw Error('Only "connected" event is supported.');
      }
      connectedCallback = callback;
    },
    disconnect() {
      clearTimeout(timeout);
    }
  };
}
```

```ts src/notifications.ts
import Toastify from 'toastify-js';
import 'toastify-js/src/toastify.css';

export function showNotification(message: string, theme: string) {
  Toastify({
    text: message,
    duration: 2000,
    gravity: 'top',
    position: 'right',
    style: {
      background: theme === 'dark' ? 'black' : 'white',
      color: theme === 'dark' ? 'white' : 'black',
    },
  }).showToast();
}
```

### Reading latest props and state with Effect Events

Effect Events help you avoid suppressing the dependency linter.

Suppose you have an Effect that logs page visits:

```tsx
function Page() {
  useEffect(() => {
    logVisit();
  }, []);
}
```

If you add a `url` prop to your component, each URL represents a different page, so the `logVisit` call should be reactive with respect to `url`:

```tsx
function Page({ url }: { url: string }) {
  useEffect(() => {
    logVisit(url);
  }, [url]);
}
```

Now suppose you want to include the number of items in the shopping cart with every page visit:

```tsx
function Page({ url }: { url: string }) {
  const { items } = useContext(ShoppingCartContext);
  const numberOfItems = items.length;

  useEffect(() => {
    logVisit(url, numberOfItems);
  }, [url]);
}
```

Adding `numberOfItems` to the dependencies would cause the visit to be logged again every time the user adds an item to their cart. But adding an item to the cart is not a page visit!

You can solve this by splitting the code with an Effect Event:

```tsx
function Page({ url }: { url: string }) {
  const { items } = useContext(ShoppingCartContext);
  const numberOfItems = items.length;

  const onVisit = useEffectEvent((visitedUrl: string) => {
    logVisit(visitedUrl, numberOfItems);
  });

  useEffect(() => {
    onVisit(url);
  }, [url]);
}
```

Here, `onVisit` is an Effect Event that reads the latest `numberOfItems` without reacting to its changes. Meanwhile, the Effect remains reactive to changes in `url`.

> **Note:**
> It is best practice to pass changing values (like `url`) as arguments to your Effect Event rather than reading them inside the Effect Event. This ensures that you do not accidentally omit required dependencies from your Effect.

> **Deep Dive:**
> #### Is it okay to suppress the dependency linter instead?
> 
> We strongly recommend **never suppressing the linter**. 
> 
> Suppressing the linter causes React to miss warnings when your Effect needs to react to new values. This leads to subtle bugs, such as reading stale state inside event listeners or timers. Using `useEffectEvent` allows you to keep the linter enabled while safely reading non-reactive values.

### Limitations of Effect Events

Effect Events have two strict rules:
1. **Only call them from inside Effects.**
2. **Never pass them to other components or Hooks.**

Always declare Effect Events directly next to the Effects that use them.

## Key Takeaways

- Event handlers run in response to specific user interactions.
- Effects run whenever synchronization is needed.
- Logic inside event handlers is not reactive.
- Logic inside Effects is reactive.
- You can move non-reactive logic from Effects into Effect Events.
- Only call Effect Events from inside Effects.
- Do not pass Effect Events to other components or Hooks.

## Practice

### Fix a variable that doesn't update

This `Timer` component has a counter that increments every second. The increment step can be adjusted with buttons. However, clicking the plus button does not update the increment step inside the Effect. Find and fix the mistake.

```tsx
import { useState, useEffect } from 'react';

export default function Timer() {
  const [count, setCount] = useState(0);
  const [increment, setIncrement] = useState(1);

  useEffect(() => {
    const id = setInterval(() => {
      setCount(c => c + increment);
    }, 1000);
    return () => {
      clearInterval(id);
    };
  }, [increment]);

  return (
    <>
      <h1>
        Counter: {count}
        <button onClick={() => setCount(0)}>Reset</button>
      </h1>
      <hr />
      <p>
        Every second, increment by:
        <button disabled={increment === 0} onClick={() => {
          setIncrement(i => i - 1);
        }}>–</button>
        <b>{increment}</b>
        <button onClick={() => {
          setIncrement(i => i + 1);
        }}>+</button>
      </p>
    </>
  );
}
```

### Fix a freezing counter

If you keep pressing the plus or minus buttons faster than once per second in the previous example, the timer pauses because the Effect re-synchronizes on every `increment` change. Fix this issue using `useEffectEvent` so the timer ticks continuously without interruptions.

```tsx
import { useState, useEffect } from 'react';
import { useEffectEvent } from 'react';

export default function Timer() {
  const [count, setCount] = useState(0);
  const [increment, setIncrement] = useState(1);

  const onTick = useEffectEvent(() => {
    setCount(c => c + increment);
  });

  useEffect(() => {
    const id = setInterval(() => {
      onTick();
    }, 1000);
    return () => {
      clearInterval(id);
    };
  }, []);

  return (
    <>
      <h1>
        Counter: {count}
        <button onClick={() => setCount(0)}>Reset</button>
      </h1>
      <hr />
      <p>
        Every second, increment by:
        <button disabled={increment === 0} onClick={() => {
          setIncrement(i => i - 1);
        }}>–</button>
        <b>{increment}</b>
        <button onClick={() => {
          setIncrement(i => i + 1);
        }}>+</button>
      </p>
    </>
  );
}
```
