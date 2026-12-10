# Applying Concurrency with Async

> **In this page:**
> - How async concurrency compares to thread-based concurrency from Chapter 16.
> - Creating and managing tasks using `spawn_task`, join handles, and `trpl::join`.
> - Passing messages between tasks and using `async move` and `trpl::join!`.

In this section, we apply async to the same concurrency challenges we solved with threads in Chapter 16. Because we already covered many key ideas there, this section focuses on the differences between threads and futures.

Often, async concurrency APIs look similar to thread APIs. Sometimes, however, they are quite different. Even when they look similar, they often behave differently and have distinct performance traits.

## Creating a New Task with `spawn_task`

The first operation we tackled in Chapter 16 was counting up on two separate threads using `thread::spawn`. We can do the same thing with async. 

The `trpl` crate provides:
- A `spawn_task` function that works much like `thread::spawn`.
- A `sleep` function that is the async version of `thread::sleep`.

We can combine these to implement our counting example, as shown in Listing 17-6.

**Listing 17-6 (src/main.rs):** *Creating a new task to print one thing while the main task prints something else*
```rust
use std::time::Duration;

fn main() {
    trpl::block_on(async {
        trpl::spawn_task(async {
            for i in 1..10 {
                println!("hi number {i} from the first task!");
                trpl::sleep(Duration::from_millis(500)).await;
            }
        });

        for i in 1..5 {
            println!("hi number {i} from the second task!");
            trpl::sleep(Duration::from_millis(500)).await;
        }
    });
}
```

We start by setting up our `main` function with `trpl::block_on` so our top-level function can be async.

> Note: From this point forward, every example includes this exact same wrapping code with `trpl::block_on` in `main`, so we often omit it just as we do with `main`. Remember to include it in your code!

Inside that block, we write two loops. Each loop calls `trpl::sleep`, which waits for half a second (500 milliseconds) before continuing. We put one loop inside `trpl::spawn_task` and the other directly in the top-level `for` loop. We also add `.await` after each `sleep` call.

This code behaves similarly to the thread-based version. When you run it, the messages may appear in a different order in your terminal:

```text
hi number 1 from the second task!
hi number 1 from the first task!
hi number 2 from the first task!
hi number 2 from the second task!
hi number 3 from the first task!
hi number 3 from the second task!
hi number 4 from the first task!
hi number 4 from the second task!
hi number 5 from the first task!
```

This version stops as soon as the main `for` loop finishes. This happens because the task spawned by `spawn_task` shuts down when the `main` function ends. 

If you want the spawned task to run all the way to completion, you must use a join handle to wait for it. With threads, we called the `.join()` method to block until the thread finished. With async, we can use `.await` on the task handle because the handle itself is a future. Its `Output` type is a `Result`, so we also call `.unwrap()` after awaiting it, as shown in Listing 17-7.

**Listing 17-7 (src/main.rs):** *Using `await` with a join handle to run a task to completion*
```rust
        let handle = trpl::spawn_task(async {
            for i in 1..10 {
                println!("hi number {i} from the first task!");
                trpl::sleep(Duration::from_millis(500)).await;
            }
        });

        for i in 1..5 {
            println!("hi number {i} from the second task!");
            trpl::sleep(Duration::from_millis(500)).await;
        }

        handle.await.unwrap();
```

This updated version runs until *both* loops finish:

```text
hi number 1 from the second task!
hi number 1 from the first task!
hi number 2 from the first task!
hi number 2 from the second task!
hi number 3 from the first task!
hi number 3 from the second task!
hi number 4 from the first task!
hi number 4 from the second task!
hi number 5 from the first task!
hi number 6 from the first task!
hi number 7 from the first task!
hi number 8 from the first task!
hi number 9 from the first task!
```

So far, async and threads give similar results with different syntax: we use `.await` instead of calling `join()`, and we await our `sleep` calls.

The major difference is that we did not need to spawn another operating system thread. In fact, we do not even need to spawn a separate task here. Because async blocks compile into anonymous futures, we can place each loop inside its own async block and have the runtime run both to completion using `trpl::join`.

In Chapter 16, we used the `join` method on `JoinHandle`. The `trpl::join` function is similar, but for futures. When you pass it two futures, it produces a single new future whose output is a tuple containing the output of each input future once *both* complete. 

In Listing 17-8, we use `trpl::join` to wait for both `fut1` and `fut2`. Notice that we do *not* await `fut1` and `fut2` individually; instead, we await the combined future produced by `trpl::join`. We ignore its output because it is just a tuple containing two unit values (`()`).

**Listing 17-8 (src/main.rs):** *Using `trpl::join` to await two anonymous futures*
```rust
        let fut1 = async {
            for i in 1..10 {
                println!("hi number {i} from the first task!");
                trpl::sleep(Duration::from_millis(500)).await;
            }
        };

        let fut2 = async {
            for i in 1..5 {
                println!("hi number {i} from the second task!");
                trpl::sleep(Duration::from_millis(500)).await;
            }
        };

        trpl::join(fut1, fut2).await;
```

When we run this, both futures run to completion:

```text
hi number 1 from the first task!
hi number 1 from the second task!
hi number 2 from the first task!
hi number 2 from the second task!
hi number 3 from the first task!
hi number 3 from the second task!
hi number 4 from the first task!
hi number 4 from the second task!
hi number 5 from the first task!
hi number 6 from the first task!
hi number 7 from the first task!
hi number 8 from the first task!
hi number 9 from the first task!
```

Notice that you see the exact same order every time. This differs from threads and from `trpl::spawn_task` in Listing 17-7. 

Why? The `trpl::join` function is *fair*. It checks each future equally often, alternates between them, and never lets one race ahead if the other is ready. 

With threads, the operating system decides which thread runs and for how long. With async Rust, the runtime decides which task to check. Runtimes do not have to guarantee fairness for every operation, but they often provide APIs to let you choose.

Try experimenting with these variations to see what happens:
- Remove the async block from around either or both loops.
- Await each async block immediately after defining it.
- Wrap only the first loop in an async block, and await the resulting future after the second loop's body.

Try to predict the output for each case before running the code!

## Sending Data Between Two Tasks Using Message Passing

Sharing data between futures is also familiar: we use message passing, but with async versions of the types and functions. 

In Listing 17-9, we begin with a single async block—without spawning a separate task or thread.

**Listing 17-9 (src/main.rs):** *Creating an async channel and assigning the two halves to `tx` and `rx`*
```rust
        let (tx, mut rx) = trpl::channel();

        let val = String::from("hi");
        tx.send(val).unwrap();

        let received = rx.recv().await.unwrap();
        println!("received '{received}'");
```

Here, we use `trpl::channel`, which is the async version of the multiple-producer, single-consumer channel from Chapter 16. The async version differs slightly:
- It uses a mutable receiver `rx`.
- Its `recv` method returns a future that we must `.await` rather than returning the value directly.

We can send messages from the sender to the receiver without spawning a separate thread or task. We merely await the `rx.recv` call.

The synchronous `Receiver::recv` method in `std::mpsc::channel` blocks until it receives a message. The `trpl::Receiver::recv` method does not block because it is async. Instead, it hands control back to the runtime until a message arrives or the channel closes. 

By contrast, we do not await the `send` call because it does not block (the channel is unbounded).

> Note: Because all this async code runs inside a `trpl::block_on` call, everything inside can avoid blocking. However, code *outside* it blocks until `block_on` finishes. This is the main point of `trpl::block_on`: it lets you choose where to bridge synchronous and asynchronous code.

In Listing 17-9, the message arrives immediately. However, there is no concurrency yet; everything happens sequentially.

Let's add concurrency by sending a series of messages and sleeping between them, as shown in Listing 17-10.

**Listing 17-10 (src/main.rs):** *Sending and receiving multiple messages over the async channel and sleeping with an `await` between each message*
```rust,ignore
        let (tx, mut rx) = trpl::channel();

        let vals = vec![
            String::from("hi"),
            String::from("from"),
            String::from("the"),
            String::from("future"),
        ];

        for val in vals {
            tx.send(val).unwrap();
            trpl::sleep(Duration::from_millis(500)).await;
        }

        while let Some(value) = rx.recv().await {
            println!("received '{value}'");
        }
```
*Note: This example does not compile yet.*

To receive multiple messages when we do not know how many are coming, we use a loop we haven't seen yet: the `while let` conditional loop. This is the loop version of the `if let` construct from Chapter 6. The loop continues running as long as the pattern matches the value.

The `rx.recv` call produces a future, which we await. The runtime pauses the future until it is ready. When a message arrives, the future resolves to `Some(message)`. When the channel closes, the future resolves to `None`, indicating there are no more values and we should stop awaiting.

Unfortunately, this code has two problems:
1. The messages do not arrive at half-second intervals. They all arrive at once, 2 seconds after the program starts.
2. The program never exits! It waits forever for new messages. (You can shut it down using `Ctrl`+`C`.)

### Code Within One Async Block Executes Linearly

Why do the messages come in all at once after a delay? Within a single async block, `await` keywords execute in the exact order they appear in the code.

Because there is only one async block in Listing 17-10, everything runs linearly. All `tx.send` calls happen, interspersed with `trpl::sleep` calls. Only after those finish does the `while let` loop start processing the `recv` calls. There is still no concurrency.

To fix this, we put the send operations and receive operations into their own separate async blocks, as shown in Listing 17-11. Then the runtime can execute them concurrently using `trpl::join`.

**Listing 17-11 (src/main.rs):** *Separating `send` and `recv` into their own `async` blocks and awaiting the futures for those blocks*
```rust,ignore
        let tx_fut = async {
            let vals = vec![
                String::from("hi"),
                String::from("from"),
                String::from("the"),
                String::from("future"),
            ];

            for val in vals {
                tx.send(val).unwrap();
                trpl::sleep(Duration::from_millis(500)).await;
            }
        };

        let rx_fut = async {
            while let Some(value) = rx.recv().await {
                println!("received '{value}'");
            }
        };

        trpl::join(tx_fut, rx_fut).await;
```
*Note: This example does not compile yet.*

With Listing 17-11, messages print at 500-millisecond intervals. 

### Moving Ownership Into an Async Block

The program still never exits, because of how `while let` interacts with `trpl::join`:
- `trpl::join` completes only when *both* child futures complete.
- `tx_fut` completes after sending the last message and sleeping.
- `rx_fut` completes only when the `while let` loop ends.
- The `while let` loop ends only when `rx.recv().await` produces `None`.
- `rx.recv` returns `None` only when the sender side (`tx`) is dropped or closed.
- `tx` is not dropped until the outermost async block in `block_on` ends.
- That outer block cannot end because it is waiting for `trpl::join` to complete.

Currently, the sending async block only *borrows* `tx`. If we *move* `tx` into that async block, `tx` will be dropped as soon as the block ends. 

Just like closures in Chapters 13 and 16, async blocks support the `move` keyword. In Listing 17-12, we change the sending block from `async` to `async move`.

**Listing 17-12 (src/main.rs):** *A revision of the code from Listing 17-11 that correctly shuts down when complete*
```rust
        let (tx, mut rx) = trpl::channel();

        let tx_fut = async move {
            // --snip--
```

When we run this version, it shuts down gracefully after all messages are sent and received.

### Joining a Number of Futures with the `join!` Macro

Because our async channel supports multiple producers, we can clone `tx` to send messages from multiple futures, as shown in Listing 17-13.

**Listing 17-13 (src/main.rs):** *Using multiple producers with async blocks*
```rust
        let (tx, mut rx) = trpl::channel();

        let tx1 = tx.clone();
        let tx1_fut = async move {
            let vals = vec![
                String::from("hi"),
                String::from("from"),
                String::from("the"),
                String::from("future"),
            ];

            for val in vals {
                tx1.send(val).unwrap();
                trpl::sleep(Duration::from_millis(500)).await;
            }
        };

        let rx_fut = async {
            while let Some(value) = rx.recv().await {
                println!("received '{value}'");
            }
        };

        let tx_fut = async move {
            let vals = vec![
                String::from("more"),
                String::from("messages"),
                String::from("for"),
                String::from("you"),
            ];

            for val in vals {
                tx.send(val).unwrap();
                trpl::sleep(Duration::from_millis(1500)).await;
            }
        };

        trpl::join!(tx1_fut, tx_fut, rx_fut);
```

Here is what happens in Listing 17-13:
1. We clone `tx` to create `tx1` outside the first async block.
2. We move `tx1` into the first async block (`tx1_fut`).
3. We move the original `tx` into a second async block (`tx_fut`) that sends messages more slowly.
4. Both sending blocks use `async move` so that `tx` and `tx1` are dropped when their blocks finish, allowing the channel to close properly.
5. We switch from `trpl::join` to the `trpl::join!` macro, which can handle an arbitrary number of futures known at compile time.

When we run this code, messages arrive from both senders according to their respective delay intervals:

```text
received 'hi'
received 'more'
received 'from'
received 'the'
received 'messages'
received 'future'
received 'for'
received 'you'
```

We have now explored message passing between futures, sequential execution inside async blocks, moving ownership into async blocks, and joining multiple futures. Next, we will discuss how and why to yield control back to the runtime.
