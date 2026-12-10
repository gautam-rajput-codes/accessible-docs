# Programming a Guessing Game

> **In this page:**
> - Build a complete guessing game project to learn fundamental Rust concepts.
> - Use Cargo to create projects and add external dependencies like the `rand` crate.
> - Handle user input, errors using `Result`, loops, and pattern matching (`match`).

Let’s jump into Rust by working through a hands-on project together! This chapter introduces you to common Rust concepts by using them in a real program. 

You will learn about:
- `let` statements
- `match` expressions
- Methods and associated functions
- External crates

In later chapters, we will explore these ideas in more detail. In this chapter, you will focus on practicing the fundamentals.

We will build a classic beginner programming problem: a guessing game. Here is how it works:
1. The program generates a random integer between 1 and 100.
2. The program asks the player to enter a guess.
3. The program states if the guess is too low or too high.
4. If the guess is correct, the game prints a winning message and exits.

## Setting Up a New Project

To set up a new project, go to the _projects_ directory you created in Chapter 1. Then create a new project using Cargo with these commands:

```console
$ cargo new guessing_game
$ cd guessing_game
```

The first command, `cargo new`, takes your project name (`guessing_game`) as its first argument. The second command changes your directory into the new project folder.

Next, look at the generated Cargo configuration file:

*Filename: Cargo.toml*

```toml
[package]
name = "guessing_game"
version = "0.1.0"
edition = "2024"

[dependencies]
```

As you saw in Chapter 1, `cargo new` generates a “Hello, world!” program for you. Check out the main source file:

*Filename: src/main.rs*

```rust
fn main() {
    println!("Hello, world!");
}
```

Now compile and run this program in one step using the `cargo run` command:

```console
$ cargo run
   Compiling guessing_game v0.1.0 (file:///projects/guessing_game)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.08s
     Running `target/debug/guessing_game`
Hello, world!
```

The `cargo run` command is very useful when you need to quickly test code changes during development. 

Reopen `src/main.rs`. You will write all your new game code in this file.

## Processing a Guess

The first part of our game asks for user input, processes that input, and checks that it is valid. 

Enter the code in Listing 2-1 into your `src/main.rs` file.

**Listing 2-1 (src/main.rs):** *Code that gets a guess from the user and prints it*

```rust
use std::io;

fn main() {
    println!("Guess the number!");

    println!("Please input your guess.");

    let mut guess = String::new();

    io::stdin()
        .read_line(&mut guess)
        .expect("Failed to read line");

    println!("You guessed: {guess}");
}
```

This code has many new concepts. Let us go through it line by line.

To accept user input and print results, we need to bring the `io` (input/output) library into scope. The `io` library comes from the standard library, called `std`:

```rust
use std::io;
```

By default, Rust brings a specific set of standard library items into every program. This set is called the _prelude_. 

If a type or function you want to use is not in the prelude, you must bring it into scope explicitly using a `use` statement. Importing `std::io` gives you features like handling user input.

As you saw in Chapter 1, the `main` function is the entry point of every Rust program:

```rust
fn main() {
```

- The `fn` keyword declares a new function.
- The parentheses `()` indicate zero parameters.
- The opening curly bracket `{` starts the function body.

The `println!` macro prints text to the screen:

```rust
    println!("Guess the number!");

    println!("Please input your guess.");
```

This code prints welcoming instructions and asks the player for their guess.

### Storing Values with Variables

Next, we create a variable to store the user's guess:

```rust
    let mut guess = String::new();
```

This short line does a lot of work! We use the `let` keyword to create a variable. For example:

```rust
let apples = 5;
```

This creates a variable named `apples` and binds it to the value `5`. 

In Rust, variables are **immutable** by default. Once a variable has a value, that value cannot change. We will discuss this in the [“Variables and Mutability”][variables-and-mutability] section of Chapter 3. 

To make a variable mutable (changeable), add `mut` before its name:

```rust
let apples = 5; // immutable
let mut bananas = 5; // mutable
```

> Note: The `//` syntax starts a comment. Rust ignores everything in a comment until the end of the line. We will cover comments in [Chapter 3][comments].

Returning to our game code, `let mut guess` creates a mutable variable named `guess`. 

The equal sign `=` tells Rust we want to bind a value to our variable. On the right side of the `=` is `String::new()`, which creates a new, empty instance of a `String`. 

A `String` is a growable, UTF-8 encoded text type provided by the standard library.

The `::` syntax in `String::new` indicates that `new` is an **associated function** of the `String` type. An associated function is implemented on a type itself (here, `String`). Many types have a `new` function because it is a common convention for creating a new value.

In summary, `let mut guess = String::new();` creates a mutable variable linked to a new, empty string.

### Receiving User Input

Earlier, we imported the input/output library with `use std::io;`. Now we call the `stdin` function from the `io` module:

```rust
    io::stdin()
        .read_line(&mut guess)
```

If we had not written `use std::io;`, we could still call this function by writing `std::io::stdin`. 

The `stdin` function returns an instance of `std::io::Stdin`, which represents a handle to your terminal's standard input.

Next, `.read_line(&mut guess)` calls the `read_line` method on our standard input handle. This gets input from the user. 

We pass `&mut guess` as an argument to tell `read_line` which string to store the input inside. 

- `read_line` appends whatever the user types into the string without overwriting existing text.
- The string argument must be mutable (`&mut`) so the method can modify its contents.

The `&` symbol indicates that the argument is a **reference**. References let multiple parts of your code access data without copying it into memory multiple times. 

References are safe and easy to use in Rust. Like variables, references are immutable by default, which is why we must write `&mut guess` instead of `&guess`. Chapter 4 covers references in detail.

### Handling Potential Failure with `Result`

We are still working on the same logical line of code. The final part calls the `expect` method:

```rust
        .expect("Failed to read line");
```

We could write this all on one line:

```rust
io::stdin().read_line(&mut guess).expect("Failed to read line");
```

However, a single long line is hard to read. Breaking method calls across multiple lines using `.method_name()` makes code much cleaner.

Let us examine what `expect` does. 

The `read_line` method puts the user's input into our string, but it also returns a value of type `Result`. 

`Result` is an **enumeration** (also called an **enum**). An enum can be in one of several possible states, called **variants**. Chapter 6 covers enums in depth.

The `Result` enum has two variants: `Ok` and `Err`.
- `Ok` means the operation succeeded and holds the successful result value.
- `Err` means the operation failed and holds information about why it failed.

Instances of `Result` have methods defined on them, including the `expect` method.
- If the `Result` is an `Err` variant, `expect` causes the program to crash and display the error message you passed as its argument. (This usually happens due to underlying operating system errors).
- If the `Result` is an `Ok` variant, `expect` extracts the inner value held by `Ok` and returns it to you. In this case, that value is the number of bytes in the user's input.

If you omit `expect`, your code will compile, but Rust will give you a compiler warning:

```console
$ cargo build
   Compiling guessing_game v0.1.0 (file:///projects/guessing_game)
warning: unused `Result` that must be used
  --> src/main.rs:10:5
   |
10 |     io::stdin().read_line(&mut guess);
   |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
   |
   = note: this `Result` may be an `Err` variant, which should be handled
   = note: `#[warn(unused_must_use)]` (part of `#[warn(unused)]`) on by default
help: use `let _ = ...` to ignore the resulting value
   |
10 |     let _ = io::stdin().read_line(&mut guess);
   |     +++++++

warning: `guessing_game` (bin "guessing_game") generated 1 warning
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.59s
```

Rust warns you that you did not handle a possible error. To fix this warning properly, you should write error-handling code. 

Because we want our program to crash when a read error occurs, we use `expect`. Chapter 9 explains how to recover from errors properly.

### Printing Values with `println!` Placeholders

The last line in our initial code prints the user's guess:

```rust
    println!("You guessed: {guess}");
```

The curly brackets `{}` act as a placeholder. When printing a variable, you can put the variable name directly inside the curly brackets. 

When printing the result of an expression, you put empty curly brackets `{}` in the format string and list the expressions in order after a comma:

```rust
let x = 5;
let y = 10;

println!("x = {x} and y + 2 = {}", y + 2);
```

This prints `x = 5 and y + 2 = 12`.

### Testing the First Part

Let us test our progress so far by running `cargo run`:

```console
$ cargo run
   Compiling guessing_game v0.1.0 (file:///projects/guessing_game)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 6.44s
     Running `target/debug/guessing_game`
Guess the number!
Please input your guess.
6
You guessed: 6
```

The first part of our game is complete: we successfully read keyboard input and print it back out.

## Generating a Secret Number

Next, we need to generate a secret random number for the player to guess. To make the game fun, the number must be different every time. 

We will use a random number between 1 and 100. While Rust's standard library does not include random number generation yet, the Rust team provides an official [`rand` crate][randcrate] for this purpose.

### Increasing Functionality with a Crate

A **crate** is a collection of Rust source code files. 
- A **binary crate** is an executable program (like our guessing game).
- A **library crate** contains code meant to be used in other programs and cannot run on its own.

Cargo makes it easy to manage external crates. Before we can use `rand`, we must add it as a dependency in our _Cargo.toml_ file. 

Open _Cargo.toml_ and add the following line under the `[dependencies]` section:

*Filename: Cargo.toml*

```toml
[dependencies]
rand = "0.10.1"
```

In _Cargo.toml_, every section continues until a new header starts. Under `[dependencies]`, you tell Cargo which external libraries your project needs and what versions you require.

We specified version `"0.10.1"`. Cargo uses **Semantic Versioning** (or **SemVer**). The specifier `"0.10.1"` is shorthand for `^0.10.1`, meaning any version that is at least `0.10.1` but lower than `0.11.0`. 

This ensures you get bug fixes while remaining compatible with our tutorial code.

Now build the project without changing any code yet:

**Listing 2-2:** *The output from running `cargo build` after adding the `rand` crate as a dependency*

```console
$ cargo build
    Updating crates.io index
     Locking 8 packages to latest Rust 1.96.0 compatible versions
   Downloaded rand_core v0.10.1
   Downloaded chacha20 v0.10.1
   Downloaded rand v0.10.1
   Downloaded 3 crates (162.9KiB) in 0.59s
   Compiling libc v0.2.186
   Compiling rand_core v0.10.1
   Compiling getrandom v0.4.3
   Compiling cfg-if v1.0.4
   Compiling chacha20 v0.10.1
   Compiling rand v0.10.1
   Compiling guessing_game v0.1.0 (file:///projects/guessing_game)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 2.03s
```

Your version numbers may vary slightly depending on updates, but thanks to SemVer they will remain compatible.

When you add a dependency, Cargo fetches the latest versions from the **registry** on [Crates.io][cratesio], where people share open-source Rust projects. 

Cargo downloads `rand` and any other crates `rand` depends on, compiles them, and then compiles your project.

If you run `cargo build` again immediately without making changes, Cargo outputs only the finished line because it knows dependencies are already downloaded and compiled.

#### Ensuring Reproducible Builds

Cargo uses a file called _Cargo.lock_ to ensure your project builds the exact same way every time you or someone else builds it. 

The first time you build, Cargo calculates compatible dependency versions and writes them to _Cargo.lock_. Future builds use this lock file automatically so your project stays at tested dependency versions until you explicitly upgrade.

#### Updating a Crate to Get a New Version

When you want to update a dependency, Cargo provides the `update` command. This ignores _Cargo.lock_, checks for newer versions matching your _Cargo.toml_ rules, and updates the lock file.

For more details on Cargo, see Chapter 14.

### Generating a Random Number

Let us update `src/main.rs` to generate and print a secret random number, as shown in Listing 2-3.

**Listing 2-3 (src/main.rs):** *Adding code to generate a random number*

```rust
use std::io;

use rand::prelude::*;

fn main() {
    println!("Guess the number!");

    let secret_number = rand::rng().random_range(1..=100);

    println!("The secret number is: {secret_number}");

    println!("Please input your guess.");

    let mut guess = String::new();

    io::stdin()
        .read_line(&mut guess)
        .expect("Failed to read line");

    println!("You guessed: {guess}");
}
```

First, we add `use rand::prelude::*;` to bring common `rand` features into scope.

Next, we call `rand::rng()` to get a local random number generator seeded by the operating system. Then we call `random_range(1..=100)` to generate a number between 1 and 100 inclusive.

> Note: You can view local documentation for all your dependencies by running `cargo doc --open` in your terminal.

We also temporarily print the secret number to make testing easier. We will remove this print statement before finishing the game.

Run the program a few times:

```console
$ cargo run
   Compiling guessing_game v0.1.0 (file:///projects/guessing_game)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.02s
     Running `target/debug/guessing_game`
Guess the number!
The secret number is: 7
Please input your guess.
4
You guessed: 4
```

## Comparing the Guess to the Secret Number

Now we have user input and a secret random number. Let us compare them. 

*Note: This example does not compile yet.*

**Listing 2-4 (src/main.rs):** *Handling the possible return values of comparing two numbers*

```rust
use std::cmp::Ordering;
use std::io;

use rand::prelude::*;

fn main() {
    // --snip--

    println!("You guessed: {guess}");

    match guess.cmp(&secret_number) {
        Ordering::Less => println!("Too small!"),
        Ordering::Greater => println!("Too big!"),
        Ordering::Equal => println!("You win!"),
    }
}
```

First, we bring `std::cmp::Ordering` into scope. `Ordering` is an enum with three variants: `Less`, `Greater`, and `Equal`.

Next, we use the `cmp` method to compare `guess` to `secret_number`. It returns an `Ordering` variant. 

We feed that result into a `match` expression. A `match` expression consists of **arms**. Each arm has a **pattern** to match against and code to run if the value matches. 

If we try to compile this code right now, Rust returns a **mismatched types** error:

```console
$ cargo build
   Compiling libc v0.2.186
   Compiling getrandom v0.4.3
   Compiling rand_core v0.10.1
   Compiling cfg-if v1.0.0
   Compiling chacha20 v0.10.1
   Compiling rand v0.10.1
   Compiling guessing_game v0.1.0 (file:///projects/guessing_game)
error[E0308]: mismatched types
  --> src/main.rs:23:21
   |
23 |     match guess.cmp(&secret_number) {
   |                 --- ^^^^^^^^^^^^^^ expected `&String`, found `&{integer}`
   |                 |
   |                 arguments to this method are incorrect
...
```

Why does this happen? Rust has a strong, static type system. 
- `guess` is currently a `String`.
- `secret_number` is a number type (defaulting to `i32`).

Rust cannot compare a string directly to a number. We need to convert our `String` input into a number type. 

Add this line to `main`:

*Filename: src/main.rs*

```rust
    // --snip--

    let mut guess = String::new();

    io::stdin()
        .read_line(&mut guess)
        .expect("Failed to read line");

    let guess: u32 = guess.trim().parse().expect("Please type a number!");

    println!("You guessed: {guess}");

    match guess.cmp(&secret_number) {
        Ordering::Less => println!("Too small!"),
        Ordering::Greater => println!("Too big!"),
        Ordering::Equal => println!("You win!"),
    }
```

The conversion line is:

```rust
let guess: u32 = guess.trim().parse().expect("Please type a number!");
```

This introduces **shadowing**. Shadowing lets us reuse the variable name `guess` instead of creating two separate variables like `guess_str` and `guess_num`. It is commonly used when converting values from one type to another.

What this line does step by step:
1. `guess.trim()` removes any leading or trailing whitespace (including the newline `\n` or `\r\n` added when you press <kbd>Enter</kbd>).
2. `.parse()` parses the string into another type.
3. `let guess: u32` tells Rust we want a `u32` (unsigned 32-bit integer) number type.
4. Because `guess` is now a `u32`, Rust infers that `secret_number` must also be a `u32`.
5. `.expect("Please type a number!")` handles potential parsing errors if the user types non-numeric characters.

Let us test the program now:

```console
$ cargo run
   Compiling guessing_game v0.1.0 (file:///projects/guessing_game)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.26s
     Running `target/debug/guessing_game`
Guess the number!
The secret number is: 58
Please input your guess.
  76
You guessed: 76
Too big!
```

## Allowing Multiple Guesses with Looping

The `loop` keyword creates an infinite loop. We can add a loop to give the user multiple tries:

*Filename: src/main.rs*

```rust
    // --snip--

    println!("The secret number is: {secret_number}");

    loop {
        println!("Please input your guess.");

        // --snip--

        match guess.cmp(&secret_number) {
            Ordering::Less => println!("Too small!"),
            Ordering::Greater => println!("Too big!"),
            Ordering::Equal => println!("You win!"),
        }
    }
}
```

Now the program asks for guesses repeatedly. However, this introduces a new problem: the user cannot easily quit except by entering non-number text (which crashes the program) or pressing <kbd>Ctrl</kbd>+<kbd>C</kbd>.

### Quitting After a Correct Guess

Let us add a `break` statement when the user wins so the game exits correctly:

*Filename: src/main.rs*

```rust
        // --snip--

        match guess.cmp(&secret_number) {
            Ordering::Less => println!("Too small!"),
            Ordering::Greater => println!("Too big!"),
            Ordering::Equal => {
                println!("You win!");
                break;
            }
        }
    }
}
```

### Handling Invalid Input

Instead of crashing when the user types a non-number, let us make the game ignore invalid input and ask for another guess. 

We can change how we handle the `parse` result in Listing 2-5.

**Listing 2-5 (src/main.rs):** *Ignoring a non-number guess and asking for another guess instead of crashing the program*

```rust
        // --snip--

        io::stdin()
            .read_line(&mut guess)
            .expect("Failed to read line");

        let guess: u32 = match guess.trim().parse() {
            Ok(num) => num,
            Err(_) => continue,
        };

        println!("You guessed: {guess}");

        // --snip--
```

We replace `expect` with a `match` expression:
- If `parse` succeeds, it returns `Ok(num)`, and `match` returns the number `num`.
- If `parse` fails, it returns `Err`, which matches our catch-all `Err(_)` pattern. The `continue` statement tells the program to skip to the next loop iteration and ask for another guess.

Let us test the final game behavior:

```console
$ cargo run
   Compiling guessing_game v0.1.0 (file:///projects/guessing_game)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.13s
     Running `target/debug/guessing_game`
Guess the number!
The secret number is: 61
Please input your guess.
10
You guessed: 10
Too small!
Please input your guess.
foo
Please input your guess.
61
You guessed: 61
You win!
```

Finally, remove the debugging `println!` statement that prints the secret number. 

**Listing 2-6 (src/main.rs):** *Complete guessing game code*

```rust
use std::cmp::Ordering;
use std::io;

use rand::prelude::*;

fn main() {
    println!("Guess the number!");

    let secret_number = rand::rng().random_range(1..=100);

    loop {
        println!("Please input your guess.");

        let mut guess = String::new();

        io::stdin()
            .read_line(&mut guess)
            .expect("Failed to read line");

        let guess: u32 = match guess.trim().parse() {
            Ok(num) => num,
            Err(_) => continue,
        };

        println!("You guessed: {guess}");

        match guess.cmp(&secret_number) {
            Ordering::Less => println!("Too small!"),
            Ordering::Greater => println!("Too big!"),
            Ordering::Equal => {
                println!("You win!");
                break;
            }
        }
    }
}
```

Congratulations! You have successfully built the guessing game in Rust.

## Summary

This project introduced you to many important Rust concepts:
- `let` variables
- `match` expressions
- Functions and associated methods
- External crates and Cargo dependencies
- Error handling with `Result` and `expect`
- Loops and shadowing

In the following chapters, we will explore each of these topics in greater detail.

[prelude]: ../std/prelude/index.html
[variables-and-mutability]: ch03-01-variables-and-mutability.html#variables-and-mutability
[comments]: ch03-04-comments.html
[string]: ../std/string/struct.String.html
[iostdin]: ../std/io/struct.Stdin.html
[read_line]: ../std/io/struct.Stdin.html#method.read_line
[result]: ../std/result/enum.Result.html
[enums]: ch06-00-enums.html
[expect]: ../std/result/enum.Result.html#method.expect
[recover]: ch09-02-recoverable-errors-with-result.html
[randcrate]: https://crates.io/crates/rand
[semver]: http://semver.org
[cratesio]: https://crates.io/
[doccargo]: https://doc.rust-lang.org/cargo/
[doccratesio]: https://doc.rust-lang.org/cargo/reference/publishing.html
[match]: ch06-02-match.html
[shadowing]: ch03-01-variables-and-mutability.html#shadowing
[parse]: ../std/primitive.str.html#method.parse
[integers]: ch03-02-data-types.html#integer-types
