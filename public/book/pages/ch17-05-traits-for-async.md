<a id="digging-into-the-traits-for-async"></a>

# A Closer Look at the Traits for Async

> **In this page:**
> - How the `Future` trait works under the hood, including the `poll` method and `Poll` enum.
> - Why pinning (`Pin` and `Unpin`) is needed for self-referential futures and collections of futures.
> - How the `Stream` trait combines asynchronous futures with asynchronous iterators.

Throughout this chapter, we have used the `Future`, `Stream`, and `StreamExt` traits in various ways. Normally, you do not need to worry about the deep details of how they work for everyday Rust work. 

However, you will sometimes encounter situations where you need to understand these traits, the `Pin` type, and the `Unpin` trait. In this section, we will explain these details. We will leave the extremely deep dive for other documentation.

<a id="future"></a>

## The `Future` Trait

Let's look closely at how the `Future` trait works. Here is how Rust defines it:

```rust
use std::pin::Pin;
use std::task::{Context, Poll};

pub trait Future {
    type Output;

    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}
```

This definition includes new types and syntax we have not seen before. Let's walk through it piece by piece.

First, `Future` has an associated type called `Output`. This states what type the future resolves to when it finishes. This is similar to the `Item` associated type in the `Iterator` trait.

Second, `Future` has a `poll` method. This method takes a special `Pin` reference for `self` and a mutable reference to a `Context` type. It returns a `Poll<Self::Output>`. 

We will talk about `Pin` and `Context` shortly. For now, let's look at the `Poll` type returned by `poll`:

```rust
pub enum Poll<T> {
    Ready(T),
    Pending,
}
```

The `Poll` type is similar to an `Option`. It has two variants:
- `Ready(T)`: The future has finished its work, and the value `T` is ready.
- `Pending`: The future still has work to do, and the caller must check again later.

> Note: It is rare to call `poll` directly. If you do, remember that with most futures, you should not call `poll` again after the future returns `Ready`. Many futures will panic if you poll them after they become ready. Futures that are safe to poll again state so in their documentation. This is similar to how `Iterator::next` behaves.

When you write code with `await`, Rust compiles it into code that calls `poll`. For example, if we look back at printing a page title once it resolves, Rust compiles it into something like this:

```rust
match page_title(url).poll() {
    Ready(page_title) => match page_title {
        Some(title) => println!("The title for {url} was {title}"),
        None => println!("{url} had no title"),
    }
    Pending => {
        // But what goes here?
    }
}
```

What should happen when the future is still `Pending`? We need a way to try again until the future is ready. In other words, we need a loop:

```rust
let mut page_title_fut = page_title(url);
loop {
    match page_title_fut.poll() {
        Ready(value) => match page_title {
            Some(title) => println!("The title for {url} was {title}"),
            None => println!("{url} had no title"),
        }
        Pending => {
            // continue
        }
    }
}
```

If Rust compiled `await` into a simple blocking loop like this, every `await` would block the thread. That would ruin async programming! 

Instead, Rust ensures the loop can hand off control. It pauses work on this future so other futures can run, then checks this future again later. An async runtime handles this scheduling and coordination.

In the section on message passing, we discussed waiting on `rx.recv`. The `recv` call returns a future, and awaiting it polls the future. 

The runtime pauses the future until it is ready with `Some(message)` or `None` (when the channel closes). With our understanding of `Future::poll`, we can see how this works:
- The runtime knows the future is not ready when `poll` returns `Poll::Pending`.
- The runtime knows the future is ready when `poll` returns `Poll::Ready(Some(message))` or `Poll::Ready(None)`.

The exact details of how a runtime does this are beyond this book. The key mechanic is simple: a runtime *polls* each future it manages, putting the future back to sleep when it is not yet ready.

<a id="pinning-and-the-pin-and-unpin-traits"></a>
<a id="the-pin-and-unpin-traits"></a>

## The `Pin` Type and the `Unpin` Trait

Earlier, we used the `trpl::join!` macro to await three futures at once. However, you often have a collection (like a vector) of futures whose number is only known at runtime. 

If we change our code to put three futures into a vector and call `trpl::join_all`, it will not compile yet.

**Listing 17-23 (src/main.rs):** *Awaiting futures in a collection*
*Note: This example does not compile yet.*
```rust
        let tx_fut = async move {
            // --snip--
        };

        let futures: Vec<Box<dyn Future<Output = ()>>> =
            vec![Box::new(tx1_fut), Box::new(rx_fut), Box::new(tx_fut)];

        trpl::join_all(futures).await;
```

We put each future inside a `Box` to make them *trait objects*. Trait objects let us treat different anonymous futures as the same type because they all implement the `Future` trait.

This might seem surprising since all async blocks return `Future<Output = ()>`. However, `Future` is a trait, and the compiler creates a unique hidden enum type for each async block. Just as you cannot put two different handwritten structs in a `Vec` without trait objects, you cannot mix compiler-generated async enums directly.

When we pass this vector to `trpl::join_all`, Rust gives a compilation error:

```text
error[E0277]: `dyn Future<Output = ()>` cannot be unpinned
  --> src/main.rs:48:33
   |
48 |         trpl::join_all(futures).await;
   |                                 ^^^^^ the trait `Unpin` is not implemented for `dyn Future<Output = ()>`
   |
   = note: consider using the `pin!` macro
           consider using `Box::pin` if you need to access the pinned value outside of the current scope
   = note: required for `Box<dyn Future<Output = ()>>` to implement `Future`
note: required by a bound in `futures_util::future::join_all::JoinAll`
  --> file:///home/.cargo/registry/src/index.crates.io-1949cf8c6b5b557f/futures-util-0.3.30/src/future/join_all.rs:29:8
   |
27 | pub struct JoinAll<F>
   |            ------- required by a bound in this struct
28 | where
29 |     F: Future,
   |        ^^^^^^ required by this bound in `JoinAll`
```

The error message suggests using the `pin!` macro to *pin* the values. Pinning places values inside the `Pin` type, which guarantees they will not move around in memory. The error states that `dyn Future<Output = ()>` needs to implement the `Unpin` trait, but it does not.

Directly awaiting a future with `await` pins it implicitly. That is why we do not need `pin!` everywhere. 

However, when we pass a collection of boxed futures to `join_all`, `join_all` requires that the items implement `Future`. A `Box<T>` implements `Future` only if `T` implements the `Unpin` trait.

To understand why this happens, let's look closer at the `Future` trait definition:

```rust
use std::pin::Pin;
use std::task::{Context, Poll};

pub trait Future {
    type Output;

    // Required method
    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output>;
}
```

Notice the `self` parameter in `poll`: it has the type `Pin<&mut Self>`. This is our first time seeing a type annotation for `self`. 

A `self` type annotation works like a function parameter annotation, with two differences:
- It tells Rust what type `self` must be to call the method.
- It is restricted to the type on which the method is implemented, a reference or smart pointer to it, or a `Pin` wrapping a reference to it.

For now, remember that to poll a future to check if it is `Pending` or `Ready`, we need a `Pin`-wrapped mutable reference to the future.

### Why Do We Need `Pin`?

`Pin` is a wrapper for pointer types like `&`, `&mut`, `Box`, and `Rc`. `Pin` itself is not a pointer and does not manage reference counts like `Rc`. It is a tool for the compiler to enforce constraints on pointer usage.

When you write an async block with multiple `await` points, Rust compiles it into a state machine. The compiler ensures this state machine follows Rust's borrowing and ownership rules. 

Between one `await` point and the next, the state machine stores references to local data needed in that section.

When we move a future—such as placing it into a `Vec` for `join_all`—we are moving this state machine. Unlike most Rust types, futures created from async blocks can contain references to themselves inside their own fields. Figure 17-4 illustrates this.

![A single-column, three-row table representing a future, fut1, which has data values 0 and 1 in the first two rows and an arrow pointing from the third row back to the second row, representing an internal reference within the future.](img/trpl17-04.svg)
*Figure 17-4: A self-referential data type*

By default, objects with internal references are unsafe to move. References store actual memory addresses. 

If you move the data structure, those internal references still point to the old memory location, which is now invalid. The computer might reuse that memory for other data, leading to bugs and reading unrelated memory. Figure 17-5 shows this problem.

![Two tables, depicting two futures, fut1 and fut2, each of which has one column and three rows, representing the result of having moved a future out of fut1 into fut2. The first, fut1, is grayed out, with a question mark in each index, representing unknown memory. The second, fut2, has 0 and 1 in the first and second rows and an arrow pointing from its third row back to the second row of fut1, representing a pointer that is referencing the old location in memory of the future before it was moved.](img/trpl17-05.svg)
*Figure 17-5: The unsafe result of moving a self-referential data type*

To prevent this, we need to ensure the data structure *never moves in memory*. `Pin` provides this guarantee. 

When we pin a value by wrapping its pointer in `Pin`, the underlying value cannot move. If you have `Pin<Box<SomeType>>`, you pin the `SomeType` value, not the `Box` pointer. Figure 17-6 illustrates this.

![Three boxes laid out side by side. The first is labeled “Pin”, the second “b1”, and the third “pinned”. Within “pinned” is a table labeled “fut”, with a single column; it represents a future with cells for each part of the data structure. Its first cell has the value “0”, its second cell has an arrow coming out of it and pointing to the fourth and final cell, which has the value “1” in it, and the third cell has dashed lines and an ellipsis to indicate there may be other parts to the data structure. All together, the “fut” table represents a future which is self-referential. An arrow leaves the box labeled “Pin”, goes through the box labeled “b1” and terminates inside the “pinned” box at the “fut” table.](img/trpl17-06.svg)
*Figure 17-6: Pinning a `Box` that points to a self-referential future type*

The `Box` pointer itself can still move around freely. As long as the data it points to stays in the same place in memory, there is no problem, as shown in Figure 17-7. The self-referential type cannot move because it is pinned.

![Four boxes laid out in three rough columns, identical to the previous diagram with a change to the second column. Now there are two boxes in the second column, labeled “b1” and “b2”, “b1” is grayed out, and the arrow from “Pin” goes through “b2” instead of “b1”, indicating that the pointer has moved from “b1” to “b2”, but the data in “pinned” has not moved.](img/trpl17-07.svg)
*Figure 17-7: Moving a `Box` which points to a self-referential future type*

### The `Unpin` Trait

Most types are safe to move around, even behind a `Pin` pointer. We only need pinning when items have internal references. 

Primitive values like numbers and booleans are safe. Most ordinary Rust types, like a `Vec`, can also be moved freely. 

If every type required pinning APIs, working with a `Pin<Vec<String>>` would be unnecessarily restrictive. We need a way to tell the compiler that certain types are safe to move. That is what the `Unpin` trait does.

`Unpin` is a marker trait, similar to `Send` and `Sync`. It has no methods or functionality of its own. It simply tells the compiler that a type does not need special guarantees against being moved.

The compiler automatically implements `Unpin` for any type where it can prove safety. If a type *does* require pinning guarantees, it implements `!Unpin`.

In short:
- `Unpin` is the normal case for most types.
- `!Unpin` is the special case for types with internal references (like async block futures).
- Whether a type implements `Unpin` or `!Unpin` only matters when you use a pinned pointer like `Pin<&mut SomeType>`.

For example, a `String` implements `Unpin`. We can wrap a `String` in `Pin`, as shown in Figure 17-8.

![A box labeled “Pin” on the left with an arrow going from it to a box labeled “String” on the right. The “String” box contains the data 5usize, representing the length of the string, and the letters “h”, “e”, “l”, “l”, and “o” representing the characters of the string “hello” stored in this String instance. A dotted rectangle surrounds the “String” box and its label, but not the “Pin” box.](img/trpl17-08.svg)
*Figure 17-8: Pinning a `String`; the dotted line indicates that the `String` implements the `Unpin` trait and thus is not pinned*

Because `String` implements `Unpin`, we can replace one string with another at the same memory location, as shown in Figure 17-9. This is safe because `String` has no internal references.

![The same “hello” string data from the previous example, now labeled “s1” and grayed out. The “Pin” box from the previous example now points to a different String instance, one that is labeled “s2”, is valid, has a length of 7usize, and contains the characters of the string “goodbye”. s2 is surrounded by a dotted rectangle because it, too, implements the Unpin trait.](img/trpl17-09.svg)
*Figure 17-9: Replacing the `String` with an entirely different `String` in memory*

### Fixing the Collection of Futures

Now we can understand the compilation error from Listing 17-23. The futures produced by async blocks may have internal references, so they do not implement `Unpin`. 

To put them in a vector, we must pin them using the `pin!` macro. Listing 17-24 shows the corrected code.

**Listing 17-24:** *Pinning the futures to enable moving them into the vector*
```rust
use std::pin::{Pin, pin};

// --snip--

        let tx1_fut = pin!(async move {
            // --snip--
        });

        let rx_fut = pin!(async {
            // --snip--
        });

        let tx_fut = pin!(async move {
            // --snip--
        });

        let futures: Vec<Pin<&mut dyn Future<Output = ()>>> =
            vec![tx1_fut, rx_fut, tx_fut];
```

This code compiles and runs successfully. You can add or remove futures from the vector at runtime.

`Pin` and `Unpin` are mostly important when building low-level libraries or runtimes, rather than everyday application code. When you encounter them in error messages, you now know how to fix your code.

> Note: `Pin` and `Unpin` make it safe to implement self-referential types in Rust. While they appear most often in async Rust, you may occasionally see them in other advanced contexts. You can learn more in the API documentation for `std::pin` and chapters 2 and 4 of [_Asynchronous Programming in Rust_](https://rust-lang.github.io/async-book/).

<a id="stream"></a>

## The `Stream` Trait

Now that you understand `Future`, `Pin`, and `Unpin`, let's examine the `Stream` trait. As you learned earlier, streams are similar to asynchronous iterators. 

Unlike `Iterator` and `Future`, the `Stream` trait is not part of the standard library yet. However, a standard definition exists in the `futures` crate and is used across the ecosystem.

Let's compare `Iterator` and `Future`:
- `Iterator` provides a sequence of items using the `next` method, returning `Option<Self::Item>`.
- `Future` provides a single value over time using the `poll` method, returning `Poll<Self::Output>`.

To represent a sequence of items that become ready over time, the `Stream` trait combines these two ideas:

```rust
use std::pin::Pin;
use std::task::{Context, Poll};

trait Stream {
    type Item;

    fn poll_next(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>
    ) -> Poll<Option<Self::Item>>;
}
```

The `Stream` trait defines an associated type called `Item` for the items produced by the stream. 

It defines a method called `poll_next`. Its return type combines `Poll` and `Option`:
- The outer type is `Poll` because the stream must be checked for readiness.
- The inner type is `Option` because the stream produces a sequence of items that eventually ends.

A similar definition will likely be added to Rust's standard library in the future. In the meantime, it is provided by async runtimes.

Instead of calling `poll_next` manually, we usually use the `StreamExt` trait, which provides the convenient `next` method:

```rust
trait StreamExt: Stream {
    async fn next(&mut self) -> Option<Self::Item>
    where
        Self: Unpin;

    // other methods...
}
```

> Note: The actual definition used in the `trpl` crate supports older Rust versions that did not yet support async functions in traits. It looks like this:
>
> ```rust
> fn next(&mut self) -> Next<'_, Self> where Self: Unpin;
> ```
> The `Next` type is a struct that implements `Future`, allowing `await` to work with the method.

The `StreamExt` trait provides many useful helper methods for working with streams. It is automatically implemented for every type that implements `Stream`. 

When you write a custom stream type, you only need to implement `Stream`. Users of your type get all `StreamExt` methods automatically.

This concludes our look at the lower-level details of async traits. Let's consider how futures, streams, tasks, and threads all fit together!
