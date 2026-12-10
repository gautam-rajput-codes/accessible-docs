# Futures, Tasks, and Threads

> **In this page:**
> - Compare threads and async tasks, and learn why they work well together.
> - Learn rules of thumb for choosing between threads (CPU-bound) and async (I/O-bound).
> - See an example of mixing a thread with an async block.

As we saw in [Chapter 16][ch16]<!-- ignore -->, threads provide one way to handle concurrency. In this chapter, we explored another way: using async with futures and streams. 

When should you choose threads, and when should you choose async? The answer is: it depends! In many cases, you do not choose between threads *or* async. Instead, you use threads *and* async together.

## Threads and Their Tradeoffs

Many operating systems have used threading models for decades. However, threads have downsides:
- They use a fair amount of memory for each thread.
- They require operating system and hardware support. Some embedded systems do not have an operating system at all, meaning they do not have threads.

## Async Tasks and Their Tradeoffs

The async model gives you a different set of tradeoffs. Concurrent operations do not need their own threads. Instead, they run on **tasks**. 

A task is similar to a thread, but the operating system does not manage it. Instead, library-level code called a **runtime** manages tasks.

### The Hierarchy: Runtimes, Tasks, and Futures

Understanding how Rust organizes concurrency helps clarify how these pieces fit together:
- **Futures** are Rust’s smallest unit of concurrency. Each future may contain a tree of other futures.
- **Tasks** are boundaries for asynchronous operations. Concurrency can happen both between tasks and within a task (as a task switches between futures).
- **Runtimes** (specifically executors) manage tasks. 

Tasks are similar to lightweight, runtime-managed threads. But because a runtime manages them instead of the OS, they have extra capabilities.

## Threads vs. Async Tasks: Which Should You Use?

Neither threads nor async tasks are always better. 

- **Threads** offer a simpler programming model in some ways. They act as "fire and forget" boundaries for synchronous operations. They run to completion without interruption unless the OS stops them.
- **Async tasks** allow high concurrency within a single thread or across multiple threads.

In practice, threads and tasks work very well together. Runtimes can move tasks between threads. In fact, the runtime we use—including `spawn_blocking` and `spawn_task`—is multithreaded by default! 

Many runtimes use **work stealing**. This technique transparently moves tasks between threads based on how busy each thread is, which improves overall system performance. This approach requires threads, tasks, and futures all working together.

### Rules of Thumb for Choosing

When deciding which method to use, follow these guidelines:
- **Use threads** if the work is *very parallelizable* (CPU-bound), such as processing chunks of data where each part runs separately.
- **Use async** if the work is *very concurrent* (I/O-bound), such as handling incoming messages from many different sources at unpredictable rates.

## Combining Threads and Async

You do not have to choose just one. You can use threads and async together so each does what it does best. 

**Listing 17-25 (src/main.rs):** *Sending messages with blocking code in a thread and awaiting the messages in an async block*

```rust
use std::{thread, time::Duration};

fn main() {
    let (tx, mut rx) = trpl::channel();

    thread::spawn(move || {
        for i in 1..11 {
            tx.send(i).unwrap();
            thread::sleep(Duration::from_secs(1));
        }
    });

    trpl::block_on(async {
        while let Some(message) = rx.recv().await {
            println!("{message}");
        }
    });
}
```

### How Listing 17-25 Works

1. We create an async channel.
2. We spawn a thread and use the `move` keyword so the thread takes ownership of the channel's sender side.
3. Inside the thread, we send numbers 1 through 10, pausing for one second between each send.
4. We pass an async block to `trpl::block_on` to run our future.
5. Inside that future, we await the incoming messages, just like in our previous message-passing examples.

### Real-World Example

Imagine writing a video encoding application:
- Video encoding is compute-bound, so you run it on a dedicated thread.
- To notify the user interface (UI) when encoding finishes, you use an async channel.

Real-world Rust code often combines threads and async in similar ways.

## Summary

Concurrency appears again in [Chapter 21][ch21]<!-- ignore -->, where we build a web server project. That project applies these concepts to a realistic situation and compares threading versus tasks and futures directly.

No matter which approach you choose, Rust gives you tools to write safe, fast, concurrent code—for everything from embedded systems to high-performance web servers.

Next, we will look at idiomatic ways to model problems and structure solutions as your Rust programs grow larger. We will also see how Rust's idioms compare to object-oriented programming.

[ch16]: ch16-00-concurrency.html
[combining-futures]: ch17-03-more-futures.html#building-our-own-async-abstractions
[streams]: ch17-04-streams.html#composing-streams
[ch21]: ch21-00-final-project-a-web-server.html
