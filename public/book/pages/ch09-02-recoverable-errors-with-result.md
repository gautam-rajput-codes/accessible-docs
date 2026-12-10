# Recoverable Errors with `Result`

> **In this page:**
> - Learn how to handle recoverable errors using the `Result` enum and `match` expressions.
> - Explore shortcut methods like `unwrap`, `expect`, and the `?` operator to propagate errors cleanly.
> - See how error types work across functions, including using `Result` in `main`.

Most errors are not serious enough to stop the program entirely. Sometimes when a function fails, it is for a reason you can easily understand and handle. For example, if you try to open a file and it does not exist, you might want to create the file instead of crashing the program.

Recall from Chapter 2 that the `Result` enum has two variants: `Ok` and `Err`. It is defined like this:

```rust
enum Result<T, E> {
    Ok(T),
    Err(E),
}
```

The `T` and `E` are generic type parameters. We will talk more about generics in Chapter 10. 

- `T` represents the type of the successful value returned inside the `Ok` variant.
- `E` represents the type of the error returned inside the `Err` variant.

Because `Result` uses generics, we can use it in many different situations where success and error values differ.

Let's look at a function that can fail. In Listing 9-3, we try to open a file.

**Listing 9-3 (src/main.rs):** *Opening a file*
```rust
use std::fs::File;

fn main() {
    let greeting_file_result = File::open("hello.txt");
}
```

The return type of `File::open` is `Result<T, E>`. 
- `T` is filled in with `std::fs::File`, which is a file handle.
- `E` is filled in with `std::io::Error`.

This means `File::open` might succeed and give us a file handle to read or write, or it might fail because the file does not exist or we lack permissions. The `Result` enum tells us whether it succeeded or failed, and provides either the file handle or error info.

If `File::open` succeeds, `greeting_file_result` holds an `Ok` variant with the file handle. If it fails, it holds an `Err` variant with details about the error.

We need to check the result and take different actions. Listing 9-4 shows how to handle the `Result` using a `match` expression.

**Listing 9-4 (src/main.rs):** *Using a `match` expression to handle the `Result` variants that might be returned*
*(Note: This example panics on error.)*
```rust
use std::fs::File;

fn main() {
    let greeting_file_result = File::open("hello.txt");

    let greeting_file = match greeting_file_result {
        Ok(file) => file,
        Err(error) => panic!("Problem opening the file: {error:?}"),
    };
}
```

The `Result` enum and its variants are brought into scope by the prelude, so we do not need `Result::` before `Ok` and `Err`.

- If the result is `Ok`, we extract the inner `file` and assign it to `greeting_file`.
- If the result is `Err`, we call the `panic!` macro.

If there is no file named *hello.txt*, running this code outputs:

```console
$ cargo run
   Compiling error-handling v0.1.0 (file:///projects/error-handling)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.73s
     Running `target/debug/error-handling`

thread 'main' (6018048) panicked at src/main.rs:8:23:
Problem opening the file: Os { code: 2, kind: NotFound, message: "No such file or directory" }
note: run with `RUST_BACKTRACE=1` environment variable to display a backtrace
```

---

## Matching on Different Errors

Listing 9-4 panics no matter why `File::open` failed. However, we often want different behavior depending on the error. 

If the file does not exist, we want to create it. If it failed for any other reason (like permissions), we want the program to panic. Listing 9-5 uses an inner `match` expression to handle this.

**Listing 9-5 (src/main.rs):** *Handling different kinds of errors in different ways*
*(Note: This example is ignored in tests because it creates hello.txt.)*
```rust
use std::fs::File;
use std::io::ErrorKind;

fn main() {
    let greeting_file_result = File::open("hello.txt");

    let greeting_file = match greeting_file_result {
        Ok(file) => file,
        Err(error) => match error.kind() {
            ErrorKind::NotFound => match File::create("hello.txt") {
                Ok(fc) => fc,
                Err(e) => panic!("Problem creating the file: {e:?}"),
            },
            _ => {
                panic!("Problem opening the file: {error:?}");
            }
        },
    };
}
```

`File::open` returns an `io::Error` inside the `Err` variant. This struct has a `kind` method that returns an `io::ErrorKind` value. 

We check if `error.kind()` is `ErrorKind::NotFound`. If it is, we try to create the file with `File::create`. If creation fails, we panic with a new error message. If the error is anything else, the outer `match` panics with the original error.

> ### Alternatives to Using `match` with `Result<T, E>`
>
> Writing nested `match` expressions can become verbose. In Chapter 13, you will learn about closures, which can make error handling cleaner.
>
> For example, you can write the logic from Listing 9-5 using the `unwrap_or_else` method:
>
> ```rust
> use std::fs::File;
> use std::io::ErrorKind;
>
> fn main() {
>     let greeting_file = File::open("hello.txt").unwrap_or_else(|error| {
>         if error.kind() == ErrorKind::NotFound {
>             File::create("hello.txt").unwrap_or_else(|error| {
>                 panic!("Problem creating the file: {error:?}");
>             })
>         } else {
>             panic!("Problem opening the file: {error:?}");
>         }
>     });
> }
> ```
>
> This code does the same thing as Listing 9-5 without any `match` expressions.

---

## Shortcuts for Panic on Error: `unwrap` and `expect`

Using `match` is powerful, but sometimes you just want the code to panic if an error occurs. Rust provides helper methods on `Result<T, E>` for this.

### The `unwrap` Method

The `unwrap` method is a shortcut that acts like our `match` expression in Listing 9-4. 
- If the value is `Ok`, `unwrap` returns the inner value.
- If the value is `Err`, `unwrap` calls `panic!` for us.

**Listing (src/main.rs):**
*(Note: This example panics on error.)*
```rust
use std::fs::File;

fn main() {
    let greeting_file = File::open("hello.txt").unwrap();
}
```

If the file does not exist, `unwrap` produces this panic message:

```text
thread 'main' panicked at src/main.rs:4:49:
called `Result::unwrap()` on an `Err` value: Os { code: 2, kind: NotFound, message: "No such file or directory" }
```

### The `expect` Method

The `expect` method lets you choose the panic error message. This helps clarify your intent and makes debugging easier.

**Listing (src/main.rs):**
*(Note: This example panics on error.)*
```rust
use std::fs::File;

fn main() {
    let greeting_file = File::open("hello.txt")
        .expect("hello.txt should be included in this project");
}
```

If it fails, `expect` outputs your custom message:

```text
thread 'main' panicked at src/main.rs:5:10:
hello.txt should be included in this project: Os { code: 2, kind: NotFound, message: "No such file or directory" }
```

In production code, Rustaceans usually prefer `expect` over `unwrap` to document assumptions about why an operation should succeed.

---

## Propagating Errors

Instead of handling an error inside a function, you can return (or **propagate**) the error to the calling code so it can decide what to do.

Listing 9-6 shows a function that reads a username from a file. If the file does not exist or cannot be read, the function returns those errors to the caller.

**Listing 9-6 (src/main.rs):** *A function that returns errors to the calling code using `match`*
```rust
use std::fs::File;
use std::io::{self, Read};

fn read_username_from_file() -> Result<String, io::Error> {
    let username_file_result = File::open("hello.txt");

    let mut username_file = match username_file_result {
        Ok(file) => file,
        Err(e) => return Err(e),
    };

    let mut username = String::new();

    match username_file.read_to_string(&mut username) {
        Ok(_) => Ok(username),
        Err(e) => Err(e),
    }
}
```

Let's examine this function:
1. The return type is `Result<String, io::Error>`. If successful, it returns a `String`. If it fails, it returns an `io::Error`.
2. It opens the file. If `File::open` fails, we use `return Err(e)` to return early to the caller.
3. If it succeeds, we create a new `String` called `username` and read the file contents into it using `read_to_string`.
4. If reading succeeds, we return `Ok(username)`. If it fails, we return the error.

This pattern of propagating errors is very common in Rust. To make it cleaner, Rust provides the question mark operator (`?`).

---

## The `?` Operator Shortcut

Listing 9-7 does the exact same thing as Listing 9-6, but uses the `?` operator.

**Listing 9-7 (src/main.rs):** *A function that returns errors to the calling code using the `?` operator*
```rust
use std::fs::File;
use std::io::{self, Read};

fn read_username_from_file() -> Result<String, io::Error> {
    let mut username_file = File::open("hello.txt")?;
    let mut username = String::new();
    username_file.read_to_string(&mut username)?;
    Ok(username)
}
```

The `?` placed after a `Result` value works almost like the `match` expressions in Listing 9-6:
- If the value is `Ok`, the inner value is returned, and the program continues.
- If the value is `Err`, the `Err` is returned from the entire function as an early return (just like using `return`).

### The Difference Between `?` and `match`

Error values used with the `?` operator go through the `from` function defined in the `From` trait. This function converts errors from one type into another type defined by the current function's return type.

### Chaining Methods with `?`

We can make Listing 9-7 even shorter by chaining method calls right after the `?` operator, as shown in Listing 9-8.

**Listing 9-8 (src/main.rs):** *Chaining method calls after the `?` operator*
```rust
use std::fs::File;
use std::io::{self, Read};

fn read_username_from_file() -> Result<String, io::Error> {
    let mut username = String::new();

    File::open("hello.txt")?.read_to_string(&mut username)?;

    Ok(username)
}
```

### Using `fs::read_to_string`

Reading a file into a string is so common that the standard library provides a shortcut function, `fs::read_to_string`, which does all of this in one line:

**Listing 9-9 (src/main.rs):** *Using `fs::read_to_string` instead of opening and then reading the file*
```rust
use std::fs;
use std::io;

fn read_username_from_file() -> Result<String, io::Error> {
    fs::read_to_string("hello.txt")
}
```

---

## Where to Use the `?` Operator

The `?` operator can only be used in functions whose return type is compatible with the value the `?` is used on. Specifically, `?` can only be used in functions that return `Result`, `Option`, or another type that implements `FromResidual`.

If you try to use `?` in a function like `main` that returns `()`, your code will not compile.

**Listing 9-10 (src/main.rs):** *Attempting to use the `?` in the `main` function that returns `()` won’t compile.*
*(Note: This example does not compile yet.)*
```rust,ignore,does_not_compile
use std::fs::File;

fn main() {
    let greeting_file = File::open("hello.txt")?;
}
```

Compiling this code gives the following error:

```console
$ cargo run
   Compiling error-handling v0.1.0 (file:///projects/error-handling)
error[E0277]: the `?` operator can only be used in a function that returns `Result` or `Option` (or another type that implements `FromResidual`)
 --> src/main.rs:4:48
  |
3 | fn main() {
  | --------- this function should return `Result` or `Option` to accept `?`
4 |     let greeting_file = File::open("hello.txt")?;
  |                                                ^ cannot use the `?` operator in a function that returns `()`
  |
help: consider adding return type
  |
3 ~ fn main() -> Result<(), Box<dyn std::error::Error>> {
4 |     let greeting_file = File::open("hello.txt")?;
5 +     Ok(())
  |
```

To fix this, you can either change the function's return type or handle the `Result` using a `match` expression.

### Using `?` with `Option<T>`

You can also use the `?` operator on `Option<T>` values, but only inside functions that return an `Option`. 
- If the value is `None`, the function returns early with `None`.
- If the value is `Some`, the inner value is extracted, and the function continues.

Listing 9-11 finds the last character of the first line in given text.

**Listing 9-11:** *Using the `?` operator on an `Option<T>` value*
```rust
fn last_char_of_first_line(text: &str) -> Option<char> {
    text.lines().next()?.chars().last()
}
```

Note that you cannot mix `Result` and `Option` directly with `?`. You must convert them explicitly using methods like `.ok()` on `Result` or `.ok_or()` on `Option`.

### Returning `Result` from `main`

The `main` function can also return a `Result<(), E>`. Listing 9-12 updates `main` to return `Result<(), Box<dyn Error>>` so we can use the `?` operator inside it.

**Listing 9-12 (src/main.rs):** *Changing `main` to return `Result<(), E>` allows the use of the `?` operator on `Result` values.*
*(Note: This example is ignored in tests.)*
```rust,ignore
use std::error::Error;
use std::fs::File;

fn main() -> Result<(), Box<dyn Error>> {
    let greeting_file = File::open("hello.txt")?;

    Ok(())
}
```

`Box<dyn Error>` is a trait object that means "any kind of error." When `main` returns `Result<(), E>`, the program exits with `0` on success (`Ok(())`) and a nonzero value on error (`Err`).

Now that we understand how to handle errors with `Result` and `panic!`, let's discuss how to choose between them.
