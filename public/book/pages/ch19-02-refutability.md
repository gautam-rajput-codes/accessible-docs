# Refutability: Whether a Pattern Might Fail to Match

> **In this page:**
> - Understand the difference between **refutable** patterns (which can fail to match certain values) and **irrefutable** patterns (which match any value).
> - Learn where each type of pattern is allowed (such as `let` statements versus `if let` or `let...else`).
> - See how the Rust compiler handles mismatched pattern types and how to fix errors or warnings.

Patterns in Rust come in two forms: refutable and irrefutable. 

- **Irrefutable patterns** will match for any possible value passed. For example, `x` in the statement `let x = 5;` matches anything, so it cannot fail.
- **Refutable patterns** can fail to match for some possible values. For example, `Some(x)` in `if let Some(x) = a_value` can fail if `a_value` is `None` instead of `Some`.

## Where Patterns Are Allowed

Function parameters, `let` statements, and `for` loops can only accept **irrefutable** patterns. This is because the program cannot do anything meaningful when values do not match.

Expressions like `if let`, `while let`, and `let...else` statements accept **refutable** patterns. However, if you use an irrefutable pattern with them, the compiler will warn you because conditionals are meant to handle possible failure.

In general, you do not need to worry too much about the difference between refutable and irrefutable patterns. However, you should know about refutability so you can understand compiler error messages and fix your code.

## Using a Refutable Pattern Where an Irrefutable One Is Required

Let’s look at what happens when we use a refutable pattern where Rust requires an irrefutable pattern. 

**Listing 19-8:** *Attempting to use a refutable pattern with `let`*
*Note: This example does not compile yet.*
```rust
    let Some(x) = some_option_value;
```

If `some_option_value` is `None`, it fails to match `Some(x)`, making the pattern refutable. But a `let` statement only accepts irrefutable patterns. 

At compile time, Rust produces an error:

```console
$ cargo run
   Compiling patterns v0.1.0 (file:///projects/patterns)
error[E0005]: refutable pattern in local binding
 --> src/main.rs:3:9
  |
3 |     let Some(x) = some_option_value;
  |         ^^^^^^^ pattern `None` not covered
  |
  = note: `let` bindings require an "irrefutable pattern", like a `struct` or an `enum` with only one variant
  = note: for more information, visit https://doc.rust-lang.org/book/ch19-02-refutability.html
  = note: the matched value is of type `Option<i32>`
help: you might want to use `let...else` to handle the variant that isn't matched
  |
3 |     let Some(x) = some_option_value else { todo!() };
  |                                     ++++++++++++++++

For more information about this error, try `rustc --explain E0005`.
error: could not compile `patterns` (bin "patterns") due to 1 previous error
```

Because we did not cover every valid value with `Some(x)`, Rust correctly produces a compiler error.

## Fixing Refutable Patterns with `let...else`

If you need a refutable pattern where an irrefutable pattern is normally required, you can fix it by using `let...else` instead of `let`. 

If the pattern does not match, the code inside the curly brackets will handle the fallback value.

**Listing 19-9:** *Using `let...else` and a block with refutable patterns instead of `let`*
```rust
    let Some(x) = some_option_value else {
        return;
    };
```

This code is completely valid and gives the program a way to handle the failure case.

## Using an Irrefutable Pattern with `let...else`

If you give `let...else` a pattern that will *always* match (an irrefutable pattern), the compiler will give you a warning.

**Listing 19-10:** *Attempting to use an irrefutable pattern with `let...else`*
```rust
    let x = 5 else {
        return;
    };
```

Rust warns you because it does not make sense to use `let...else` with a pattern that always succeeds; the `else` block can never be reached:

```console
$ cargo run
   Compiling patterns v0.1.0 (file:///projects/patterns)
warning: unreachable `else` clause
 --> src/main.rs:2:15
  |
2 |     let x = 5 else {
  |     --------- ^^^^
  |     |
  |     assigning to binding pattern will always succeed
  |
  = note: this pattern always matches, so the else clause is unreachable
  = note: `#[warn(irrefutable_let_patterns)]` on by default

warning: `patterns` (bin "patterns") generated 1 warning
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.39s
     Running `target/debug/patterns`
```

## Summary of Patterns in Match Arms

For this reason, `match` arms must use **refutable** patterns, except for the last arm, which should use an **irrefutable** pattern to match any remaining values. 

Rust does allow an irrefutable pattern in a `match` with only one arm, but this syntax is not very useful and is better written as a simple `let` statement.

Now that you know where to use patterns and the difference between refutable and irrefutable patterns, we can explore all the different syntax options available for creating patterns.
