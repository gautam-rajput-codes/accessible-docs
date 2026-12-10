# Refactoring to Improve Modularity and Error Handling

> **In this page:**
> - Organizing program structure by separating argument parsing and file reading.
> - Grouping configuration values into a `Config` struct and using `Result` for user-friendly error handling.
> - Extracting reusable logic into a library crate (`lib.rs`) and preparing for testing.

---

To make our program better, we need to fix four problems related to its structure and error handling. 

1. **Too many tasks in `main`:** Our `main` function currently parses command-line arguments and reads files. As programs grow, a function with multiple jobs becomes hard to reason about, test, and change. Each function should do only one task.
2. **Scattered configuration variables:** Variables like `query` and `file_path` are configuration settings, while `contents` handles file data. As `main` gets longer, we have too many variables in scope. Grouping configuration variables into a single structure makes their purpose clear.
3. **Generic error messages:** When reading a file fails, `expect` prints a generic message: `Should have been able to read the file`. Files can fail to open because they are missing or because we lack permissions. Printing the same message for every error gives the user no helpful information.
4. **Unhelpful panic messages for user errors:** If a user runs the program without enough arguments, Rust throws an `index out of bounds` panic. This error message is meant for programmers, not end users. All user-facing error handling should be in one place to ensure clear, helpful messages.

Let's fix these problems step by step by refactoring our code.

<!-- Old headings. Do not remove or links may break. -->

<a id="separation-of-concerns-for-binary-projects"></a>

## Separating Concerns in Binary Projects

Many binary programs put too many responsibilities into the `main` function. To keep code organized, Rust programmers split binary programs into two files when `main` gets large:
- **`main.rs`**: Handles running the program and calling setup logic.
- **`lib.rs`**: Holds all the core logic and tasks of the program.

Moving logic out of `main` allows you to test your program's core logic directly, since `main` functions cannot be tested directly.

### Extracting the Argument Parser

First, we extract the argument parsing logic from `main` into a helper function named `parse_config`.

**Listing 12-5 (src/main.rs):** *Extracting a `parse_config` function from `main`*
```rust
fn main() {
    let args: Vec<String> = env::args().collect();

    let (query, file_path) = parse_config(&args);

    // --snip--
}

fn parse_config(args: &[String]) -> (&str, &str) {
    let query = &args[1];
    let file_path = &args[2];

    (query, file_path)
}
```

Instead of indexing `args` directly inside `main`, we pass the whole vector to `parse_config`. `parse_config` figures out which argument is which and returns them. This is a small step, but it keeps `main` focused.

### Grouping Configuration Values

We can improve `parse_config` further. Currently, it returns a tuple of two string slices, which we immediately unpack. This suggests we need a custom data structure.

We will group `query` and `file_path` into a single struct named `Config` so their relationship is explicit.

**Listing 12-6 (src/main.rs):** *Refactoring `parse_config` to return an instance of a `Config` struct*
```rust
fn main() {
    let args: Vec<String> = env::args().collect();

    let config = parse_config(&args);

    println!("Searching for {}", config.query);
    println!("In file {}", config.file_path);

    let contents = fs::read_to_string(config.file_path)
        .expect("Should have been able to read the file");

    // --snip--
}

struct Config {
    query: String,
    file_path: String,
}

fn parse_config(args: &[String]) -> Config {
    let query = args[1].clone();
    let file_path = args[2].clone();

    Config { query, file_path }
}
```

We defined a `Config` struct with `query` and `file_path` fields containing owned `String` values. Because `args` owns the original strings and only lends them to `parse_config`, `Config` must take ownership by calling `.clone()`.

> ### The Trade-Offs of Using `clone`
>
> Many Rust programmers avoid `clone` because of its runtime cost. In [Chapter 13][ch13], you will learn more efficient methods. However, cloning a few small strings in a startup configuration is completely fine. It is better to write clear, working code first than to hyper-optimize prematurely.

### Creating a Constructor for `Config`

In idiomatic Rust, types that create instances often name their constructor function `new`. Let's change `parse_config` into an associated function on `Config` named `Config::new`.

**Listing 12-7 (src/main.rs):** *Changing `parse_config` into `Config::new`*
```rust
fn main() {
    let args: Vec<String> = env::args().collect();

    let config = Config::new(&args);

    // --snip--
}

// --snip--

impl Config {
    fn new(args: &[String]) -> Config {
        let query = args[1].clone();
        let file_path = args[2].clone();

        Config { query, file_path }
    }
}
```

By placing `new` inside an `impl Config` block, users can call `Config::new(&args)` just like standard library types such as `String::new`.

---

## Fixing the Error Handling

If a user runs our program without arguments, accessing `args[1]` or `args[2]` causes the program to panic with an index out-of-bounds error. Let's make this error message helpful.

### Improving the Error Message

We can check the length of `args` inside `Config::new` before accessing indices.

**Listing 12-8 (src/main.rs):** *Adding a check for the number of arguments*
```rust
    // --snip--
    fn new(args: &[String]) -> Config {
        if args.len() < 3 {
            panic!("not enough arguments");
        }
        // --snip--
```

When we run without enough arguments now, we get `"not enough arguments"`. However, calling `panic!` is intended for programmer errors (bugs) rather than user usage errors. For user errors, returning a `Result` is much better.

<!-- Old headings. Do not remove or links may break. -->

<a id="returning-a-result-from-new-instead-of-calling-panic"></a>

### Returning a `Result` Instead of Calling `panic!`

We will change `Config::new` to `Config::build` and have it return a `Result<Config, &'static str>`. If arguments are missing, it returns an `Err`; otherwise, it returns `Ok(Config)`.

**Listing 12-9 (src/main.rs):** *Returning a `Result` from `Config::build`*
*Note: This example does not compile yet until we update `main` in the next step.*
```rust
impl Config {
    fn build(args: &[String]) -> Result<Config, &'static str> {
        if args.len() < 3 {
            return Err("not enough arguments");
        }

        let query = args[1].clone();
        let file_path = args[2].clone();

        Ok(Config { query, file_path })
    }
}
```

<!-- Old headings. Do not remove or links may break. -->

<a id="calling-confignew-and-handling-errors"></a>

### Calling `Config::build` and Handling Errors

Now we update `main` to handle the `Result` returned by `Config::build` using `unwrap_or_else`. If an error occurs, we print a clean message and exit with a non-zero status code using `process::exit`.

**Listing 12-10 (src/main.rs):** *Exiting with an error code if building a `Config` fails*
```rust
use std::process;

fn main() {
    let args: Vec<String> = env::args().collect();

    let config = Config::build(&args).unwrap_or_else(|err| {
        println!("Problem parsing arguments: {err}");
        process::exit(1);
    });

    // --snip--
```

`unwrap_or_else` unwraps the `Ok` value if successful, or runs our closure if an `Err` occurs, passing the error string into `err`.

---

<!-- Old headings. Do not remove or links may break. -->

<a id="extracting-logic-from-the-main-function"></a>

## Extracting Logic from `main`

Next, we extract the core file-reading logic out of `main` and into a `run` function.

**Listing 12-11 (src/main.rs):** *Extracting a `run` function containing the rest of the program logic*
```rust
fn main() {
    // --snip--

    println!("Searching for {}", config.query);
    println!("In file {}", config.file_path);

    run(config);
}

fn run(config: Config) {
    let contents = fs::read_to_string(config.file_path)
        .expect("Should have been able to read the file");

    println!("With text:\n{contents}");
}

// --snip--
```

<!-- Old headings. Do not remove or links may break. -->

<a id="returning-errors-from-the-run-function"></a>

### Returning Errors from `run`

Just like `Config::build`, the `run` function should return a `Result` instead of calling `expect`. We use `Box<dyn Error>` as the error type to handle different kinds of errors flexibly.

**Listing 12-12 (src/main.rs):** *Changing the `run` function to return `Result`*
```rust
use std::error::Error;

// --snip--

fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;

    println!("With text:\n{contents}");

    Ok(())
}
```

The `?` operator returns any file-reading error to the caller instead of panicking. On success, `run` returns `Ok(())`.

### Handling Errors Returned from `run` in `main`

In `main`, we check the `Result` of `run` using `if let` and exit gracefully if an error occurs.

Filename: `src/main.rs`
```rust
fn main() {
    // --snip--

    println!("Searching for {}", config.query);
    println!("In file {}", config.file_path);

    if let Err(e) = run(config) {
        println!("Application error: {e}");
        process::exit(1);
    }
}
```

---

## Splitting Code into a Library Crate

To make our code modular and testable, we move text-searching logic into a new library crate file: `src/lib.rs`.

First, we define the `search` function signature in `src/lib.rs`.

**Listing 12-13 (src/lib.rs):** *Defining the `search` function in `src/lib.rs`*
*Note: This example does not compile yet.*
```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    unimplemented!();
}
```

Next, we bring `search` into `src/main.rs` and call it inside `run`.

**Listing 12-14 (src/main.rs):** *Using the `minigrep` library crate’s `search` function in `src/main.rs`*
```rust
// --snip--
use minigrep::search;

fn main() {
    // --snip--
}

// --snip--

fn run(config: Config) -> Result<(), Box<dyn Error>> {
    let contents = fs::read_to_string(config.file_path)?;

    for line in search(&config.query, &contents) {
        println!("{line}");
    }

    Ok(())
}
```

Our code is now cleanly refactored! `main.rs` handles startup and error reporting, while `lib.rs` handles core logic, argument building, and searching. We are now ready to write automated tests for our code.

[ch13]: ch13-00-functional-features.html
[ch9-custom-types]: ch09-03-to-panic-or-not-to-panic.html#creating-custom-types-for-validation
[ch9-error-guidelines]: ch09-03-to-panic-or-not-to-panic.html#guidelines-for-error-handling
[ch9-result]: ch09-02-recoverable-errors-with-result.html
[ch18]: ch18-00-oop.html
[ch9-question-mark]: ch09-02-recoverable-errors-with-result.html#a-shortcut-for-propagating-errors-the--operator
