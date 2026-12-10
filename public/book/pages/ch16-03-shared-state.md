# Shared-State Concurrency

> **In this page:**
> - Learn how multiple threads share and access data safely using Mutexes (`Mutex<T>`).
> - Understand why reference counting (`Rc<T>`) is not thread-safe and how atomic reference counting (`Arc<T>`) solves this.
> - Compare interior mutability patterns and explore concurrency risks like deadlocks.

Message passing is a great way to handle concurrency, but it is not the only way. Another method allows multiple threads to access the same shared data.

Think about this slogan from the Go language documentation: “Do not communicate by sharing memory.” 

What does communicating by sharing memory look like? And why do message-passing fans advise against sharing memory?

In programming, channels are similar to single ownership. Once you send a value down a channel, you should no longer use that value. 

Shared-memory concurrency is like multiple ownership. Multiple threads can access the same memory location at the same time. 

As you saw in Chapter 15 with smart pointers, multiple ownership adds complexity because you must manage multiple owners. Fortunately, Rust’s type system and ownership rules help you manage this correctly. 

Let's look at **mutexes**, one of the most common concurrency tools for shared memory.

## Controlling Access with Mutexes

The word **mutex** is short for **mutual exclusion**. A mutex allows only one thread to access data at any given time. 

To access data inside a mutex, a thread must first ask for the mutex's **lock**. 

The lock is a data structure inside the mutex. It tracks which thread currently has exclusive access to the data. We say that the mutex **guards** the data.

### Two Rules of Mutexes

Mutexes can be difficult to use because you must follow two strict rules:
1. You must ask for (acquire) the lock before using the data.
2. When you finish using the data, you must unlock it so other threads can use it.

### A Real-World Example

Imagine a panel discussion at a conference with only one microphone. 
- Before a panelist can speak, they must ask for the microphone. 
- When they get the microphone, they can talk as long as they want. 
- When they finish, they hand the microphone to the next person who asks. 

If a panelist forgets to hand off the microphone, nobody else can speak. If you manage the microphone poorly, the panel fails!

Managing mutexes manually can be tricky. However, Rust’s type system and ownership rules make it impossible to make mistakes with locking and unlocking.

### The API of `Mutex<T>`

Let's use a mutex in a single-threaded program first. Look at Listing 16-12.

**Listing 16-12 (src/main.rs):** *Exploring the API of `Mutex<T>` in a single-threaded context for simplicity*

```rust
use std::sync::Mutex;

fn main() {
    let m = Mutex::new(5);

    {
        let mut num = m.lock().unwrap();
        *num = 6;
    }

    println!("m = {m:?}");
}
```

Here is how this code works:
- We create a `Mutex<T>` using the function `Mutex::new`.
- To read or write the data inside, we call the `lock` method. This pauses the current thread until it gets the lock.
- If another thread holding the lock panicked, our call to `lock` would fail. We use `unwrap` to make our thread panic in that rare case.
- The `lock` method returns a smart pointer called `MutexGuard`. We name it `num`.
- `MutexGuard` acts like a mutable reference to our inner data (`i32`). Because the type of `m` is `Mutex<i32>` (not `i32`), the type system forces us to call `lock` before we can use the integer. You cannot forget!
- `MutexGuard` implements `Deref` to point to the inner data. It also implements `Drop` to automatically release the lock when `MutexGuard` goes out of scope (at the end of the inner block). 
- Because unlocking happens automatically, you never risk forgetting to release the lock.

After the lock drops, we print `m` and see that the inner value changed to `6`.

## Shared Access to `Mutex<T>`

Now let's share a value across multiple threads using `Mutex<T>`. 

We will create 10 threads. Each thread will add `1` to a counter, so the counter goes from `0` to `10`. 

The code in Listing 16-13 has a compiler error. We will use this error to learn how `Mutex<T>` works with threads.

*Note: This example does not compile yet.*

**Listing 16-13 (src/main.rs):** *Ten threads, each incrementing a counter guarded by a `Mutex<T>`*

```rust
use std::sync::Mutex;
use std::thread;

fn main() {
    let counter = Mutex::new(0);
    let mut handles = vec![];

    for _ in 0..10 {
        let handle = thread::spawn(move || {
            let mut num = counter.lock().unwrap();

            *num += 1;
        });
        handles.push(handle);
    }

    for handle in handles {
        handle.join().unwrap();
    }

    println!("Result: {}", *counter.lock().unwrap());
}
```

### What Happens in Listing 16-13?

- We create a `counter` variable holding a `Mutex<T>` with an integer `0`.
- We use a loop to spawn 10 threads. Each thread takes ownership of `counter` via `move`, locks the mutex, and increments the number by `1`.
- In the main thread, we join all handles to wait for the threads to finish. Then we print the final counter value.

When we run `cargo run`, the compiler gives us an error:

```console
$ cargo run
   Compiling shared-state v0.1.0 (file:///projects/shared-state)
error[E0382]: borrow of moved value: `counter`
  --> src/main.rs:21:29
   |
 5 |     let counter = Mutex::new(0);
   |         ------- move occurs because `counter` has type `std::sync::Mutex<i32>`, which does not implement the `Copy` trait
...
 8 |     for _ in 0..10 {
   |     -------------- inside of this loop
 9 |         let handle = thread::spawn(move || {
   |                                    ------- value moved into closure here, in previous iteration of loop
...
21 |     println!("Result: {}", *counter.lock().unwrap());
   |                             ^^^^^^^ value borrowed here after move

For more information about this error, try `rustc --explain E0382`.
error: could not compile `shared-state` (bin "shared-state") due to 1 previous error
```

### Understanding the Error

The error happens because `counter` was moved into a thread during the first loop iteration. You cannot move ownership of `counter` into multiple different threads! 

To fix this, we need multiple ownership, just like we learned in Chapter 15.

## Multiple Ownership with Multiple Threads

In Chapter 15, we shared a value among multiple owners using the smart pointer `Rc<T>` (reference-counted value). 

Let's try wrapping our `Mutex<T>` in an `Rc<T>` and cloning the `Rc<T>` before moving it into each thread. Look at Listing 16-14.

*Note: This example does not compile yet.*

**Listing 16-14 (src/main.rs):** *Attempting to use `Rc<T>` to allow multiple threads to own the `Mutex<T>`*

```rust
use std::rc::Rc;
use std::sync::Mutex;
use std::thread;

fn main() {
    let counter = Rc::new(Mutex::new(0));
    let mut handles = vec![];

    for _ in 0..10 {
        let counter = Rc::clone(&counter);
        let handle = thread::spawn(move || {
            let mut num = counter.lock().unwrap();

            *num += 1;
        });
        handles.push(handle);
    }

    for handle in handles {
        handle.join().unwrap();
    }

    println!("Result: {}", *counter.lock().unwrap());
}
```

When we compile Listing 16-14, we get a different compiler error:

```console
$ cargo run
   Compiling shared-state v0.1.0 (file:///projects/shared-state)
error[E0277]: `Rc<std::sync::Mutex<i32>>` cannot be sent between threads safely
  --> src/main.rs:11:36
   |
11 |           let handle = thread::spawn(move || {
   |                        ------------- ^------
   |                        |             |
   |  ______________________|_____________within this `{closure@src/main.rs:11:36: 11:43}`
   | |                      |
   | |                      required by a bound introduced by this call
12 | |             let mut num = counter.lock().unwrap();
13 | |
14 | |             *num += 1;
15 | |         });
   | |_________^ `Rc<std::sync::Mutex<i32>>` cannot be sent between threads safely
   |
   = help: within `{closure@src/main.rs:11:36: 11:43}`, the trait `Send` is not implemented for `Rc<std::sync::Mutex<i32>>`
note: required because it's used within this closure
  --> src/main.rs:11:36
   |
11 |         let handle = thread::spawn(move || {
   |                                    ^^^^^^^
note: required by a bound in `spawn`
   |
For more information about this error, try `rustc --explain E0277`.
error: could not compile `shared-state` (bin "shared-state") due to 1 previous error
```

### Why `Rc<T>` Fails Across Threads

The key part of the error is: `` `Rc<Mutex<i32>>` cannot be sent between threads safely `` because the `Send` trait is not implemented for `Rc<T>`.

`Rc<T>` is **not safe** to share across threads. 
- When `Rc<T>` updates its reference count (during `clone` or when dropped), it does not use thread-safe operations.
- If two threads update the reference count at the same time, the count can become corrupted.
- This bug can cause memory leaks or cause a value to be dropped too early.

We need a type that behaves like `Rc<T>`, but updates its reference count in a thread-safe way.

## Atomic Reference Counting with `Arc<T>`

Rust provides a type called `Arc<T>` which is safe to use in concurrent situations. 

The `A` stands for **Atomic**. An `Arc<T>` is an **atomically reference-counted** type. 
- Atomics are concurrency primitives that work like primitive types but are safe to share across threads.
- You can learn more about atomics in the standard library documentation for [`std::sync::atomic`].

### Why Aren't All Types Atomic?
Thread safety has a performance cost. 
- If you only work within a single thread, your code runs faster without atomic guarantees.
- You only pay the performance penalty when you truly need thread safety.

### Using `Arc<T>` with `Mutex<T>`

`Arc<T>` and `Rc<T>` have the exact same API. We can fix our program by replacing `Rc` with `Arc`. 

Look at Listing 16-15, which compiles and runs successfully!

**Listing 16-15 (src/main.rs):** *Using an `Arc<T>` to wrap the `Mutex<T>` to be able to share ownership across multiple threads*

```rust
use std::sync::{Arc, Mutex};
use std::thread;

fn main() {
    let counter = Arc::new(Mutex::new(0));
    let mut handles = vec![];

    for _ in 0..10 {
        let counter = Arc::clone(&counter);
        let handle = thread::spawn(move || {
            let mut num = counter.lock().unwrap();

            *num += 1;
        });
        handles.push(handle);
    }

    for handle in handles {
        handle.join().unwrap();
    }

    println!("Result: {}", *counter.lock().unwrap());
}
```

When you run this code, it prints:

```text
Result: 10
```

We did it! We successfully counted from `0` to `10` across multiple threads. 

You can use this pattern to divide complex work among multiple threads. Each thread can update a shared result using `Mutex<T>`. 

*Note: For simple numerical operations, Rust provides specialized atomic types in `std::sync::atomic` that are simpler than `Mutex<T>`. We used `Mutex<T>` here to focus on how mutexes work.*

## Comparing `RefCell<T>`/`Rc<T>` and `Mutex<T>`/`Arc<T>`

You might notice that `counter` is an immutable variable, yet we were able to get a mutable reference to the data inside it. 
- This means `Mutex<T>` provides **interior mutability**, similar to the `Cell` family.
- Just as we used `RefCell<T>` with `Rc<T>` in single-threaded code (Chapter 15), we use `Mutex<T>` with `Arc<T>` in multi-threaded code.

### Concurrency Logic Errors: Deadlocks

Rust protects you from data races, but it cannot prevent all logic errors. 
- In Chapter 15, `Rc<T>` could create reference cycles that lead to memory leaks.
- Similarly, `Mutex<T>` can create **deadlocks**.

A deadlock happens when:
1. Thread A locks Resource 1 and waits for Resource 2.
2. Thread B locks Resource 2 and waits for Resource 1.
Both threads wait for each other forever, freezing the program. 

If you want to learn more, try writing a program that causes a deadlock, or research deadlock prevention strategies for mutexes!

Next, we will look at the `Send` and `Sync` traits and how they apply to custom types.
