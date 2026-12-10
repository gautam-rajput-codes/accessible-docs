# Futures and the Async Syntax

> **In this page:**
> - Learn what a **future** is and how Rust uses `async` and `await`.
> - Write your first async Rust program: a concurrent web scraper.
> - Understand how runtimes, `block_on`, and state machines work behind the scenes.

Asynchronous programming in Rust is built on **futures** and the `async` and `await` keywords.

## What is a Future?

A **future** is a value that might not be ready right now, but will become ready later. (Other programming languages sometimes call this a *task* or a *promise*.) 

Rust provides the `Future` trait so different async operations can share a common interface. Each future stores its own progress and knows what "ready" means.

You can add the `async` keyword to blocks and functions to make them pausable and resumable. Inside an async block or function, you use the `await` keyword to wait for a future to finish. 
- Every `await` point is a place where the code can pause and later resume.
- Checking if a future's value is ready yet is called **polling**.

Languages like C# and JavaScript also use `async` and `await`. Rust's approach has some important differences, as we will see!

Most of the time, you will just use the `async` and `await` keywords. Rust compiles them into code that uses the `Future` trait behind the scenes. This is very similar to how `for` loops use the `Iterator` trait. 

You can also implement the `Future` trait for your own types when needed. Many functions in this chapter return types that implement `Future`.

---

## Our First Async Program: A Web Scraper

To make learning async easy, we use a helper crate called `trpl` ("The Rust Programming Language"). It re-exports types and functions from the [`futures`][futures-crate] and [`tokio`][tokio] crates. 
- The `futures` crate is where Rust's `Future` trait was originally designed.
- `tokio` is the most widely used async runtime in Rust for web applications. `trpl` uses `tokio` under the hood.

To get started, create a new binary project named `hello-async` and add the `trpl` dependency:

```console
$ cargo new hello-async
$ cd hello-async
$ cargo add trpl
```

### Defining the page_title Function

Let's write a function that takes a URL, fetches the web page, and returns its `<title>` element text.

**Listing 17-1 (src/main.rs):** *Defining an async function to get the title element from an HTML page*
```rust
use trpl::Html;

async fn page_title(url: &str) -> Option<String> {
    let response = trpl::get(url).await;
    let response_text = response.text().await;
    Html::parse(&response_text)
        .select_first("title")
        .map(|title| title.inner_html())
}
```

Let's break down how this works:
1. We mark the function `async fn page_title`.
2. We call `trpl::get(url).await` to fetch the web page. We must `await` it because we need to wait for the server to send headers and cookies.
3. We call `response.text().await` to get the body text of the response. We must `await` this too, because downloading a large body takes time.

#### Futures Are Lazy

We must explicitly `await` both futures because **futures in Rust are lazy**. They do nothing until you ask them to using `await`. (If you forget to use a future, Rust will give you a compiler warning.)

This is just like iterators in Chapter 13: iterators do nothing until you call `next` (either directly or via a `for` loop or adapter method). Laziness helps Rust avoid running async code until it is truly needed.

> *Note: This is different from `thread::spawn` in Chapter 16, where threads start running immediately. It is also different from how some other languages handle async.*

#### Parsing the HTML and Chaining Await

Once we have `response_text`, we parse it using `Html::parse`. We then use `select_first("title")` to find the first `<title>` element.
- Since a page might not have a title, `select_first` returns an `Option<ElementRef>`.
- We use `.map(...)` to extract the inner HTML if a title exists, resulting in an `Option<String>`.

Because Rust's `await` keyword is placed **after** the expression (a postfix keyword), we can chain method calls cleanly. For example, we can combine `get` and `text` like this:

**Listing 17-2 (src/main.rs):** *Chaining with the `await` keyword*
```rust
    let response_text = trpl::get(url).await.text().await;
```

#### How the Compiler Translates Async Functions

When you write an `async fn`, Rust compiles it into a regular function that returns an anonymous type implementing the `Future` trait. 

For example, our `page_title` function is roughly equivalent to:

```rust
# extern crate trpl; // required for mdbook test
use std::future::Future;
use trpl::Html;

fn page_title(url: &str) -> impl Future<Output = Option<String>> {
    async move {
        let text = trpl::get(url).await.text().await;
        Html::parse(&text)
            .select_first("title")
            .map(|title| title.inner_html())
    }
}
```

- It returns `impl Future<Output = Option<String>>`.
- The body is wrapped in an `async move` block.

---

## Executing an Async Function with a Runtime

Now let's try calling `page_title` inside `main`. 

**Listing 17-3 (src/main.rs):** *Calling the `page_title` function from `main` with a user-supplied argument*
```rust,ignore
async fn main() {
    let args: Vec<String> = std::env::args().collect();
    let url = &args[1];
    match page_title(url).await {
        Some(title) => println!("The title for {url} was {title}"),
        None => println!("{url} had no title"),
    }
}
```

*Note: This example does not compile yet.* If you try to run it, Rust gives an error:

```text
error[E0752]: `main` function is not allowed to be `async`
 --> src/main.rs:6:1
  |
6 | async fn main() {
  | ^^^^^^^^^^^^^^^ `main` function is not allowed to be `async`
```

### Why Can't `main` Be Async?

Async code needs a **runtime**: a crate that manages executing asynchronous code. The `main` function can *initialize* a runtime, but `main` itself is not a runtime.

Unlike many other languages, Rust does not bundle a default runtime. Different apps have different needs (e.g., a massive web server versus a tiny microcontroller). 

To run our future, we use the `block_on` function from the `trpl` crate. It takes a future and blocks the current thread until the future finishes. Behind the scenes, `block_on` sets up a Tokio runtime.

Let's update `main` to use `trpl::block_on` and wrap our code in an async block:

**Listing 17-4 (src/main.rs):** *Awaiting an async block with `trpl::block_on`*
```rust,should_panic
fn main() {
    let args: Vec<String> = std::env::args().collect();

    trpl::block_on(async {
        let url = &args[1];
        match page_title(url).await {
            Some(title) => println!("The title for {url} was {title}"),
            None => println!("{url} had no title"),
        }
    })
}
```

*Note: This example does not compile/run out of the box without arguments (should_panic/noplayground).*

When we run it correctly with a URL:

```console
$ cargo run -- "https://www.rust-lang.org"
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.05s
     Running `target/debug/async_await 'https://www.rust-lang.org'`
The title for https://www.rust-lang.org was
            Rust Programming Language
```

### State Machines Behind the Scenes

Every `await` point is a place where control returns to the runtime so it can do other work. To make this possible, the Rust compiler automatically builds an invisible **state machine** for your async block or function. 

It keeps track of variables and progress at each `await` point, similar to an enum like this:

```rust
enum PageTitleFuture<'a> {
    Initial { url: &'a str },
    GetAwaitPoint { url: &'a str },
    TextAwaitPoint { response: trpl::Response },
}
```

Writing and managing this state machine by hand would be very difficult. Fortunately, Rust does it for you automatically while enforcing all normal borrowing and ownership rules!

---

## Racing Two URLs Against Each Other Concurrently

Now let's do something exciting: fetch two URLs at the same time and return the title of whichever page finishes first.

**Listing 17-5 (src/main.rs):** *Calling `page_title` for two URLs to see which returns first*
```rust,should_panic
use trpl::{Either, Html};

fn main() {
    let args: Vec<String> = std::env::args().collect();

    trpl::block_on(async {
        let title_fut_1 = page_title(&args[1]);
        let title_fut_2 = page_title(&args[2]);

        let (url, maybe_title) =
            match trpl::select(title_fut_1, title_fut_2).await {
                Either::Left(left) => left,
                Either::Right(right) => right,
            };

        println!("{url} returned first");
        match maybe_title {
            Some(title) => println!("Its page title was: '{title}'"),
            None => println!("It had no title."),
        }
    })
}

async fn page_title(url: &str) -> (&str, Option<String>) {
    let response_text = trpl::get(url).await.text().await;
    let title = Html::parse(&response_text)
        .select_first("title")
        .map(|title| title.inner_html());
    (url, title)
}
```

*Note: This example does not compile/run out of the box without command-line arguments.*

### How `trpl::select` and `Either` Work

1. We create two futures (`title_fut_1` and `title_fut_2`) by calling `page_title` with two different URLs. Remember, they do not run yet because futures are lazy.
2. We pass both futures to `trpl::select`.
3. `trpl::select` awaits both futures concurrently and returns `trpl::Either` representing whichever future finished first:
   - `Either::Left` if the first argument finished first.
   - `Either::Right` if the second argument finished first.

The `Either` enum looks like this:

```rust
enum Either<A, B> {
    Left(A),
    Right(B),
}
```

By updating `page_title` to return the URL along with the option title, we can easily print a clear message showing which website responded first.

You have now built a working concurrent web scraper and learned the foundational concepts of async Rust, futures, runtimes, and concurrency!

[impl-trait]: ch10-02-traits.html#traits-as-parameters
[iterators-lazy]: ch13-02-iterators.html
[thread-spawn]: ch16-01-threads.html#creating-a-new-thread-with-spawn
[cli-args]: ch12-01-accepting-command-line-arguments.html
[crate-source]: https://github.com/rust-lang/book/tree/main/packages/trpl
[futures-crate]: https://crates.io/crates/futures
[tokio]: https://tokio.rs
