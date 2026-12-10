# Working With Any Number of Futures

> **In this page:**
> - Learn how futures yield control back to the runtime and how to avoid starving other tasks.
> - See how to use cooperative multitasking and `trpl::yield_now`.
> - Build custom async abstractions like a `timeout` helper function using `trpl::select`.

<a id="yielding"></a>

## Yielding Control to the Runtime

In the [“Our First Async Program”][async-program] section, you learned about await points. At each await point, Rust gives the runtime a chance to pause the current task. The runtime can then switch to another task if the future you are awaiting is not ready yet. 

The reverse is also true. Rust *only* pauses async blocks and hands control back to the runtime at an await point. Everything between await points runs synchronously.

If you do a lot of work inside an async block without an await point, that future blocks other futures from making progress. People call this future *starving* other futures. 

Sometimes this is not a problem. But if you have an expensive setup, a long task, or a loop that runs forever, you must think about when and where you hand control back to the runtime.

Let’s simulate a long-running operation to show this starvation problem. Then we will learn how to fix it.

**Listing 17-14 (src/main.rs):** *Using `thread::sleep` to simulate slow operations*

```rust
fn slow(name: &str, ms: u64) {
    thread::sleep(Duration::from_millis(ms));
    println!("'{name}' ran for {ms}ms");
}
```

This code uses `std::thread::sleep` instead of `trpl::sleep`. Calling `slow` blocks the current thread for a given number of milliseconds. We use `slow` to represent real-world tasks that take a long time and block the thread.

Next, in Listing 17-15, we use `slow` to run CPU-bound work inside a pair of futures.

**Listing 17-15 (src/main.rs):** *Calling the `slow` function to simulate slow operations*

```rust
        let a = async {
            println!("'a' started.");
            slow("a", 30);
            slow("a", 10);
            slow("a", 20);
            trpl::sleep(Duration::from_millis(50)).await;
            println!("'a' finished.");
        };

        let b = async {
            println!("'b' started.");
            slow("b", 75);
            slow("b", 10);
            slow("b", 15);
            slow("b", 350);
            trpl::sleep(Duration::from_millis(50)).await;
            println!("'b' finished.");
        };

        trpl::select(a, b).await;
```

Each future hands control back to the runtime only *after* it finishes several slow operations. When you run this code, you see this output:

```text
'a' started.
'a' ran for 30ms
'a' ran for 10ms
'a' ran for 20ms
'b' started.
'b' ran for 75ms
'b' ran for 10ms
'b' ran for 15ms
'b' ran for 350ms
'a' finished.
```

In Listing 17-5, we used `trpl::select` to race two URL-fetching futures. Here, `select` still finishes as soon as `a` finishes. 

However, there is no interleaving between the `slow` calls in the two futures. Future `a` does all its work until it hits an await point (`trpl::sleep`). Then future `b` does all its work until its await point. Finally, future `a` completes. 

To let both futures make progress between their slow tasks, we need await points. We need something we can await to hand control back to the runtime.

We can see this handoff in Listing 17-15. If we remove the `trpl::sleep` at the end of future `a`, future `a` completes without running future `b` at all. 

Let's use `trpl::sleep` to help the operations share progress, as shown in Listing 17-16.

**Listing 17-16 (src/main.rs):** *Using `trpl::sleep` to let operations switch off making progress*

```rust
        let one_ms = Duration::from_millis(1);

        let a = async {
            println!("'a' started.");
            slow("a", 30);
            trpl::sleep(one_ms).await;
            slow("a", 10);
            trpl::sleep(one_ms).await;
            slow("a", 20);
            trpl::sleep(one_ms).await;
            println!("'a' finished.");
        };

        let b = async {
            println!("'b' started.");
            slow("b", 75);
            trpl::sleep(one_ms).await;
            slow("b", 10);
            trpl::sleep(one_ms).await;
            slow("b", 15);
            trpl::sleep(one_ms).await;
            slow("b", 350);
            trpl::sleep(one_ms).await;
            println!("'b' finished.");
        };
```

We added `trpl::sleep` calls with await points between each call to `slow`. Now the work of the two futures is interleaved:

```text
'a' started.
'a' ran for 30ms
'b' started.
'b' ran for 75ms
'a' ran for 10ms
'b' ran for 10ms
'a' ran for 20ms
'b' ran for 15ms
'a' finished.
```

Future `a` still runs for a moment before handing off to `b` because it calls `slow` before any `trpl::sleep`. After that, the futures swap back and forth every time one hits an await point. Here, we put an await point after every call to `slow`, but you can break up work however you want.

We do not actually want to *sleep* here. We want to make progress as fast as possible. We just need to hand control back to the runtime. 

We can do this directly using the `trpl::yield_now` function. In Listing 17-17, we replace the `trpl::sleep` calls with `trpl::yield_now`.

**Listing 17-17 (src/main.rs):** *Using `yield_now` to let operations switch off making progress*

```rust
        let a = async {
            println!("'a' started.");
            slow("a", 30);
            trpl::yield_now().await;
            slow("a", 10);
            trpl::yield_now().await;
            slow("a", 20);
            trpl::yield_now().await;
            println!("'a' finished.");
        };

        let b = async {
            println!("'b' started.");
            slow("b", 75);
            trpl::yield_now().await;
            slow("b", 10);
            trpl::yield_now().await;
            slow("b", 15);
            trpl::yield_now().await;
            slow("b", 350);
            trpl::yield_now().await;
            println!("'b' finished.");
        };
```

This code clearly shows our intent. It can also run much faster than using `sleep`. Timers often have limits on how short they can be. For example, our version of `sleep` always sleeps for at least one millisecond, even if we pass a duration of one nanosecond. 

Modern computers are very fast. They can do a lot of work in one millisecond!

This means async is useful even for CPU-bound tasks. It helps you structure relationships between different parts of your program (though it adds a small cost for the async state machine). 

This design is a form of *cooperative multitasking*. Each future decides when to hand over control at await points. Each future also has the responsibility not to block for too long. In some embedded Rust operating systems, this is the only type of multitasking!

In real code, you usually do not alternate function calls with await points on every single line. Yielding control is relatively cheap, but it is not free. Breaking up a CPU-bound task too much can make it slower. 

Sometimes letting an operation block briefly is better for overall performance. Always measure your code to find real performance bottlenecks. However, keep this underlying idea in mind if you see serial work when you expected concurrency!

## Building Our Own Async Abstractions

We can also combine futures together to create new patterns. For example, we can build a `timeout` function using the async building blocks we already have. This gives us a new building block for even more async abstractions.

Listing 17-18 shows how we expect `timeout` to work with a slow future.

*Note: This example does not compile yet.*

**Listing 17-18 (src/main.rs):** *Using our imagined `timeout` to run a slow operation with a time limit*

```rust
        let slow = async {
            trpl::sleep(Duration::from_secs(5)).await;
            "Finally finished"
        };

        match timeout(slow, Duration::from_secs(2)).await {
            Ok(message) => println!("Succeeded with '{message}'"),
            Err(duration) => {
                println!("Failed after {} seconds", duration.as_secs())
            }
        }
```

Let's implement this! First, let's design the API for `timeout`:

- It must be an async function so we can await it.
- Its first parameter is the future to run. We make it generic so it works with any future.
- Its second parameter is the maximum time to wait, as a `Duration` that we can pass to `trpl::sleep`.
- It returns a `Result`. If the future finishes successfully, the result is `Ok` with the value from the future. If the timeout expires first, the result is `Err` with the duration we waited.

Listing 17-19 shows this function signature.

*Note: This example does not compile yet.*

**Listing 17-19 (src/main.rs):** *Defining the signature of `timeout`*

```rust
async fn timeout<F: Future>(
    future_to_try: F,
    max_time: Duration,
) -> Result<F::Output, Duration> {
    // Here is where our implementation will go!
}
```

That satisfies our type goals. Now let's think about the behavior we need. 

We want to race the input future against the duration timer. We can use `trpl::sleep` to create a timer future from the duration. Then we use `trpl::select` to run the timer alongside the input future.

In Listing 17-20, we implement `timeout` by matching on the result of `trpl::select`.

**Listing 17-20 (src/main.rs):** *Defining `timeout` with `select` and `sleep`*

```rust
use trpl::Either;

// --snip--

async fn timeout<F: Future>(
    future_to_try: F,
    max_time: Duration,
) -> Result<F::Output, Duration> {
    match trpl::select(future_to_try, trpl::sleep(max_time)).await {
        Either::Left(output) => Ok(output),
        Either::Right(_) => Err(max_time),
    }
}
```

The implementation of `trpl::select` is not fair. It always polls arguments in the order you pass them. (Some other `select` implementations choose randomly.) 

Therefore, we pass `future_to_try` to `select` first. This gives it a chance to complete even if `max_time` is very short. 

If `future_to_try` finishes first, `select` returns `Left` with the output. If the timer finishes first, `select` returns `Right` with `()`.

If `future_to_try` succeeds, we get `Left(output)`, and we return `Ok(output)`. If the timer expires, we get `Right(())`, we ignore the `()` with `_`, and we return `Err(max_time)`.

Now we have a working `timeout` built from other async helpers. If we run our code, it prints the failure message after the timeout:

```text
Failed after 2 seconds
```

Because futures compose with other futures, you can build powerful tools from smaller async blocks. For example, you can combine timeouts with retries, and use those with network calls like the ones in Listing 17-5.

In practice, you will usually work directly with `async` and `await`. You will also use functions like `select` and macros like `join!` to control how outer futures execute.

We have seen several ways to work with multiple futures at the same time. Next, we will look at how to work with multiple futures in a sequence over time using *streams*.

[async-program]: ch17-01-futures-and-syntax.html#our-first-async-program
