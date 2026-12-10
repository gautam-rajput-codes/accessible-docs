# Unrecoverable Errors with `panic!`

> **In this page:**
> - Learn how the `panic!` macro stops execution when unrecoverable errors occur.
> - Understand how to choose between stack unwinding and aborting on panic.
> - Learn how to read backtraces to track down the source of a bug.

---

## Introduction to `panic!`

Sometimes bad things happen in your code, and there is nothing you can do to fix them. When this happens, Rust provides the `panic!` macro. 

There are two main ways to cause a panic in Rust:
1. **Taking an action that causes a panic**, such as trying to access an array item past its end.
2. **Explicitly calling the `panic!` macro** in your code.

By default, when a panic occurs, your program prints a failure message, unwinds (cleans up the stack), and quits. 

You can also use an environment variable to display the call stack (backtrace). This helps you track down the exact source of the panic.

---

## Unwinding the Stack or Aborting in Response to a Panic

By default, when a panic happens, the program starts **unwinding**. 

Unwinding means Rust walks back up the stack and cleans up data from every function it encountered. However, walking back and cleaning up takes extra work and code space.

### Aborting Instead of Unwinding

Rust lets you choose to immediately **abort** instead of unwinding. Aborting ends the program instantly without cleaning up. 

When your program aborts, the operating system cleans up the memory it was using. 

If you need to make your compiled binary file as small as possible, you can switch from unwinding to aborting by adding `panic = 'abort'` to your _Cargo.toml_ file. 

For example, if you want your release mode to abort on panic, add this configuration:

**Listing 9.x (Cargo.toml):** *Configuring cargo to abort on panic*
```toml
[profile.release]
panic = 'abort'
```

---

## Using the `panic!` Macro Directly

Let’s try calling `panic!` inside a simple program.

**Listing 9-x (src/main.rs):** *Calling the `panic!` macro*
```rust
fn main() {
    panic!("crash and burn");
}
```
*Note: This example is intentionally designed to panic when run.*

When you run this program, you will see output similar to this:

```console
$ cargo run
   Compiling panic v0.1.0 (file:///projects/panic)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.25s
     Running `target/debug/panic`

thread 'main' (6018279) panicked at src/main.rs:2:5:
crash and burn
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace
```

### Reading the Error Message

The last two lines show the error message caused by `panic!`:
- The first line shows our custom message and the exact location in our source code: `src/main.rs:2:5`.
- This means the panic happened on line 2, character 5 of our `src/main.rs` file.

In some cases, the `panic!` call happens inside a library or function that our code called. When that happens, the filename and line number point to the library code where the panic was triggered, rather than our own code.

---

## Buffer Overreads and Out-of-Bounds Access

To see what happens when a panic comes from a library due to a bug in our code, let's look at another example. 

Listing 9-1 attempts to access an index in a vector that is outside the valid range.

**Listing 9-1 (src/main.rs):** *Attempting to access an element beyond the end of a vector, which will cause a call to `panic!`*
```rust
fn main() {
    let v = vec![1, 2, 3];

    v[99];
}
```
*Note: This example does not compile yet / will panic at runtime.*

### Why Rust Panics Here

In this example, we try to access the 100th element of our vector using index `99` (since indexing starts at zero). However, our vector only has three elements. 

In this situation, Rust will panic. Using `[]` to access a vector element expects a valid index. If you pass an invalid index, there is no correct element for Rust to return.

### Comparison with C (Buffer Overreads)

In programming languages like C, reading past the end of a data structure is called **undefined behavior**. 

In C, you might get whatever random data happens to sit in memory right after the structure. This is called a **buffer overread**. It can lead to security vulnerabilities if an attacker manipulates the index to read private data.

### Rust's Safety Protection

To protect your program from buffer overreads and security bugs, Rust stops execution immediately if you try to read an index that does not exist. 

Let's run the out-of-bounds example:

```console
$ cargo run
   Compiling panic v0.1.0 (file:///projects/panic)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.27s
     Running `target/debug/panic`

thread 'main' (6017887) panicked at src/main.rs:4:6:
index out of bounds: the len is 3 but the index is 99
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace
```

This error points directly to line 4 of our `main.rs` file, where we tried to access index `99` of vector `v`.

---

## Using a Panic Backtrace

The error message gives us a helpful note:
> `note: run with RUST_BACKTRACE=1 environment variable to display a backtrace`

### What is a Backtrace?

A **backtrace** is a complete list of every function that was called to reach the point where the error occurred. 

To read a backtrace in Rust:
1. Start from the top of the list.
2. Read downward until you find the files that **you** wrote.
3. That spot is where the problem originated in your code.
4. Lines above that spot are helper functions your code called.
5. Lines below that spot are system functions that started your code.

### Viewing the Backtrace

Let's run our program with the `RUST_BACKTRACE` environment variable set to `1`. 

**Listing 9-2:** *The backtrace generated by a call to `panic!` displayed when the environment variable `RUST_BACKTRACE` is set*
```console
$ RUST_BACKTRACE=1 cargo run
thread 'main' panicked at src/main.rs:4:6:
index out of bounds: the len is 3 but the index is 99
stack backtrace:
   0: rust_begin_unwind
             at /rustc/4d91de4e48198da2e33413efdcd9cd2cc0c46688/library/std/src/panicking.rs:692:5
   1: core::panicking::panic_fmt
             at /rustc/4d91de4e48198da2e33413efdcd9cd2cc0c46688/library/core/src/panicking.rs:75:14
   2: core::panicking::panic_bounds_check
             at /rustc/4d91de4e48198da2e33413efdcd9cd2cc0c46688/library/core/src/panicking.rs:273:5
   3: <usize as core::slice::index::SliceIndex<[T]>>::index
             at file:///home/.rustup/toolchains/1.85/lib/rustlib/src/rust/library/core/src/slice/index.rs:274:10
   4: core::slice::index::<impl core::ops::index::Index<I> for [T]>::index
             at file:///home/.rustup/toolchains/1.85/lib/rustlib/src/rust/library/core/src/slice/index.rs:16:9
   5: <alloc::vec::Vec<T,A> as core::ops::index::Index<I>>::index
             at file:///home/.rustup/toolchains/1.85/lib/rustlib/src/rust/library/alloc/src/vec/mod.rs:3361:9
   6: panic::main
             at ./src/main.rs:4:6
   7: core::ops::function::FnOnce::call_once
             at file:///home/.rustup/toolchains/1.85/lib/rustlib/src/rust/library/core/src/ops/function.rs:250:5
note: Some details are omitted, run with `RUST_BACKTRACE=full` for a verbose backtrace.
```

### Understanding the Output

That is a lot of information! The exact output can vary depending on your operating system and Rust version. 

To see backtraces clearly, **debug symbols** must be enabled. Debug symbols are enabled by default when using `cargo build` or `cargo run` without the `--release` flag.

In Listing 9-2:
- Line 6 of the backtrace points directly to line 4 of `src/main.rs`.
- This tells us exactly where our code caused the problem.

When your code panics in the future, check the first line in the backtrace that mentions a file you wrote. That will show you what action caused the panic so you can fix it.

---

## Summary

We will return to `panic!` later in this chapter to discuss when we should and should not use panic to handle errors. 

Next, we will look at how to handle and recover from errors gracefully using the `Result` type.
