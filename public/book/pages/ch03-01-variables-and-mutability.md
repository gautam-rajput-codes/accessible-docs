# Variables and Mutability

> **In this page:**
> - How variables are immutable by default and how to make them mutable using `mut`.
> - How to declare constants using `const` and why they differ from variables.
> - How variable shadowing (`let`) works and how it differs from mutability.

As mentioned in the [“Storing Values with Variables”][storing-values-with-variables]<!-- ignore --> section, variables are immutable by default. This is one of many nudges Rust gives you to write safe and concurrent code. However, you can still make your variables mutable if needed. Let’s explore why Rust encourages immutability and when you might want to opt out.

---

## Immutability by Default

When a variable is immutable, you cannot change its value once it is bound to a name. 

To see this, create a new project named `variables` using `cargo new variables`. Open `src/main.rs` and replace its code with the following example:

*Note: This example does not compile yet.*

**Filename: src/main.rs**
```rust
fn main() {
    let x = 5;
    println!("The value of x is: {x}");
    x = 6;
    println!("The value of x is: {x}");
}
```

Save and run the program using `cargo run`. You will receive an immutability error:

```console
$ cargo run
   Compiling variables v0.1.0 (file:///projects/variables)
error[E0384]: cannot assign twice to immutable variable `x`
 --> src/main.rs:4:5
  |
2 |     let x = 5:
  |         - first assignment to `x`
3 |     println!("The value of x is: {x}");
4 |     x = 6:
  |     ^^^^^ cannot assign twice to immutable variable
  |
help: consider making this binding mutable
  |
2 |     let mut x = 5;
  |         +++

For more information about this error, try `rustc --explain E0384`.
error: could not compile `variables` (bin "variables") due to 1 previous error
```

### Why the Compiler Helps

This example shows how the compiler helps you find errors. Compiler errors can feel frustrating, but they simply mean your program isn't safely doing what you want yet. They do **not** mean you are a bad programmer! Experienced Rustaceans still get compiler errors.

You received the error `cannot assign twice to immutable variable x` because you tried to assign a second value to `x` when it was immutable.

Compile-time errors protect you from bugs. If one part of your code assumes a value never changes, and another part changes it, the first part might fail unexpectedly. These bugs are hard to track down, especially if the value changes only sometimes. The Rust compiler guarantees that an immutable value truly will not change, so you do not have to track it yourself, making your code easier to reason through.

---

## Making Variables Mutable

Mutability can be very convenient and make code easier to write. You can make a variable mutable by adding `mut` in front of the variable name. This also signals your intent to future readers that this variable's value will change.

Update `src/main.rs` to use `mut`:

**Filename: src/main.rs**
```rust
fn main() {
    let mut x = 5;
    println!("The value of x is: {x}");
    x = 6;
    println!("The value of x is: {x}");
}
```

When you run the program now, it compiles and runs successfully:

```console
$ cargo run
   Compiling variables v0.1.0 (file:///projects/variables)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.30s
     Running `target/debug/variables`
The value of x is: 5
The value of x is: 6
```

With `mut`, you are allowed to change the value bound to `x` from `5` to `6`. Deciding whether to use mutability depends on what is clearest for your situation.

---

## Declaring Constants

Like immutable variables, **constants** are values bound to a name that cannot change. However, there are key differences between constants and variables:

1. **No `mut` allowed:** Constants are always immutable. You cannot use `mut` with them.
2. **`const` keyword:** You declare constants using the `const` keyword instead of `let`.
3. **Type annotation required:** You **must** annotate the type of the value. (We will cover data types in the next section, [“Data Types”][data-types]<!-- ignore -->).
4. **Scope:** Constants can be declared in any scope, including the global scope. This makes them useful for values that many parts of code need to access.
5. **Constant expressions only:** Constants can only be set to a constant expression, not the result of a value computed at runtime.

Here is an example of a constant declaration:

```rust
const THREE_HOURS_IN_SECONDS: u32 = 60 * 60 * 3;
```

### Constant Naming and Usage

The constant above is named `THREE_HOURS_IN_SECONDS`. Its value is the result of multiplying 60 seconds by 60 minutes by 3 hours. 

Rust's naming convention for constants is to use **all uppercase letters with underscores** between words. 

The compiler evaluates this expression at compile time. This lets you write out the calculation in a way that is easy to read (like `60 * 60 * 3`) instead of hardcoding `10800`. See the [Rust Reference’s section on constant evaluation][const-eval] for more details.

Constants are valid for the entire time a program runs within their scope. They are ideal for application-wide values, such as the speed of light or the maximum score in a game. Naming hardcoded values as constants explains their meaning to future code maintainers and ensures there is only one place to update them if needed.

---

## Shadowing

You can declare a new variable with the same name as a previous variable. Rustaceans call this **shadowing**. The second variable shadows the first, meaning the compiler sees the new variable whenever you use that name.

Here is an example using shadowing:

**Filename: src/main.rs**
```rust
fn main() {
    let x = 5;

    let x = x + 1;

    {
        let x = x * 2;
        println!("The value of x in the inner scope is: {x}");
    }

    println!("The value of x is: {x}");
}
```

### How Shadowing Works

1. The program first binds `x` to `5`.
2. It creates a new variable `x` by writing `let x = x + 1`, making the new value `6`.
3. Inside an inner scope (created with curly brackets `{}`), another `let x = x * 2` creates a new variable with value `12`.
4. When the inner scope ends, `x` returns to being `6`.

When you run this program, the output is:

```console
$ cargo run
   Compiling variables v0.1.0 (file:///projects/variables)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.31s
     Running `target/debug/variables`
The value of x in the inner scope is: 12
The value of x is: 6
```

### Shadowing vs. Mutability

Shadowing is different from marking a variable as `mut` in two important ways:

1. **Safety via `let`:** If you try to reassign to a shadowed variable without using the `let` keyword, the compiler gives an error. This ensures the variable remains immutable after your transformations are complete.
2. **Changing Types:** Because shadowing creates a new variable using `let`, you can **change the type** of the value while reusing the same name.

For example, suppose your program asks a user for whitespace characters and wants to store the count as a number:

```rust
    let spaces = "   ";
    let spaces = spaces.len();
```

Here, the first `spaces` is a string (`&str`), and the second `spaces` is a number (`usize`). Shadowing saves you from inventing different names like `spaces_str` and `spaces_num`.

If you try to do this with `mut` instead, the compiler will fail:

*Note: This example does not compile yet.*

```rust
    let mut spaces = "   ";
    spaces = spaces.len();
```

Running this code produces a type mismatch compile error:

```console
$ cargo run
   Compiling variables v0.1.0 (file:///projects/variables)
error[E0308]: mismatched types
 --> src/main.rs:3:14
  |
2 |     let mut spaces = "   ";
  |                      ----- expected due to this value
3 |     spaces = spaces.len();
  |              ^^^^^^^^^^^^ expected `&str`, found `usize`

For more information about this error, try `rustc --explain E0308`.
error: could not compile `variables` (bin "variables") due to 1 previous error
```

Now that we understand variables, constants, and shadowing, let's look at data types in the next section!

[comparing-the-guess-to-the-secret-number]: ch02-00-guessing-game-tutorial.html#comparing-the-guess-to-the-secret-number
[data-types]: ch03-02-data-types.html#data-types
[storing-values-with-variables]: ch02-00-guessing-game-tutorial.html#storing-values-with-variables
[const-eval]: ../reference/const_eval.html
