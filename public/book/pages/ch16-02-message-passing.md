<!-- Old headings. Do not remove or links may break. -->

<a id="using-message-passing-to-transfer-data-between-threads"></a>

# Transfer Data Between Threads with Message Passing

> **In this page:**
> - How to send data safely between threads using channels (`mpsc`).
> - How Rust's ownership system prevents data bugs across threads.
> - How to send multiple messages and use multiple producers.

One popular approach to ensuring safe concurrency is message passing. In message passing, threads communicate by sending each other messages containing data.

Here is the idea in a slogan from [the Go language documentation](https://golang.org/doc/effective_go.html#concurrency):
> “Do not communicate by sharing memory; instead, share memory by communicating.”

To accomplish message-sending concurrency, Rust’s standard library provides channels. A *channel* is a programming concept where data is sent from one thread to another.

You can imagine a channel as a river or stream. If you put a rubber duck into a river, it travels downstream to the end of the waterway.

A channel has two halves:
1. **A transmitter:** The upstream location where you put data into the channel.
2. **A receiver:** The downstream location where the data arrives.

One part of your code calls methods on the transmitter with the data you want to send. Another part checks the receiving end for arriving messages. A channel is *closed* if either the transmitter or receiver half is dropped.

In this section, we will build a program with one thread that generates and sends values down a channel, and another thread that receives and prints them.

## Creating a Channel

First, let's create a channel without doing anything with it yet.

*Note: This example does not compile yet because Rust cannot tell what type of values we want to send over the channel.*

**Listing 16-6 (src/main.rs):** *Creating a channel and assigning the two halves to `tx` and `rx`*

```rust
use std::sync::mpsc;

fn main() {
    let (tx, rx) = mpsc::channel();
}
```

We create a new channel using the `mpsc::channel` function. `mpsc` stands for *multiple producer, single consumer*. 

This means a channel can have multiple *sending* ends (`tx`) that produce values, but only one *receiving* end (`rx`) that consumes those values. Imagine multiple streams flowing into one big river.

The `mpsc::channel` function returns a tuple. The first element is the transmitter, and the second element is the receiver. 

The abbreviations `tx` and `rx` are traditionally used for *transmitter* and *receiver*. We use a `let` statement with pattern matching to destructure the tuple into these variables.

## Sending a Message from a Thread

Let's move the transmitting end into a spawned thread and have it send a string to the main thread.

**Listing 16-7 (src/main.rs):** *Moving `tx` to a spawned thread and sending `"hi"`*

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let val = String::from("hi");
        tx.send(val).unwrap();
    });
}
```

We use `thread::spawn` to create a new thread. We use `move` to move `tx` into the closure so the spawned thread owns the transmitter.

The transmitter has a `send` method that takes the value we want to send. The `send` method returns a `Result<T, E>`. If the receiver has been dropped, `send` returns an error. We call `unwrap` to panic if an error occurs. In real applications, you would handle this error properly.

## Receiving the Message in the Main Thread

Now let's get the value from the receiver in the main thread.

**Listing 16-8 (src/main.rs):** *Receiving the value `"hi"` in the main thread and printing it*

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let val = String::from("hi");
        tx.send(val).unwrap();
    });

    let received = rx.recv().unwrap();
    println!("Got: {received}");
}
```

The receiver has two useful methods: `recv` and `try_recv`.

- **`recv`** (short for *receive*) blocks the main thread's execution and waits until a value is sent down the channel. Once a value is sent, `recv` returns it. If the transmitter closes, `recv` returns an error.
- **`try_recv`** does not block. It immediately returns a `Result`: an `Ok` value with the message if available, or an `Err` value if no message is ready right now.

We use `recv` in this example because the main thread has no other work to do while waiting.

When we run the code in Listing 16-8, we see this output:

```text
Got: hi
```

---

<!-- Old headings. Do not remove or links may break. -->

<a id="channels-and-ownership-transference"></a>

### Transferring Ownership Through Channels

Ownership rules play a vital role in message sending because they help you write safe, concurrent code. 

Let's see what happens if we try to use a value *after* we have sent it down the channel.

*Note: This example does not compile.*

**Listing 16-9 (src/main.rs):** *Attempting to use `val` after we’ve sent it down the channel*

```rust
use std::sync::mpsc;
use std::thread;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let val = String::from("hi");
        tx.send(val).unwrap();
        println!("val is {val}");
    });

    let received = rx.recv().unwrap();
    println!("Got: {received}");
}
```

Here, we try to print `val` after calling `tx.send(val)`. Allowing this would be dangerous because the other thread could modify or drop the value while we try to use it.

Rust gives us a compile error if we try this:

```console
$ cargo run
   Compiling message-passing v0.1.0 (file:///projects/message-passing)
error[E0382]: borrow of moved value: `val`
  --> src/main.rs:10:27
   |
 8 |         let val = String::from("hi");
   |             --- move occurs because `val` has type `String`, which does not implement the `Copy` trait
 9 |         tx.send(val).unwrap();
   |                 --- value moved here
10 |         println!("val is {val}");
   |                           ^^^ value borrowed here after move

For more information about this error, try `rustc --explain E0382`.
error: could not compile `message-passing` (bin "message-passing") due to 1 previous error
```

The `send` function takes ownership of its parameter. When the value is moved, the receiver takes ownership of it. This prevents you from accidentally using the value again after sending it.

---

<!-- Old headings. Do not remove or links may break. -->

<a id="sending-multiple-values-and-seeing-the-receiver-waiting"></a>

### Sending Multiple Values

Let's modify our code so the spawned thread sends multiple messages and pauses for a second between each message.

**Listing 16-10 (src/main.rs):** *Sending multiple messages and pausing between each one*

```rust
use std::sync::mpsc;
use std::thread;
use std::time::Duration;

fn main() {
    let (tx, rx) = mpsc::channel();

    thread::spawn(move || {
        let vals = vec![
            String::from("hi"),
            String::from("from"),
            String::from("the"),
            String::from("thread"),
        ];

        for val in vals {
            tx.send(val).unwrap();
            thread::sleep(Duration::from_secs(1));
        }
    });

    for received in rx {
        println!("Got: {received}");
    }
}
```

In this example, the spawned thread loops through a vector of strings, sends each string, and pauses for one second using `thread::sleep`.

In the main thread, we treat `rx` as an iterator. For each received value, we print it. The loop ends when the channel closes.

When running this code, you see each line appear with a one-second pause:

```text
Got: hi
Got: from
Got: the
Got: thread
```

Because the main thread has no delays in its `for` loop, we can see that the main thread waits patiently to receive values from the spawned thread.

---

<!-- Old headings. Do not remove or links may break. -->

<a id="creating-multiple-producers-by-cloning-the-transmitter"></a>

### Creating Multiple Producers

Remember that `mpsc` stands for *multiple producer, single consumer*. 

We can create multiple threads that all send values to the same receiver by cloning the transmitter.

**Listing 16-11 (src/main.rs):** *Sending multiple messages from multiple producers*

```rust
    // --snip--

    let (tx, rx) = mpsc::channel();

    let tx1 = tx.clone();
    thread::spawn(move || {
        let vals = vec![
            String::from("hi"),
            String::from("from"),
            String::from("the"),
            String::from("thread"),
        ];

        for val in vals {
            tx1.send(val).unwrap();
            thread::sleep(Duration::from_secs(1));
        }
    });

    thread::spawn(move || {
        let vals = vec![
            String::from("more"),
            String::from("messages"),
            String::from("for"),
            String::from("you"),
        ];

        for val in vals {
            tx.send(val).unwrap();
            thread::sleep(Duration::from_secs(1));
        }
    });

    for received in rx {
        println!("Got: {received}");
    }

    // --snip--
```

Before creating the first thread, we call `clone` on the transmitter. This gives us a new transmitter (`tx1`) to pass to the first thread, while we pass the original `tx` to the second thread.

When you run the code, your output looks something like this:

```text
Got: hi
Got: more
Got: from
Got: messages
Got: for
Got: the
Got: thread
Got: you
```

You might see the values in another order depending on your system scheduler. This is what makes concurrency both powerful and tricky.
