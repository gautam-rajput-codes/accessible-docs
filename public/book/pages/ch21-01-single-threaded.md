# Building a Single-Threaded Web Server

> **In this page:**
> - Learn how the TCP and HTTP protocols work for web servers.
> - Write code to listen for TCP connections and read HTTP requests from a web browser.
> - Respond to requests with HTML pages and handle 404 Not Found errors.

We will start by building a working single-threaded web server. Before we write code, let us review the basic network protocols used by web servers: **Hypertext Transfer Protocol (HTTP)** and **Transmission Control Protocol (TCP)**.

Both protocols are **request-response** protocols:
- A **client** sends a request.
- A **server** listens for the request and sends back a response.

TCP is a low-level protocol. It handles how data travels between computers, but it does not define what the data means. HTTP builds on top of TCP by defining the exact structure of requests and responses. In most cases, HTTP sends its data over TCP. In this chapter, we will work directly with raw TCP streams and HTTP messages.

## Listening to the TCP Connection

Our web server must listen for incoming TCP connections. Rust's standard library provides the `std::net` module for this purpose.

First, create a new binary project using Cargo:

```console
$ cargo new hello
     Created binary (application) `hello` project
$ cd hello
```

Open _src/main.rs_ and enter the code in **Listing 21-1**. This code listens on the local address `127.0.0.1:7878`. When a client connects, it prints `Connection established!`.

**Listing 21-1 (src/main.rs):** *Listening for incoming streams and printing a message when we receive a stream*

```rust
use std::net::TcpListener;

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();

    for stream in listener.incoming() {
        let stream = stream.unwrap();

        println!("Connection established!");
    }
}
```

### Understanding the Listener Code

Let us break down how this code works:

- **`TcpListener::bind("127.0.0.1:7878")`**: This listens for TCP connections at the IP address `127.0.0.1` (which means "localhost", your own computer) on port `7878`. We chose port `7878` because HTTP does not normally use it, avoiding conflicts with other local servers. (On a telephone keypad, the letters `rust` spell 7878!)
- **Binding**: Network programming uses the term "binding" when a program attaches itself to a network port.
- **`Result` and `unwrap`**: The `bind` function returns a `Result<T, E>` because binding can fail (for example, if another program is already using port `7878`). For our simple learning server, we use `unwrap` to stop the program immediately if an error occurs.
- **`listener.incoming()`**: This method returns an iterator that yields a sequence of connection attempts (specifically, `TcpStream` items). 

A **stream** represents an open connection between the client and the server. A **connection** is the full process where a client connects, the server responds, and the connection closes. We read what the client sent from the stream and write our response back to it.

### Running and Testing the Server

Run your program in your terminal:

```cargo run
```

Then, open your web browser and go to `http://127.0.0.1:7878`. 

The browser will show an error (such as "Connection reset") because our server does not send data back yet. However, look at your terminal! You should see several messages printed:

```text
     Running `target/debug/hello`
Connection established!
Connection established!
Connection established!
```

**Why multiple messages?**
Sometimes a browser makes multiple requests at once. It might request the main page as well as helper files like `favicon.ico`. 

Furthermore, because our server does not reply with data yet, browsers often retry the connection. Modern browsers (like Chrome) may also open extra pre-connections so future page loads happen faster.

Press <kbd>ctrl</kbd>-<kbd>C</kbd> in your terminal to stop the server when you are done testing.

---

## Reading the Request

Next, let us read the actual request sent by the browser. 

We will create a helper function named `handle_connection` to process each stream separately. Update your code to match **Listing 21-2**.

**Listing 21-2 (src/main.rs):** *Reading from the `TcpStream` and printing the data*

```rust
use std::{
    io::{BufReader, prelude::*},
    net::{TcpListener, TcpStream},
};

fn main() {
    let listener = TcpListener::bind("127.0.0.1:7878").unwrap();

    for stream in listener.incoming() {
        let stream = stream.unwrap();

        handle_connection(stream);
    }
}

fn handle_connection(mut stream: TcpStream) {
    let buf_reader = BufReader::new(&stream);
    let http_request: Vec<_> = buf_reader
        .lines()
        .map(|result| result.unwrap())
        .take_while(|line| !line.is_empty())
        .collect();

    println!("Request: {http_request:#?}");
}
```

### How Request Reading Works

- **`BufReader`**: We wrap our stream in a `BufReader` to add buffering. This makes it easier to read lines of text.
- **`lines()`**: The `BufReader` splits the incoming data stream into lines whenever it sees a newline byte.
- **`take_while(|line| !line.is_empty())`**: Browsers signal the end of an HTTP request by sending an empty line. We collect lines until we hit that empty line.
- **Vector collection**: We collect these lines into a `Vec<String>` named `http_request` and print them using debug formatting (`{:#?}`).

Run `cargo run` again and visit `127.0.0.1:7878` in your browser. Your terminal output will display the complete HTTP request sent by your browser:

```console
$ cargo run
   Compiling hello v0.1.0 (file:///projects/hello)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running `target/debug/hello`
Request: [
    "GET / HTTP/1.1",
    "Host: 127.0.0.1:7878",
    "User-Agent: Mozilla/5.0 ...",
    "Accept: text/html,application/xhtml+xml...",
    ...
]
```

---

## Looking More Closely at an HTTP Request

HTTP is a text-based protocol. A typical request looks like this:

```text
Method Request-URI HTTP-Version CRLF
headers CRLF
message-body
```

1. **The Request Line**: The first line tells the server what the client wants. 
   - **Method**: Such as `GET` or `POST`. `GET` means the client is asking for information.
   - **Request-URI**: The resource being requested (for example, `/`). A URI is very similar to a URL.
   - **HTTP-Version**: The version of HTTP being used (e.g., `HTTP/1.1`).
   - **CRLF**: The line ends with a carriage return and line feed (`\r\n`).
2. **Headers**: Lines starting from `Host:` onward provide extra metadata about the browser and request.
3. **Message Body**: `GET` requests do not have a body.

Try visiting a different address in your browser, such as `127.0.0.1:7878/test`, and watch how the request changes in your terminal!

---

## Writing a Response

Now that we can read requests, let us send a response back to the client. HTTP responses follow this format:

```text
HTTP-Version Status-Code Reason-Phrase CRLF
headers CRLF
message-body
```

- **Status Line**: Contains the HTTP version, a numeric status code (like `200`), and a reason phrase (like `OK`).
- **Headers and Body**: Follow the status line after a CRLF sequence.

Here is an example of a tiny successful HTTP response:

```text
HTTP/1.1 200 OK\r\n\r\n
```

Let us send this response from our server. Update the `handle_connection` function as shown in **Listing 21-3**.

**Listing 21-3 (src/main.rs):** *Writing a tiny successful HTTP response to the stream*

```rust
fn handle_connection(mut stream: TcpStream) {
    let buf_reader = BufReader::new(&stream);
    let http_request: Vec<_> = buf_reader
        .lines()
        .map(|result| result.unwrap())
        .take_while(|line| !line.is_empty())
        .collect();

    let response = "HTTP/1.1 200 OK\r\n\r\n";

    stream.write_all(response.as_bytes()).unwrap();
}
```

We convert our response string into bytes using `as_bytes()` and send them over the stream using `write_all()`.

Run your code and open `127.0.0.1:7878` in your browser. Instead of an error page, your browser will now display a blank page. You have successfully written a custom web server that receives requests and sends responses!

---

## Returning Real HTML

A blank page is a great start, but real web servers return HTML. 

Create a new file named `hello.html` in the root directory of your project (in the same folder as _Cargo.toml_, not inside _src_). Add the following HTML:

**Listing 21-4 (hello.html):** *A sample HTML file to return in a response*

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Hello!</title>
  </head>
  <body>
    <h1>Hello!</h1>
    <p>Hi from Rust</p>
  </body>
</html>
```

Now, update `handle_connection` in _src/main.rs_ to read this HTML file, calculate its length, and include it in the HTTP response body (**Listing 21-5**).

**Listing 21-5 (src/main.rs):** *Sending the contents of hello.html as the body of the response*

```rust
use std::{
    fs,
    io::{BufReader, prelude::*},
    net::{TcpListener, TcpStream},
};
// --snip--

fn handle_connection(mut stream: TcpStream) {
    let buf_reader = BufReader::new(&stream);
    let http_request: Vec<_> = buf_reader
        .lines()
        .map(|result| result.unwrap())
        .take_while(|line| !line.is_empty())
        .collect();

    let status_line = "HTTP/1.1 200 OK";
    let contents = fs::read_to_string("hello.html").unwrap();
    let length = contents.len();

    let response =
        format!("{status_line}\r\nContent-Length: {length}\r\n\r\n{contents}");

    stream.write_all(response.as_bytes()).unwrap();
}
```

### Explanation of HTML Response Code

- **`fs::read_to_string("hello.html")`**: Reads the contents of our HTML file into a string.
- **`Content-Length` header**: HTTP requires us to specify the exact size of our response body in bytes so the client knows when the response is complete. We set this to `contents.len()`.
- **`format!`**: We combine the status line, content length header, and file contents into a complete HTTP response message.

Run your server with `cargo run` and open `127.0.0.1:7878`. You will see your rendered HTML page!

---

## Validating the Request and Selectively Responding

Right now, our server returns `hello.html` no matter what URL the browser requests. If you visit `127.0.0.1:7878/something-else`, it still returns the same page.

Let us update our server to check if the user requested `/` specifically, and return a `404 Not Found` error page for any other URL.

First, instead of reading the entire request vector, we can inspect just the first line of the request (**Listing 21-6**).

**Listing 21-6 (src/main.rs):** *Handling requests to / differently from other requests*

```rust
// --snip--

fn handle_connection(mut stream: TcpStream) {
    let buf_reader = BufReader::new(&stream);
    let request_line = buf_reader.lines().next().unwrap().unwrap();

    if request_line == "GET / HTTP/1.1" {
        let status_line = "HTTP/1.1 200 OK";
        let contents = fs::read_to_string("hello.html").unwrap();
        let length = contents.len();

        let response = format!(
            "{status_line}\r\nContent-Length: {length}\r\n\r\n{contents}"
        );

        stream.write_all(response.as_bytes()).unwrap();
    } else {
        // some other request
    }
}
```

If the `request_line` equals `"GET / HTTP/1.1"`, we return `hello.html`. Otherwise, we will handle other requests in the `else` block.

### Creating a 404 Error Page

Create a file named `404.html` in your project root directory with this content:

**Listing 21-8 (404.html):** *Sample content for the page to send back with any 404 response*

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>Hello!</title>
  </head>
  <body>
    <h1>Oops!</h1>
    <p>Sorry, I don't know what you're asking for.</p>
  </body>
</html>
```

Now, add the code inside the `else` block to return a `404 NOT FOUND` status line and `404.html` (**Listing 21-7**).

**Listing 21-7 (src/main.rs):** *Responding with status code 404 and an error page if anything other than / was requested*

```rust
    // --snip--
    } else {
        let status_line = "HTTP/1.1 404 NOT FOUND";
        let contents = fs::read_to_string("404.html").unwrap();
        let length = contents.len();

        let response = format!(
            "{status_line}\r\nContent-Length: {length}\r\n\r\n{contents}"
        );

        stream.write_all(response.as_bytes()).unwrap();
    }
```

Now, visiting `127.0.0.1:7878` shows `hello.html`, while visiting any other address (like `127.0.0.1:7878/foo`) shows your 404 error page.

---

## Refactoring the Code

If you look closely at our `if` and `else` blocks, much of the code is duplicated: both blocks read a file and write it to the stream. Only the **status line** and **filename** change.

We can make our code cleaner by assigning the status line and filename to variables inside the conditional branches, and then performing the file reading and writing once outside (**Listing 21-9**).

**Listing 21-9 (src/main.rs):** *Refactoring the if and else blocks to contain only the code that differs between the two cases*

```rust
// --snip--

fn handle_connection(mut stream: TcpStream) {
    // --snip--

    let (status_line, filename) = if request_line == "GET / HTTP/1.1" {
        ("HTTP/1.1 200 OK", "hello.html")
    } else {
        ("HTTP/1.1 404 NOT FOUND", "404.html")
    };

    let contents = fs::read_to_string(filename).unwrap();
    let length = contents.len();

    let response =
        format!("{status_line}\r\nContent-Length: {length}\r\n\r\n{contents}");

    stream.write_all(response.as_bytes()).unwrap();
}
```

By using tuple destructuring in our `let` statement, we assign `status_line` and `filename` cleanly. The shared code now lives outside the `if`/`else` statement, making our code shorter and easier to maintain.

---

## Summary

We now have a working single-threaded web server in about 40 lines of Rust code! It correctly handles valid requests with `hello.html` and invalid requests with a `404` error page.

However, because our server runs in a single thread, it can only handle **one request at a time**. In the next section, we will see why this is a limitation when dealing with slow requests and learn how to fix it by adding multi-threading.
