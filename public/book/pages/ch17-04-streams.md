<!-- Old headings. Do not remove or links may break. -->

<a id="streams"></a>

# Streams: Futures in Sequence

> **In this page:**
> - Learn what a **stream** is: an asynchronous sequence of items arriving over time.
> - Compare streams with synchronous iterators and async channel receivers.
> - Use the `StreamExt` trait and methods like `next().await` to process streams.

Earlier in this chapter, we used the receiver for our async channel in the [“Message Passing”][17-02-messages]<!-- ignore --> section. The async `recv` method produces a sequence of items over time. This is an instance of a much more general pattern known as a **stream**. 

Many concepts are naturally represented as streams:
- Items becoming available in a queue.
- Chunks of data being pulled incrementally from the filesystem when the full data set is too large for memory.
- Data arriving over the network over time.

Because streams are futures, we can use them with any other kind of future and combine them in interesting ways. For example, we can:
- Batch up events to avoid triggering too many network calls.
- Set timeouts on sequences of long-running operations.
- Throttle user interface events to avoid needless work.

## Streams vs. Iterators

We saw a sequence of items back in Chapter 13, when we looked at the Iterator trait in [“The Iterator Trait and the `next` Method”][iterator-trait]<!-- ignore --> section. 

There are two main differences between iterators and the async channel receiver:
1. **Time:** Iterators are synchronous, while the channel receiver is asynchronous.
2. **The API:** When working directly with an `Iterator`, we call its synchronous `next` method. With the `trpl::Receiver` stream, we call an asynchronous `recv` method instead.

Otherwise, these APIs feel very similar. A stream is like an asynchronous form of iteration. Whereas the `trpl::Receiver` specifically waits to receive messages, the general-purpose stream API is much broader: it provides the next item the way `Iterator` does, but asynchronously.

Because iterators and streams are similar in Rust, we can create a stream from any iterator. Just like an iterator, we can work with a stream by calling its `next` method and then awaiting the output. 

**Listing 17-21 (src/main.rs):** *Creating a stream from an iterator and printing its values*
```rust
        let values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        let iter = values.iter().map(|n| n * 2);
        let mut stream = trpl::stream_from_iter(iter);

        while let Some(value) = stream.next().await {
            println!("The value was: {value}");
        }
```
*Note: This example does not compile yet.*

In this code, we start with an array of numbers. We convert it to an iterator and call `map` to double all the values. Then we convert the iterator into a stream using the `trpl::stream_from_iter` function. Finally, we loop over the items in the stream as they arrive using a `while let` loop.

## Fixing Compiler Errors with `StreamExt`

When we try to run the code above, it does not compile. Instead, it reports that there is no `next` method available:

```text
error[E0599]: no method named `next` found for struct `tokio_stream::iter::Iter` in the current scope
  --> src/main.rs:10:40
   |
10 |         while let Some(value) = stream.next().await {
   |                                        ^^^^
   |
   = help: items from traits can only be used if the trait is in scope
help: the following traits which provide `next` are implemented but not in scope; perhaps you want to import one of them
   |
1  + use crate::trpl::StreamExt;
   |
1  + use futures_util::stream::stream::StreamExt;
   |
1  + use std::iter::Iterator;
   |
1  + use std::str::pattern::Searcher;
   |
help: there is a method `try_next` with a similar name
   |
10 |         while let Some(value) = stream.try_next().await {
   |                                        ~~~~~~~~
```

The compiler error happens because we need the right trait in scope to use the `next` method. You might expect that trait to be `Stream`, but it is actually `StreamExt`. Short for **extension**, `Ext` is a common pattern in the Rust community for extending one trait with another.

- The `Stream` trait defines a low-level interface that combines the `Iterator` and `Future` traits.
- `StreamExt` supplies a higher-level set of APIs on top of `Stream`, including the `next` method and other utility methods similar to those in the `Iterator` trait.

`Stream` and `StreamExt` are not yet part of Rust’s standard library, but most ecosystem crates use similar definitions.

To fix the compiler error, we add a `use` statement for `trpl::StreamExt`, as shown in Listing 17-22.

**Listing 17-22 (src/main.rs):** *Successfully using an iterator as the basis for a stream*
```rust
use trpl::StreamExt;

fn main() {
    trpl::block_on(async {
        let values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
        // --snip--
```

With all those pieces put together, this code works the way we want! What’s more, now that we have `StreamExt` in scope, we can use all of its utility methods, just as we do with regular iterators.

[17-02-messages]: ch17-02-concurrency-with-async.html#message-passing
[iterator-trait]: ch13-02-iterators.html#the-iterator-trait-and-the-next-method
