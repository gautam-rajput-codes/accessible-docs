# From Single-Threaded to Multithreaded Server

> **In this page:**
> - Learn why single-threaded servers stall on slow requests and how a thread pool solves this.
> - Build a custom `ThreadPool` struct step by step using compiler-driven development.
> - Use channels, `Arc`, and `Mutex` to send tasks safely to worker threads.

## From a Single-Threaded to a Multithreaded Server

Right now, our web server processes each incoming request one at a time. It will not process a second connection until the first connection finishes. 

If the server receives many requests, this serial execution becomes very slow. If one request takes a long time to process, all later requests must wait, even if they are fast. We need to fix this problem. First, let us look at the problem in action.

### Simulating a Slow Request

Let us see how a slow request affects other requests on our current server. **Listing 21-10** adds a special route, _/sleep_, that makes the server sleep for five seconds before responding.

**Listing 21-10 (src/main.rs):** *Simulating a slow request by sleeping for five seconds*
```rust
use std::{
    fs,
    io::{BufReader, prelude::*},
    net::{TcpListener, TcpStream},
    thread,
    time::Duration,
};
// --snip--

fn handle_connection(mut stream: TcpStream) {
    // --snip--

    let (status_line, filename) = match &request_line[..] {
        "GET / HTTP/1.1" => ("HTTP/1.1 200 OK", "hello.html"),
        "GET /sleep HTTP/1.1" => {
            thread::sleep(Duration::from_secs(5));
            ("HTTP/1.1 200 OK", "hello.html")
        }
        _ => ("HTTP/1.1 404 NOT FOUND", "404.html"),
    };

    // --snip--
}
```

We switched from an `if` statement to a `match` expression because we now have three cases. We match on a slice of `request_line` to compare string literals. Unlike equality methods, `match` does not do automatic referencing and dereferencing.

- The first arm handles regular root requests (`/`).
- The second arm matches _/sleep_, making the server sleep for five seconds.
- The third arm handles unknown routes as 404 errors.

Start the server using `cargo run`. Open two browser windows: one for `http://127.0.0.1:7878` and another for `http://127.0.0.1:7878/sleep`. If you load the root URL (`/`) normally, it responds fast. But if you load `/sleep` and then immediately load `/`, you will see that `/` waits for the full five seconds until `sleep` finishes.

There are several ways to fix this. One way is using `async`, like we did in Chapter 17. The technique we will build here is a **thread pool**.

### Improving Throughput with a Thread Pool

A **thread pool** is a group of spawned threads that wait and listen for tasks. When the program gets a new task, it assigns one thread from the pool to handle it. The other threads remain available for new tasks. When a thread finishes its task, it returns to the pool to wait for the next one. This lets our server process multiple connections concurrently, increasing its throughput.

We limit the number of threads in the pool to protect against Denial of Service (DoS) attacks. If we created a new thread for every incoming request, someone could send 10 million requests, exhaust all server resources, and crash the server.

Instead of unlimited threads, we maintain a fixed queue of incoming requests. Each thread in the pool pulls a request from the queue, handles it, and grabs the next one. This lets us handle up to `N` requests at the same time (where `N` is the number of threads).

This technique is one of many ways to improve web server throughput. Other options include the fork/join model, single-threaded async I/O, and multithreaded async I/O. In Rust, all of these options are possible.

Before building our thread pool, let us design its client interface first. Writing the API usage first helps guide our design. We will use **compiler-driven development**, similar to test-driven development in Chapter 12: we write the code we want to use, and then use compiler errors to guide what we write next.

#### Spawning a Thread for Each Request

First, let us see what our code would look like if we created a new thread for every connection. As mentioned, this is not our final solution because of the risk of unlimited threads, but it is a quick way to see a multithreaded server in action.

**Listing 21-11 (src/main.rs):** *Spawning a new thread for each stream*
```rust
fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();

    for stream in listener.incoming() {
        let stream = stream.unwrap();

        thread::spawn(|| {
            handle_connection(stream);
        });
    }
}
```

As you learned in Chapter 16, `thread::spawn` creates a new thread and runs the closure inside it. If you run this code, requests to `/` no longer wait for `/sleep`. However, it can still overwhelm the system if too many requests arrive at once.

#### Creating a Finite Number of Threads

We want our thread pool API to feel familiar and easy to use. **Listing 21-12** shows our ideal `ThreadPool` interface.

*Note: This example does not compile yet.*

**Listing 21-12 (src/main.rs):** *Our ideal `ThreadPool` interface*
```rust
fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();
    let pool = ThreadPool::new(4);

    for stream in listener.incoming() {
        let stream = stream.unwrap();

        pool.execute(|| {
            handle_connection(stream);
        });
    }
}
```

We use `ThreadPool::new(4)` to create a pool with four threads. Then `pool.execute` takes a closure for each stream, just like `thread::spawn`. Let us build this struct using compiler errors to guide us.

#### Building `ThreadPool` Using Compiler-Driven Development

Add the code from Listing 21-12 to _src/main.rs_ and run `cargo check`. The first error is:

```console
$ cargo check
    Checking hello v0.1.0 (file:///projects/hello)
error[E0433]: cannot find type `ThreadPool` in this scope
  --> src/main.rs:11:16
   |
11 |     let pool = ThreadPool::new(4);
   |                ^^^^^^^^^^ use of undeclared type `ThreadPool`
```

This tells us we need a `ThreadPool` type. Let us turn our binary crate into a library crate so we can reuse our `ThreadPool` anywhere. Create a _src/lib.rs_ file with the simplest definition:

**Listing 21-13 (src/lib.rs):** *Defining the basic `ThreadPool` struct*
*(Note: This example does not compile yet.)*
```rust
pub struct ThreadPool;
```

Next, import `ThreadPool` at the top of _src/main.rs_:

**Listing 21-14 (src/main.rs):** *Importing `ThreadPool` from our library*
*(Note: This example does not compile yet.)*
```rust
use hello::ThreadPool;
```

Run `cargo check` again. The next error is:

```console
$ cargo check
    Checking hello v0.1.0 (file:///projects/hello)
error[E0599]: no associated function or constant named `new` found for struct `ThreadPool` in the current scope
  --> src/main.rs:12:28
   |
12 |     let pool = ThreadPool::new(4);
   |                            ^^^ associated function or constant not found in `ThreadPool`
```

This means we need an associated function named `new` that takes `4` as an argument and returns a `ThreadPool`. Let us add it to _src/lib.rs_:

**Listing 21-15 (src/lib.rs):** *Adding the `new` associated function*
*(Note: This example does not compile yet.)*
```rust
pub struct ThreadPool;

impl ThreadPool {
    pub fn new(size: usize) -> ThreadPool {
        ThreadPool
    }
}
```

We use `usize` for `size` because a negative number of threads is impossible, and we use the number for collection sizing. Check the code again:

```console
$ cargo check
    Checking hello v0.1.0 (file:///projects/hello)
error[E0599]: no method named `execute` found for struct `ThreadPool` in the current scope
  --> src/main.rs:17:14
   |
17 |         pool.execute(|| {
   |         -----^^^^^^^ method not found in `ThreadPool`
```

Now we need an `execute` method on `ThreadPool`. What trait bounds should our closure have? Let us check the standard library `thread::spawn` signature:

```rust
pub fn spawn<F, T>(f: F) -> JoinHandle<T>
    where
        F: FnOnce() -> T,
        F: Send + 'static,
        T: Send + 'static,
```

`spawn` uses `FnOnce` as the trait bound on `F`. This matches our needs because each request's closure runs only once. We also need `Send` (to transfer the closure between threads) and `'static` (because we do not know how long the thread will run).

Let us add the `execute` method to _src/lib.rs_:

**Listing 21-16 (src/lib.rs):** *Adding the `execute` method signature*
*(Note: This example does not compile yet.)*
```rust
impl ThreadPool {
    // --snip--
    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
    }
}
```

Let us check the code with `cargo check`:

```console
$ cargo check
    Checking hello v0.1.0 (file:///projects/hello)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.24s
```

It compiles! But it does nothing yet. If you run the server, it still cannot process requests because our library is not running the closure.

> **Note:** A famous saying in strict languages like Rust is "If the code compiles, it works." But that is not always true here—our code compiles, but it is completely empty!

#### Validating the Number of Threads in `new`

Let us implement real behavior inside `new` and `execute`. First, a thread pool with zero threads makes no sense. We will use the `assert!` macro to panic if `size` is zero.

**Listing 21-17 (src/lib.rs):** *Implementing `ThreadPool::new` to panic if `size` is zero*
```rust
impl ThreadPool {
    /// Create a new ThreadPool.
    ///
    /// The size is the number of threads in the pool.
    ///
    /// # Panics
    ///
    /// The `new` function will panic if the size is zero.
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        ThreadPool
    }

    // --snip--
}
```

We added doc comments. Try running `cargo doc --open` to see how nicely documentation renders!

#### Creating Space to Store the Threads

Next, we need to create threads and store them in the `ThreadPool` struct. `thread::spawn` returns a `JoinHandle<T>`, where `T` is the closure's return type. Since our closures handle connections and return nothing, `T` is the unit type `()`.

**Listing 21-18 (src/lib.rs):** *Creating a vector for `ThreadPool` to hold thread handles*
*(Note: This example is incomplete/not desired behavior yet.)*
```rust
use std::thread;

pub struct ThreadPool {
    threads: Vec<thread::JoinHandle<()>>,
}

impl ThreadPool {
    // --snip--
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let mut threads = Vec::with_capacity(size);

        for _ in 0..size {
            // create some threads and store them in the vector
        }

        ThreadPool { threads }
    }
    // --snip--
}
```

We use `Vec::with_capacity(size)` instead of `Vec::new()` because it pre-allocates memory, which is more efficient when we know the exact number of items.

#### Sending Code from the `ThreadPool` to a Thread

Standard library threads start running code immediately when spawned. However, our thread pool wants to create threads and have them _wait_ for tasks sent later. Standard threads do not have this feature built in, so we must build it.

We will introduce a data structure called a **Worker**. Workers wait for incoming tasks and run them on their thread. Think of kitchen workers waiting for customer orders.

Instead of storing `JoinHandle<()>` directly in the thread pool, we will store `Worker` instances. Each `Worker` will hold a `JoinHandle<()>` and an `id`.

Here is our plan:
1. Define a `Worker` struct holding an `id` and a `JoinHandle<()>`.
2. Change `ThreadPool` to hold a vector of `Worker` instances.
3. Define `Worker::new` to spawn a thread.
4. In `ThreadPool::new`, populate the vector with workers.

**Listing 21-19 (src/lib.rs):** *Modifying `ThreadPool` to hold `Worker` instances*
```rust
use std::thread;

pub struct ThreadPool {
    workers: Vec<Worker>,
}

impl ThreadPool {
    // --snip--
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let mut workers = Vec::with_capacity(size);

        for id in 0..size {
            workers.push(Worker::new(id));
        }

        ThreadPool { workers }
    }
    // --snip--
}

struct Worker {
    id: usize,
    thread: thread::JoinHandle<()>,
}

impl Worker {
    fn new(id: usize) -> Worker {
        let thread = thread::spawn(|| {});

        Worker { id, thread }
    }
}
```

`Worker` and its fields are private because external code does not need to know about them.

#### Sending Requests to Threads via Channels

Now we need to send tasks from `ThreadPool::execute` to our worker threads. Rust's **channels** (from `std::sync::mpsc`) are perfect for this.

Our plan:
1. `ThreadPool` creates a channel and keeps the sender (`mpsc::Sender<Job>`).
2. Each `Worker` holds the receiver end.
3. We define a `Job` type alias for the closures we send.
4. `ThreadPool::execute` sends a job through the sender.
5. Each `Worker` loops over its receiver and executes incoming jobs.

**Listing 21-20 (src/lib.rs):** *Modifying `ThreadPool` to store a channel sender*
*(Note: This example does not compile yet.)*
```rust
use std::{sync::mpsc, thread};

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: mpsc::Sender<Job>,
}

struct Job;

impl ThreadPool {
    // --snip--
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let (sender, receiver) = mpsc::channel();

        let mut workers = Vec::with_capacity(size);

        for id in 0..size {
            workers.push(Worker::new(id));
        }

        ThreadPool { workers, sender }
    }
    // --snip--
}
```

If we try passing `receiver` to each worker, Rust complains because `receiver` is moved on the first iteration and does not implement `Copy`. Furthermore, Rust channels are multi-producer, single-consumer. We cannot simply clone the receiver.

To let multiple workers share the receiver safely and mutate it, we need `Arc` (Reference Counted smart pointer) and `Mutex` (Mutual Exclusion lock). `Arc` lets multiple workers own the receiver, and `Mutex` ensures only one worker takes a job at a time.

**Listing 21-21 (src/lib.rs):** *Sharing the receiver among workers using `Arc` and `Mutex`*
```rust
use std::{
    sync::{Arc, Mutex, mpsc},
    thread,
};
// --snip--

impl ThreadPool {
    // --snip--
    pub fn new(size: usize) -> ThreadPool {
        assert!(size > 0);

        let (sender, receiver) = mpsc::channel();

        let receiver = Arc::new(Mutex::new(receiver));

        let mut workers = Vec::with_capacity(size);

        for id in 0..size {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }

        ThreadPool { workers, sender }
    }

    // --snip--
}

// --snip--

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        // --snip--
        let thread = thread::spawn(move || {
            receiver;
        });

        Worker { id, thread }
    }
}
```

#### Implementing the `execute` Method

Now let us define `Job` as a type alias for our boxed closures, and implement `execute`:

**Listing 21-22 (src/lib.rs):** *Creating a `Job` type alias and sending jobs down the channel*
```rust
// --snip--

type Job = Box<dyn FnOnce() + Send + 'static>;

impl ThreadPool {
    // --snip--

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        let job = Box::new(f);

        self.sender.send(job).unwrap();
    }
}

// --snip--
```

Next, we update `Worker::new` so its thread loops forever, locks the receiver, receives a job, and executes it:

**Listing 21-23 (src/lib.rs):** *Receiving and executing jobs in the worker thread*
```rust
// --snip--

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            loop {
                let job = receiver.lock().unwrap().recv().unwrap();

                println!("Worker {id} got a job; executing.");

                job();
            }
        });

        Worker { id, thread }
    }
}
```

The call to `recv()` blocks until a job is available. The `Mutex` ensures only one worker thread receives a job at a time.

Now our thread pool is fully working! Run `cargo run` and test your server. Requests are processed concurrently across our worker threads without overloading the system.

#### An Alternative `while let` Implementation (and Why It Fails)

You might wonder why we did not write the worker loop using `while let` like this:

**Listing 21-24 (src/lib.rs):** *An alternative implementation using `while let`*
*(Note: This example compiles and runs, but does not give the desired multithreaded behavior.)*
```rust
// --snip--

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            while let Ok(job) = receiver.lock().unwrap().recv() {
                println!("Worker {id} got a job; executing.");

                job();
            }
        });

        Worker { id, thread }
    }
}
```

This compiles, but slow requests still block other requests! Why? 

The `Mutex` lock is held for the lifetime of the `MutexGuard`. With `let job = receiver.lock().unwrap().recv().unwrap();`, temporary values on the right-hand side are dropped immediately at the end of the `let` statement (releasing the lock before `job()` runs). 

However, `while let` does not drop temporary values until the end of the associated block. That means the lock remains held for the entire duration of `job()`, preventing other workers from receiving jobs. Our working implementation in Listing 21-23 avoids this issue correctly.
