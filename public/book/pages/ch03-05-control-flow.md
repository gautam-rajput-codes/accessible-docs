# Control Flow

> **In this page:**
> - How to use `if` expressions to run code conditionally.
> - How to use `loop`, `while`, and `for` loops to repeat code.
> - How to control loops using `break`, `continue`, and loop labels.

The ability to run code based on a condition (`true` or `false`) and repeat code are basic building blocks in programming. In Rust, you control execution flow using `if` expressions and loops.

---

## `if` Expressions

An `if` expression lets you branch your code based on conditions. You provide a condition. If the condition is true, Rust runs the first block of code. If it is false, Rust skips that block.

To explore `if` expressions, create a new project named `branches`. In your `src/main.rs` file, write:

**Listing 3-1 (src/main.rs):** *Using an `if` expression with an `else` block*
```rust
fn main() {
    let number = 3;

    if number < 5 {
        println!("condition was true");
    } else {
        println!("condition was false");
    }
}
```

Every `if` expression starts with the keyword `if`, followed by a condition. Here, the condition checks if `number` is less than 5. 

If the condition is `true`, Rust runs the code block inside the curly brackets immediately after. These code blocks are sometimes called *arms*.

You can also include an `else` expression. If the condition evaluates to `false`, Rust runs the code inside the `else` block instead. If you omit the `else` block and the condition is `false`, the program simply skips the `if` block.

When you run this code, you get:

```console
$ cargo run
   Compiling branches v0.1.0 (file:///projects/branches)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.31s
     Running `target/debug/branches`
condition was true
```

If you change `number` to `7`:

**Filename: src/main.rs**
```rust
    let number = 7;
```
*(Note: This code snippet represents changing the value in the file.)*

Running the program again prints:

```console
$ cargo run
   Compiling branches v0.1.0 (file:///projects/branches)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.31s
     Running `target/debug/branches`
condition was false
```

### Conditions Must Be Booleans

In Rust, the condition **must** be a Boolean (`bool`). If it is not a boolean, Rust gives an error. For example, trying to use a number directly as a condition:

**Filename: src/main.rs**
*Note: This example does not compile yet.*
```rust
fn main() {
    let number = 3;

    if number {
        println!("number was three");
    }
}
```

Rust throws an error because it expected a `bool` but found an integer:

```console
$ cargo run
   Compiling branches v0.1.0 (file:///projects/branches)
error[E0308]: mismatched types
 --> src/main.rs:4:8
  |
4 |     if number {
  |        ^^^^^^ expected `bool`, found integer

For more information about this error, try `rustc --explain E0308`.
error: could not compile `branches` (bin "branches") due to 1 previous error
```

Unlike Ruby or JavaScript, Rust does not automatically convert non-Boolean types into booleans. You must always be explicit. If you want to check if a number is not zero, write:

**Filename: src/main.rs**
```rust
fn main() {
    let number = 3;

    if number != 0 {
        println!("number was something other than zero");
    }
}
```

### Handling Multiple Conditions with `else if`

You can test multiple conditions by combining `if` and `else` into an `else if` expression:

**Filename: src/main.rs**
```rust
fn main() {
    let number = 6;

    if number % 4 == 0 {
        println!("number is divisible by 4");
    } else if number % 3 == 0 {
        println!("number is divisible by 3");
    } else if number % 2 == 0 {
        println!("number is divisible by 2");
    } else {
        println!("number is not divisible by 4, 3, or 2");
    }
}
```

When this program runs, it checks each condition in order and runs the first block where the condition is `true`. Even though 6 is divisible by 2, the program stops after finding the first true condition (`number % 3 == 0`). It prints:

```console
$ cargo run
   Compiling branches v0.1.0 (file:///projects/branches)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.31s
     Running `target/debug/branches`
number is divisible by 3
```

Using too many `else if` expressions can clutter your code. For complex branching, Chapter 6 covers the `match` construct.

### Using `if` in a `let` Statement

Because `if` is an expression, you can use it on the right side of a `let` statement to assign a value to a variable:

**Listing 3-2 (src/main.rs):** *Assigning the result of an `if` expression to a variable*
```rust
fn main() {
    let condition = true;
    let number = if condition { 5 } else { 6 };

    println!("The value of number is: {number}");
}
```

Running this code prints:

```console
$ cargo run
   Compiling branches v0.1.0 (file:///projects/branches)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.30s
     Running `target/debug/branches`
The value of number is: 5
```

Remember that code blocks evaluate to their last expression. The `if` and `else` arms must return values of the **same type**. If the types do not match, compilation fails:

**Filename: src/main.rs**
*Note: This example does not compile yet.*
```rust
fn main() {
    let condition = true;

    let number = if condition { 5 } else { "six" };

    println!("The value of number is: {number}");
}
```

Rust requires variables to have a single known type at compile time, resulting in this error:

```console
$ cargo run
   Compiling branches v0.1.0 (file:///projects/branches)
error[E0308]: `if` and `else` have incompatible types
 --> src/main.rs:4:44
  |
4 |     let number = if condition { 5 } else { "six" };
  |                                 -          ^^^^^ expected integer, found `&str`
  |                                 |
  |                                 expected because of this

For more information about this error, try `rustc --explain E0308`.
error: could not compile `branches` (bin "branches") due to 1 previous error
```

---

## Repetition with Loops

Rust provides three kinds of loops to run code multiple times: `loop`, `while`, and `for`.

### Repeating Code with `loop`

The `loop` keyword tells Rust to run a block of code over and over forever, until you explicitly tell it to stop.

Create a new project named `loops` and write this in `src/main.rs`:

**Filename: src/main.rs**
*Note: This example runs forever until interrupted.*
```rust
fn main() {
    loop {
        println!("again!");
    }
}
```

When you run this program, it prints `again!` continuously. You can stop it in your terminal by pressing <kbd>ctrl</kbd>-<kbd>C</kbd>:

```console
$ cargo run
   Compiling loops v0.1.0 (file:///projects/loops)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.08s
     Running `target/debug/loops`
again!
again!
again!
again!
^Cagain!
```

You can use the `break` keyword inside a loop to stop it programmatically, and `continue` to skip the rest of the current iteration and jump to the next one.

#### Returning Values from Loops

You can return a value out of a loop by placing the value after the `break` keyword:

**Filename: src/main.rs**
```rust
fn main() {
    let mut counter = 0;

    let result = loop {
        counter += 1;

        if counter == 10 {
            break counter * 2;
        }
    };

    println!("The result is {result}");
}
```

Here, when `counter` reaches 10, `break counter * 2;` stops the loop and returns `20` into the `result` variable.

#### Disambiguating with Loop Labels

When you have loops inside loops, `break` and `continue` apply to the innermost loop. To target an outer loop, you can assign a **loop label** (starting with a single quote) to the loop:

**Filename: src/main.rs**
```rust
fn main() {
    let mut count = 0;
    'counting_up: loop {
        println!("count = {count}");
        let mut remaining = 10;

        loop {
            println!("remaining = {remaining}");
            if remaining == 9 {
                break;
            }
            if count == 2 {
                break 'counting_up;
            }
            remaining -= 1;
        }

        count += 1;
    }
    println!("End count = {count}");
}
```

The `break 'counting_up;` statement exits the outer loop instead of just the inner loop. Running this prints:

```console
$ cargo run
   Compiling loops v0.1.0 (file:///projects/loops)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.58s
     Running `target/debug/loops`
count = 0
remaining = 10
remaining = 9
count = 1
remaining = 10
remaining = 9
count = 2
remaining = 10
End count = 2
```

### Conditional Loops with `while`

A `while` loop runs code as long as a condition evaluates to `true`. When the condition becomes `false`, the loop stops.

**Listing 3-3 (src/main.rs):** *Using a `while` loop to run code while a condition evaluates to `true`*
```rust
fn main() {
    let mut number = 3;

    while number != 0 {
        println!("{number}!");

        number -= 1;
    }

    println!("LIFTOFF!!!");
}
```

This construct is cleaner than nesting `loop`, `if`, and `break` statements manually.

### Looping Through a Collection with `for`

You can use a `while` loop to iterate over an array by index:

**Listing 3-4 (src/main.rs):** *Looping through each element of a collection using a `while` loop*
```rust
fn main() {
    let a = [10, 20, 30, 40, 50];
    let mut index = 0;

    while index < 5 {
        println!("the value is: {}", a[index]);

        index += 1;
    }
}
```

However, manual index checking is error-prone and slightly slower because Rust must check array bounds on every iteration. 

Instead, Rust provides the safer and more concise `for` loop:

**Listing 3-5 (src/main.rs):** *Looping through each element of a collection using a `for` loop*
```rust
fn main() {
    let a = [10, 20, 30, 40, 50];

    for element in a {
        println!("the value is: {element}");
    }
}
```

The `for` loop eliminates bugs caused by going out of bounds and generates efficient machine code. Because of its safety and conciseness, `for` loops are the most commonly used loops in Rust.

To run code a specific number of times, Rustaceans use a `Range` combined with `.rev()` to reverse it:

**Filename: src/main.rs**
```rust
fn main() {
    for number in (1..4).rev() {
        println!("{number}!");
    }
    println!("LIFTOFF!!!");
}
```

---

## Summary

In this chapter, you learned about variables, data types, functions, comments, `if` expressions, and loops. To practice these concepts, try building:
- A temperature converter between Fahrenheit and Celsius.
- A program to generate the *n*th Fibonacci number.
- A program to print the lyrics to the Christmas carol “The Twelve Days of Christmas.”

Next, we will cover ownership, a unique Rust concept not found in most other programming languages.
