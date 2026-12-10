# Graceful Shutdown and Cleanup

> **In this page:**
> - Implement the `Drop` trait on `ThreadPool` to clean up threads when the pool goes out of scope.
> - Use channel disconnection (`sender` and `recv`) to signal worker threads to stop listening and exit loops gracefully.
> - Test the graceful shutdown by limiting the server to handle two requests before shutting down.

Currently, our thread pool responds to requests asynchronously. However, we get compiler warnings about unused fields (`workers`, `id`, `thread`), reminding us that we are not cleaning anything up. 

When we press <kbd>ctrl</kbd>-<kbd>C</kbd> to stop the main thread, all other threads stop immediately. This happens even if they are in the middle of serving a request.

Next, we will implement the `Drop` trait. This will call `join` on each thread in the pool so they finish their current work before closing. Then, we will tell the threads to stop accepting new requests and shut down. 

To test this, we will modify our server to accept only two requests before shutting down its thread pool. Note that none of this affects how closures execute; everything works the same way if you use a thread pool for an async runtime.

## Implementing the `Drop` Trait on `ThreadPool`

When the pool drops, our threads should all join to make sure they finish their work. 

**Listing 21-22 (src/lib.rs):** *Joining each thread when the thread pool goes out of scope*

```rust
impl Drop for ThreadPool {
    fn drop(&mut self) {
        for worker in &mut self.workers {
            println!("Shutting down worker {}", worker.id);

            worker.thread.join().unwrap();
        }
    }
}
```

*Note: This example does not compile yet.*

### Fixing the Ownership Error with `Vec::drain`

When we try to compile the code above, Rust gives us this error:

```console
$ cargo check
    Checking hello v0.1.0 (file:///projects/hello)
error[E0507]: cannot move out of `worker.thread` which is behind a mutable reference
  --> src/lib.rs:52:13
   |
52 |             worker.thread.join().unwrap();
   |             ^^^^^^^^^^^^^ ------ `worker.thread` moved due to this method call
   |             |
   |             move occurs because `worker.thread` has type `JoinHandle<()>`, which does not implement the `Copy` trait
   |
note: `std::thread::JoinHandle::<T>::join` takes ownership of the receiver `self`, which moves `worker.thread`
  --> /rustc/58cf8f9c35b355199727627d07ae34a4e2846d67/library/std/src/thread/join_handle.rs:149:16

For more information about this error, try `rustc --explain E0507`.
error: could not compile `hello` (lib) due to 1 previous error
```

The error happens because `join` takes ownership of `self`, but we only have a mutable borrow of each `worker`. 

To solve this, we need to move the thread out of the `Worker` instance so `join` can consume it. 

- One way is to wrap the thread handle in an `Option` (`Option<thread::JoinHandle<()>>`) and use `take()`. However, wrapping things in `Option` just for dropping adds extra complexity everywhere else.
- A better alternative is the `Vec::drain` method. It takes a range parameter and returns an iterator of removed items. Passing the `..` range removes *every* value from the vector.

Here is the updated `Drop` implementation using `drain`:

**Listing (src/lib.rs):** 

```rust
impl Drop for ThreadPool {
    fn drop(&mut self) {
        for worker in self.workers.drain(..) {
            println!("Shutting down worker {}", worker.id);

            worker.thread.join().unwrap();
        }
    }
}
```

This fixes the compiler error without requiring other changes. 

*Note:* Because `drop` can run during a panic, `unwrap` could trigger a double panic, crashing the program instantly. This is fine for learning examples, but not recommended for production code.

## Signaling to the Threads to Stop Listening for Jobs

Our code now compiles without warnings, but it doesn't shut down properly yet. The worker threads are stuck in an infinite `loop` looking for jobs. If we drop the `ThreadPool`, the main thread blocks forever waiting for the threads to finish.

To fix this:
1. Drop the `sender` explicitly before waiting for threads to finish.
2. Change the worker loop to exit when `recv` returns an error.

### Explicitly Dropping the Sender

First, we update `ThreadPool` so `sender` is stored in an `Option` so we can take it out using `Option::take`.

**Listing 21-23 (src/lib.rs):** *Explicitly dropping `sender` before joining the `Worker` threads*

```rust
pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<mpsc::Sender<Job>>,
}
// --snip--
impl ThreadPool {
    pub fn new(size: usize) -> ThreadPool {
        // --snip--

        ThreadPool {
            workers,
            sender: Some(sender),
        }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        let job = Box::new(f);

        self.sender.as_ref().unwrap().send(job).unwrap();
    }
}

impl Drop for ThreadPool {
    fn drop(&mut self) {
        drop(self.sender.take());

        for worker in self.workers.drain(..) {
            println!("Shutting down worker {}", worker.id);

            worker.thread.join().unwrap();
        }
    }
}
```

Dropping the `sender` closes the channel. This tells the workers that no more messages will arrive, causing their `recv` calls to return an error.

### Breaking Out of the Worker Loop

Next, we update the `Worker` loop to handle the `Err` case by printing a disconnect message and breaking out of the loop.

**Listing 21-24 (src/lib.rs):** *Explicitly breaking out of the loop when `recv` returns an error*

```rust
impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            loop {
                let message = receiver.lock().unwrap().recv();

                match message {
                    Ok(job) => {
                        println!("Worker {id} got a job; executing.");

                        job();
                    }
                    Err(_) => {
                        println!("Worker {id} disconnected; shutting down.");
                        break;
                    }
                }
            }
        });

        Worker { id, thread }
    }
}
```

## Testing the Shutdown with Two Requests

To see the graceful shutdown in action, let's modify `main` to accept only two requests using `.take(2)`.

**Listing 21-25 (src/main.rs):** *Shutting down the server after serving two requests by exiting the loop*

```rust
fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();
    let pool = ThreadPool::new(4);

    for stream in listener.incoming().take(2) {
        let stream = stream.unwrap();

        pool.execute(|| {
            handle_connection(stream);
        });
    }

    println!("Shutting down.");
}
```

Real-world servers don't usually shut down after two requests, but this demonstrates that our cleanup code works.

### Running the Server

Start the server with `cargo run` and make three requests. The third request will error because the server has already shut down.

```console
$ cargo run
   Compiling hello v0.1.0 (file:///projects/hello)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.41s
     Running `target/debug/hello`
Worker 0 got a job; executing.
Shutting down.
Shutting down worker 0
Worker 3 got a job; executing.
Worker 1 disconnected; shutting down.
Worker 2 disconnected; shutting down.
Worker 3 disconnected; shutting down.
Worker 0 disconnected; shutting down.
Shutting down worker 1
Shutting down worker 2
Shutting down worker 3
```

From the output, we see:
- Workers 0 and 3 handled the first two requests.
- The server stopped accepting new connections.
- Dropping the `sender` disconnected all workers and told them to shut down.
- The thread pool called `join` to wait for each worker thread to finish.

Congrats! You have completed the project. You now have a working web server using a thread pool that supports asynchronous requests and graceful shutdown.

## Full Code Reference

For your reference, here is the complete code for `src/main.rs` and `src/lib.rs`.

**Listing (src/main.rs):**

```rust
use hello::ThreadPool;
use std::{
    fs,
    io::{BufReader, prelude::*},
    net::{TcpListener, TcpStream},
    thread,
    time::Duration,
};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();
    let pool = ThreadPool::new(4);

    for stream in listener.incoming().take(2) {
        let stream = stream.unwrap();

        pool.execute(|| {
            handle_connection(stream);
        });
    }

    println!("Shutting down.");
}

fn handle_connection(mut stream: TcpStream) {
    let buf_reader = BufReader::new(&stream);
    let request_line = buf_reader.lines().next().unwrap().unwrap();

    let (status_line, filename) = match &request_line[..] {
        "GET / HTTP/1.1" => ("HTTP/1.1 200 OK", "hello.html"),
        "GET /sleep HTTP/1.1" => {
            thread::sleep(Duration::from_secs(5));
            ("HTTP/1.1 200 OK", "hello.html")
        }
        _ => ("HTTP/1.1 404 NOT FOUND", "404.html"),
    };

    let contents = fs::read_to_string(filename).unwrap();
    let length = contents.len();

    let response =
        format!("{status_line}\r\nContent-Length: {length}\r\n\r\n{contents}");

    stream.write_all(response.as_bytes()).unwrap();
}
```

**Listing (src/lib.rs):**

```rust
use std::{
    sync::{Arc, Mutex, mpsc},
    thread,
};

pub struct ThreadPool {
    workers: Vec<Worker>,
    sender: Option<mpsc::Sender<Job>>,
}

type Job = Box<dyn FnOnce() + Send + 'static>;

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

        let (sender, receiver) = mpsc::channel();

        let receiver = Arc::new(Mutex::new(receiver));

        let mut workers = Vec::with_capacity(size);

        for id in 0..size {
            workers.push(Worker::new(id, Arc::clone(&receiver)));
        }

        ThreadPool {
            workers,
            sender: Some(sender),
        }
    }

    pub fn execute<F>(&self, f: F)
    where
        F: FnOnce() + Send + 'static,
    {
        let job = Box::new(f);

        self.sender.as_ref().unwrap().send(job).unwrap();
    }
}

impl Drop for ThreadPool {
    fn drop(&mut self) {
        drop(self.sender.take());

        for worker in &mut self.workers {
            println!("Shutting down worker {}", worker.id);

            if let Some(thread) = worker.thread.take() {
                thread.join().unwrap();
            }
        }
    }
}

struct Worker {
    id: usize,
    thread: Option<thread::JoinHandle<()>>,
}

impl Worker {
    fn new(id: usize, receiver: Arc<Mutex<mpsc::Receiver<Job>>>) -> Worker {
        let thread = thread::spawn(move || {
            loop {
                let message = receiver.lock().unwrap().recv();

                match message {
                    Ok(job) => {
                        println!("Worker {id} got a job; executing.");

                        job();
                    }
                    Err(_) => {
                        println!("Worker {id} disconnected; shutting down.");
                        break;
                    }
                }
            }
        });

        Worker {
            id,
            thread: Some(thread),
        }
    }
}
```

## Next Steps and Ideas

If you want to continue improving this project, try these ideas:

- Add more documentation to `ThreadPool` and its public methods.
- Add unit tests for library functionality.
- Replace calls to `unwrap` with robust error handling.
- Use `ThreadPool` for tasks other than serving web requests.
- Explore an existing thread pool crate on [crates.io](https://crates.io/) and compare its design with our implementation.

## Summary

Well done! You have reached the end of the book. Thank you for joining this tour of Rust. You are now ready to build your own Rust projects and help others on their Rust journey!
