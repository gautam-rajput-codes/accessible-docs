# Using Threads to Run Code Simultaneously

> **In this page:**
> - How to create independent execution threads in Rust using `thread::spawn`.
> - How to wait for threads to finish using `JoinHandle` and `.join()`.
> - How to transfer data ownership into threads using `move` closures.

## What is a Thread?

Most operating systems run a program inside a **process**. An operating system can manage multiple processes at the same time.

Inside a single program, you can also have independent parts running at the same time. We call these independent parts **threads**. For example, a web server uses multiple threads to answer many user requests at the exact same time.

### Why Use Threads?

Splitting your program into multiple threads can make it run faster. However, it also adds complexity. 

Because threads run at the same time, Rust does not guarantee the order in which code on different threads runs. This can cause issues such as:

- **Race conditions**: Threads access data or resources in an inconsistent order.
- **Deadlocks**: Two threads wait for each other forever, stopping both from finishing.
- **Hard-to-reproduce bugs**: Bugs happen only in certain situations and are very difficult to fix.

Rust helps prevent some of these problems, but multithreaded programming still requires careful thought and a different code structure than single-threaded programs.

### Rust's Thread Model

Programming languages implement threads in different ways. The Rust standard library uses a **1:1 thread model**. This means every language thread uses exactly one operating system thread. 

Other libraries (crates) offer different models. Rust's `async` system (which we cover in the next chapter) provides another way to handle concurrency.

---

## Creating a New Thread with `spawn`

To create a new thread, call the `thread::spawn` function. Pass it a closure (which we talked about in Chapter 13) containing the code you want the new thread to run. 

**Listing 16-1 (src/main.rs):** *Creating a new thread to print one thing while the main thread prints something else*
```rust
use std::thread;
use std::time::Duration;

fn main() {
    thread::spawn(|| {
        for i in 1..10 {
            println!("hi number {i} from the spawned thread!");
            thread::sleep(Duration::from_millis(1));
        }
    });

    for i in 1..5 {
        println!("hi number {i} from the main thread!");
        thread::sleep(Duration::from_millis(1));
    }
}
```

### Main Thread Shutdown Behavior

When the main thread of a Rust program finishes, all spawned threads shut down immediately. They stop running whether they finished their work or not.

The output of this program can change every time you run it. An example output looks like this:

```text
hi number 1 from the main thread!
hi number 1 from the spawned thread!
hi number 2 from the main thread!
hi number 2 from the spawned thread!
hi number 3 from the main thread!
hi number 3 from the spawned thread!
hi number 4 from the main thread!
hi number 4 from the spawned thread!
hi number 5 from the spawned thread!
```

### How `thread::sleep` Works

The calls to `thread::sleep` pause a thread for a short moment. This lets another thread run. 

The threads take turns, but the operating system decides the exact order. Because of this:
- The main thread might print first, even if the print statement for the spawned thread appears first in the code.
- The spawned thread might only reach `5` before the main thread finishes and shuts down the whole program.

If you run this code and only see output from the main thread, try increasing the numbers in the ranges. This gives the operating system more chances to switch between threads.

---

## Waiting for All Threads to Finish

In Listing 16-1, the spawned thread often stops early because the main thread ends. Also, because thread order is not guaranteed, the spawned thread might not even get a chance to run!

To fix this, save the return value of `thread::spawn` in a variable. 

### Using `JoinHandle`

The return type of `thread::spawn` is `JoinHandle<T>`. A `JoinHandle` is an owned value. When you call the `join` method on it, your program waits for that thread to finish running.

**Listing 16-2 (src/main.rs):** *Saving a `JoinHandle<T>` from `thread::spawn` to guarantee the thread runs to completion*
```rust
use std::thread;
use std::time::Duration;

fn main() {
    let handle = thread::spawn(|| {
        for i in 1..10 {
            println!("hi number {i} from the spawned thread!");
            thread::sleep(Duration::from_millis(1));
        }
    });

    for i in 1..5 {
        println!("hi number {i} from the main thread!");
        thread::sleep(Duration::from_millis(1));
    }

    handle.join().unwrap();
}
```

### What is Blocking?

When you call `join` on a handle, the current thread **blocks**. This means the current thread stops working and cannot exit until the target thread finishes.

Because we placed `handle.join()` at the end of `main`, the program output looks similar to this:

```text
hi number 1 from the main thread!
hi number 2 from the main thread!
hi number 1 from the spawned thread!
hi number 3 from the main thread!
hi number 2 from the spawned thread!
hi number 4 from the main thread!
hi number 3 from the spawned thread!
hi number 4 from the spawned thread!
hi number 5 from the spawned thread!
hi number 6 from the spawned thread!
hi number 7 from the spawned thread!
hi number 8 from the spawned thread!
hi number 9 from the spawned thread!
```

The two threads continue alternating, but the main thread waits because of `handle.join()` and does not end until the spawned thread is finished.

### Changing When `join` is Called

What happens if we move `handle.join()` before the `for` loop in `main`?

**Listing (src/main.rs):**
```rust
use std::thread;
use std::time::Duration;

fn main() {
    let handle = thread::spawn(|| {
        for i in 1..10 {
            println!("hi number {i} from the spawned thread!");
            thread::sleep(Duration::from_millis(1));
        }
    });

    handle.join().unwrap();

    for i in 1..5 {
        println!("hi number {i} from the main thread!");
        thread::sleep(Duration::from_millis(1));
    }
}
```

The main thread waits for the spawned thread to finish first, and then runs its own `for` loop. The output is no longer interleaved:

```text
hi number 1 from the spawned thread!
hi number 2 from the spawned thread!
hi number 3 from the spawned thread!
hi number 4 from the spawned thread!
hi number 5 from the spawned thread!
hi number 6 from the spawned thread!
hi number 7 from the spawned thread!
hi number 8 from the spawned thread!
hi number 9 from the spawned thread!
hi number 1 from the main thread!
hi number 2 from the main thread!
hi number 3 from the main thread!
hi number 4 from the main thread!
```

Small details, such as where `join` is called, can affect whether or not your threads run at the same time.

---

## Using `move` Closures with Threads

We often use the `move` keyword with closures passed to `thread::spawn`. 

When you use `move`, the closure takes ownership of the values it uses from its environment. This transfers ownership of those values from one thread to another. We discussed `move` in Chapter 13. Now let's examine how `move` interacts with `thread::spawn`.

### Passing Data to a Spawned Thread

In Listing 16-1, our closure took no arguments and used no data from the main thread. 

To use data from the main thread inside a spawned thread, the closure must capture that data. Listing 16-3 shows an attempt to create a vector in the main thread and use it in the spawned thread. 

*Note: This example does not compile yet.*

**Listing 16-3 (src/main.rs):** *Attempting to use a vector created by the main thread in another thread*
```rust
use std::thread;

fn main() {
    let v = vec![1, 2, 3];

    let handle = thread::spawn(|| {
        println!("Here's a vector: {v:?}");
    });

    handle.join().unwrap();
}
```

### Why Listing 16-3 Fails to Compile

The closure uses `v`, so it captures `v`. Because `thread::spawn` runs this closure in a new thread, you might expect to access `v` inside that new thread. However, compiling this code gives an error:

```console
$ cargo run
   Compiling threads v0.1.0 (file:///projects/threads)
error[E0373]: closure may outlive the current function, but it borrows `v`, which is owned by the current function
 --> src/main.rs:6:32
  |
6 |     let handle = thread::spawn(|| {
  |                                ^^ may outlive borrowed value `v`
7 |         println!("Here's a vector: {v:?}");
  |                                     - `v` is borrowed here
  |
note: function requires argument type to outlive `'static`
 --> src/main.rs:6:18
  |
6 |       let handle = thread::spawn(|| {
  |  __________________^
7 | |         println!("Here's a vector: {v:?}");
8 | |     });
  | |______^
help: to force the closure to take ownership of `v` (and any other referenced variables), use the `move` keyword
  |
6 |     let handle = thread::spawn(move || {
  |                                ++++
```

Rust infers how to capture `v`. Because `println!` only needs a reference to `v`, the closure tries to **borrow** `v`. 

However, there is a problem: Rust cannot tell how long the spawned thread will run, so it doesn't know whether the reference to `v` will always remain valid.

### A Dangerous Situation

Listing 16-4 shows a scenario where the reference to `v` is even less likely to be valid.

*Note: This example does not compile yet.*

**Listing 16-4 (src/main.rs):** *A thread with a closure that attempts to capture a reference to `v` from a main thread that drops `v`*
```rust
use std::thread;

fn main() {
    let v = vec![1, 2, 3];

    let handle = thread::spawn(|| {
        println!("Here's a vector: {v:?}");
    });

    drop(v); // oh no!

    handle.join().unwrap();
}
```

If Rust allowed us to run this code, the spawned thread might be put in the background without running immediately. The spawned thread holds a reference to `v`, but the main thread immediately drops `v` using the `drop` function from Chapter 15. 

When the spawned thread finally executes, `v` no longer exists, making the reference invalid. Oh no!

### Fixing the Error with `move`

To fix the compiler error in Listing 16-3, we follow the compiler's advice:

```text
help: to force the closure to take ownership of `v` (and any other referenced variables), use the `move` keyword
  |
6 |     let handle = thread::spawn(move || {
  |                                ++++
```

By adding the `move` keyword before the closure, we force the closure to **take ownership** of the values it uses, instead of borrowing them. 

Listing 16-5 compiles and runs successfully:

**Listing 16-5 (src/main.rs):** *Using the `move` keyword to force a closure to take ownership of the values it uses*
```rust
use std::thread;

fn main() {
    let v = vec![1, 2, 3];

    let handle = thread::spawn(move || {
        println!("Here's a vector: {v:?}");
    });

    handle.join().unwrap();
}
```

### Can We Use `move` on Listing 16-4?

What if we try the same fix on Listing 16-4 where the main thread called `drop`? 

This fix will not work because Listing 16-4 is disallowed for a different reason. If we add `move` to the closure, we move `v` into the closure's environment. We can no longer call `drop(v)` on it in the main thread. We get this compiler error instead:

```console
$ cargo run
   Compiling threads v0.1.0 (file:///projects/threads)
error[E0382]: use of moved value: `v`
  --> src/main.rs:10:10
   |
 4 |     let v = vec![1, 2, 3];
   |         - move occurs because `v` has type `Vec<i32>`, which does not implement the `Copy` trait
 5 |
 6 |     let handle = thread::spawn(move || {
   |                                ------- value moved into closure here
 7 |         println!("Here's a vector: {v:?}");
   |                                     - variable moved due to use in closure
...
10 |     drop(v); // oh no!
   |          ^ value used here after move
   |
help: consider cloning the value before moving it into the closure
   |
 6 ~     let value = v.clone();
 7 ~     let handle = thread::spawn(move || {
 8 ~         println!("Here's a vector: {value:?}");
   |
```

### How Rust Ownership Rules Protect You

Rust's ownership rules have saved us again:
- We got an error in Listing 16-3 because Rust was conservative and only borrowed `v` for the thread, which meant the main thread could theoretically invalidate the spawned thread's reference.
- By telling Rust to move ownership of `v` to the spawned thread, we guarantee that the main thread will not use `v` anymore.
- If we change Listing 16-4 in the same way, we violate ownership rules when trying to use `v` in the main thread. 

The `move` keyword overrides Rust's conservative default of borrowing; it never lets you violate the ownership rules.

Now that we have covered what threads are and the methods supplied by the thread API, let's look at some situations in which we can use threads.
