# Functions

> **In this page:**
> - How to define and call custom functions in Rust using the `fn` keyword.
> - Passing inputs (parameters) with explicit types into functions.
> - The difference between statements (actions that do not return values) and expressions (code that evaluates to a value).

Functions are very common in Rust code. You have already seen one of the most important functions: the `main` function. It is the entry point for many programs. You have also seen the `fn` keyword, which lets you declare new functions.

Rust uses *snake case* as the standard style for function and variable names. In snake case, all letters are lowercase, and underscores separate words. 

Here is a program with an example function definition:

**Listing 3-1 (src/main.rs):** *Declaring and calling a function*
```rust
fn main() {
    println!("Hello, world!");

    another_function();
}

fn another_function() {
    println!("Another function.");
}
```

We define a function in Rust by writing `fn`, followed by the function name, and a set of parentheses `()`. The curly brackets `{}` tell the compiler where the function body starts and ends.

We can call any function we have defined by using its name followed by parentheses. Because `another_function` is defined in the program, we can call it from inside `main`. 

Notice that we defined `another_function` *after* the `main` function in the source code. We could also have defined it before `main`. Rust does not care where you define your functions. It only requires that they are defined somewhere in a scope that the caller can see.

Let us start a new binary project named *functions* to try this out. Place the `another_function` code in *src/main.rs* and run it. You should see this output:

```console
$ cargo run
   Compiling functions v0.1.0 (file:///projects/functions)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.28s
     Running `target/debug/functions`
Hello, world!
Another function.
```

The lines run in the exact order they appear inside `main`. First, "Hello, world!" prints. Then, `another_function` runs and prints its message.

## Parameters

We can define functions to accept *parameters*. Parameters are special variables that are part of a function’s signature. When a function has parameters, you can give it specific values for those parameters. 

Technically, these specific values are called *arguments*. However, in everyday conversation, people often use *parameter* and *argument* to mean either the variables in the definition or the values passed in during a call.

Here is a version of `another_function` that includes a parameter:

**Listing 3-2 (src/main.rs):** *A function with a single parameter*
```rust
fn main() {
    another_function(5);
}

fn another_function(x: i32) {
    println!("The value of x is: {x}");
}
```

Try running this program. You should get this output:

```console
$ cargo run
   Compiling functions v0.1.0 (file:///projects/functions)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 1.21s
     Running `target/debug/functions`
The value of x is: 5
```

The declaration of `another_function` has one parameter named `x`. The type of `x` is specified as `i32` (a 32-bit integer). 

When we pass `5` into `another_function`, the `println!` macro prints `5` inside the message.

In Rust function signatures, you **must** declare the type of each parameter. This is a deliberate design choice:
- Requiring type annotations in function definitions means the compiler almost never needs them elsewhere in your code to figure out types.
- The compiler can also provide much more helpful error messages when it knows what types a function expects.

When a function has multiple parameters, separate them with commas:

**Listing 3-3 (src/main.rs):** *A function with multiple parameters*
```rust
fn main() {
    print_labeled_measurement(5, 'h');
}

fn print_labeled_measurement(value: i32, unit_label: char) {
    println!("The measurement is: {value}{unit_label}");
}
```

This example creates a function named `print_labeled_measurement` with two parameters:
1. `value`, which is an `i32`.
2. `unit_label`, which is a `char`.

Replace the code in your *src/main.rs* file with this example and run it using `cargo run`:

```console
$ cargo run
   Compiling functions v0.1.0 (file:///projects/functions)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.31s
     Running `target/debug/functions`
The measurement is: 5h
```

Because we called the function with `5` for `value` and `'h'` for `unit_label`, the program prints both values together.

## Statements and Expressions

Function bodies consist of a series of statements, optionally ending with an expression. 

Rust is an *expression-based language*, which makes this distinction very important to understand. Let's look at the definitions:
- **Statements** are instructions that perform some action and do **not** return a value.
- **Expressions** evaluate to a resulting value.

### Statements

Creating a variable and assigning a value to it with the `let` keyword is a statement. For example, `let y = 6;` is a statement.

**Listing 3-4 (src/main.rs):** *A main function containing a statement*
```rust
fn main() {
    let y = 6;
}
```

Function definitions are also statements. 

Because statements do not return values, you cannot assign a `let` statement to another variable. If you try, you will get an error.

*Note: This example does not compile yet.*
```rust
fn main() {
    let x = (let y = 6);
}
```

When you run this program, Rust gives you an error:

```console
$ cargo run
   Compiling functions v0.1.0 (file:///projects/functions)
error: expected expression, found `let` statement
 --> src/main.rs:2:14
  |
2 |     let x = (let y = 6);
  |              ^^^
  |
  = note: only supported directly in conditions of `if` and `while` expressions
```

The `let y = 6` statement does not return a value, so `x` has nothing to bind to. This is different from languages like C or Ruby, where assignment returns the assigned value (allowing `x = y = 6`). Rust does not allow this.

### Expressions

Expressions evaluate to a value. They make up most of the rest of the code you will write in Rust.

For example, `5 + 6` is an expression that evaluates to `11`. 

Expressions can be part of statements. In the statement `let y = 6;`, the number `6` is an expression that evaluates to `6`. Calling a function is an expression. Calling a macro is an expression. 

Even a new scope block created with curly brackets is an expression:

**Listing 3-5 (src/main.rs):** *A block inside an expression*
```rust
fn main() {
    let y = {
        let x = 3;
        x + 1
    };

    println!("The value of y is: {y}");
}
```

This block:
```rust
{
    let x = 3;
    x + 1
}
```
evaluates to `4`. That value is bound to `y` in the `let` statement. 

Notice that the line `x + 1` **does not** end with a semicolon. **Expressions do not include ending semicolons.** If you add a semicolon to the end of an expression, you turn it into a statement, and it will no longer return a value.

## Functions with Return Values

Functions can return values to the code that calls them. We do not name return values, but we must declare their type after an arrow (`->`).

In Rust, a function's return value is the value of the final expression in its body. You can also return early by using the `return` keyword and specifying a value, but most functions return the last expression implicitly.

Here is an example of a function that returns a value:

**Listing 3-6 (src/main.rs):** *A function that returns a value*
```rust
fn five() -> i32 {
    5
}

fn main() {
    let x = five();

    println!("The value of x is: {x}");
}
```

There are no function calls, macros, or even `let` statements in the `five` function—just the number `5` by itself. This is a valid Rust function. 

The function's return type is specified as `-> i32`. Try running this code:

```console
$ cargo run
   Compiling functions v0.1.0 (file:///projects/functions)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.30s
     Running `target/debug/functions`
The value of x is: 5
```

The `5` inside `five` is the return value. Because `five` returns `5`, the line `let x = five();` does the exact same thing as `let x = 5;`.

Let's look at another example:

**Listing 3-7 (src/main.rs):** *Using a function return value with an expression*
```rust
fn main() {
    let x = plus_one(5);

    println!("The value of x is: {x}");
}

fn plus_one(x: i32) -> i32 {
    x + 1
}
```

Running this code prints `The value of x is: 6`. 

What happens if we place a semicolon at the end of `x + 1`, turning it from an expression into a statement?

*Note: This example does not compile yet.*
```rust
fn main() {
    let x = plus_one(5);

    println!("The value of x is: {x}");
}

fn plus_one(x: i32) -> i32 {
    x + 1;
}
```

Compiling this code produces an error:

```console
$ cargo run
   Compiling functions v0.1.0 (file:///projects/functions)
error[E0308]: mismatched types
 --> src/main.rs:7:24
  |
7 | fn plus_one(x: i32) -> i32 {
  |    --------            ^^^ expected `i32`, found `()`
  |    |
  |    implicitly returns `()` as its body has no tail or `return` expression
8 |     x + 1;
  |          - help: remove this semicolon to return this value
```

The main error message (`mismatched types`) points out the issue. The function signature says `plus_one` will return an `i32`. However, statements do not evaluate to a value—they evaluate to `()`, which is known as the *unit type*. 

Because a statement returns nothing, it contradicts the function definition. Rust helpfully suggests removing the semicolon to fix the error and return the value correctly.
