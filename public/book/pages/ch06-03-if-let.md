# Concise Control Flow with `if let` and `let...else`

> **In this page:**
> - Learn how to use `if let` as a shorter way to handle single patterns without boilerplate `match` code.
> - Combine `if let` with `else` to handle alternative cases.
> - Keep your code on the "happy path" using `let...else`.

The `if let` syntax lets you combine `if` and `let` into a less verbose way. It handles values that match one pattern while ignoring the rest. 

Consider the program in Listing 6-6. It matches on an `Option<u8>` value in the `config_max` variable. It only wants to execute code if the value is the `Some` variant.

**Listing 6-6:** *A `match` that only cares about executing code when the value is `Some`*

```rust
    let config_max = Some(3u8);
    match config_max {
        Some(max) => println!("The maximum is configured to be {max}"),
        _ => (),
    }
```

If the value is `Some`, we print out the value inside the `Some` variant. We do this by binding the value to the variable `max` in the pattern. We do not want to do anything with the `None` value. 

To satisfy the `match` expression, we must add `_ => ()` after processing just one variant. This is annoying boilerplate code.

## Using `if let` for Shorter Code

Instead of `match`, we can write this in a shorter way using `if let`. The following code behaves the same as the `match` in Listing 6-6:

```rust
    let config_max = Some(3u8);
    if let Some(max) = config_max {
        println!("The maximum is configured to be {max}");
    }
```

The `if let` syntax takes a pattern and an expression separated by an equal sign (`=`). It works the same way as a `match`:
- The expression goes to the right of the equal sign.
- The pattern goes to the left.

In this case, the pattern is `Some(max)`, and `max` binds to the value inside the `Some`. We can then use `max` in the body of the `if let` block. The code inside the `if let` block only runs if the value matches the pattern.

Using `if let` means:
- Less typing
- Less indentation
- Less boilerplate code

However, you lose the exhaustive checking that `match` enforces. A `match` makes sure you do not forget to handle any possible cases. Choosing between `match` and `if let` depends on your situation. You must decide if gaining conciseness is worth losing exhaustive checking.

In short, you can think of `if let` as syntax sugar for a `match`. It runs code when a value matches one pattern and ignores all other values.

## Adding an `else` Block to `if let`

You can include an `else` block with an `if let`. The code inside the `else` block runs when the pattern does not match. It acts just like the `_` case in a `match` expression.

Recall the `Coin` enum definition from Listing 6-4, where the `Quarter` variant held a `UsState` value. Suppose we want to count all non-quarter coins we see while also announcing the state of quarters. 

We can do this with a `match` expression:

```rust
    let mut count = 0;
    match coin {
        Coin::Quarter(state) => println!("State quarter from {state:?}!"),
        _ => count += 1,
    }
```

Or we can use an `if let` and `else` expression:

```rust
    let mut count = 0;
    if let Coin::Quarter(state) = coin {
        println!("State quarter from {state:?}!");
    } else {
        count += 1;
    }
```

## Staying on the “Happy Path” with `let...else`

Often, your code needs to perform a computation when a value is present, and return early or default if it is not. 

Continuing with our coin example, suppose we add a method on `UsState` to check the age of a state:

```rust
impl UsState {
    fn existed_in(&self, year: u16) -> bool {
        match self {
            UsState::Alabama => year >= 1819,
            UsState::Alaska => year >= 1959,
            // -- snip --
        }
    }
}
```

Next, we might use `if let` to check the coin and introduce a `state` variable, as shown in Listing 6-7.

**Listing 6-7:** *Checking whether a state existed in 1900 by using conditionals nested inside an `if let`*

```rust
fn describe_state_quarter(coin: Coin) -> Option<String> {
    if let Coin::Quarter(state) = coin {
        if state.existed_in(1900) {
            Some(format!("{state:?} is pretty old, for America!"))
        } else {
            Some(format!("{state:?} is relatively new."))
        }
    } else {
        None
    }
}
```

This code works, but it pushes the main logic deep inside the `if let` statement. If your logic becomes more complicated, it gets hard to follow.

We could also use expressions to produce a value from `if let` or return early, as shown in Listing 6-8. (You can do something similar with `match`).

**Listing 6-8:** *Using `if let` to produce a value or return early*

```rust
fn describe_state_quarter(coin: Coin) -> Option<String> {
    let state = if let Coin::Quarter(state) = coin {
        state
    } else {
        return None;
    };

    if state.existed_in(1900) {
        Some(format!("{state:?} is pretty old, for America!"))
    } else {
        Some(format!("{state:?} is relatively new."))
    }
}
```

This approach can also be tricky to follow! One branch produces a value, while the other branch returns from the function entirely.

To make this pattern cleaner, Rust provides `let...else`.

### How `let...else` Works

The `let...else` syntax places a pattern on the left side and an expression on the right side, just like `if let`. However:
- It does not have an `if` branch.
- It only has an `else` branch.

If the pattern matches, the program binds the value from the pattern in the outer scope. If the pattern does **not** match, the program enters the `else` arm. The `else` arm **must** diverge (such as by returning from the function using `return`, `break`, or `panic!`).

Listing 6-9 shows how Listing 6-8 looks when using `let...else`.

**Listing 6-9:** *Using `let...else` to clarify the flow through the function*

```rust
fn describe_state_quarter(coin: Coin) -> Option<String> {
    let Coin::Quarter(state) = coin else {
        return None;
    };

    if state.existed_in(1900) {
        Some(format!("{state:?} is pretty old, for America!"))
    } else {
        Some(format!("{state:?} is relatively new."))
    }
}
```

Notice how clean this is. Your code stays on the "happy path" in the main body of the function. You avoid the heavy nesting and complex control flow caused by standard `if let`.

If your code logic is too verbose for a standard `match`, remember that `if let` and `let...else` are available in your Rust toolbox.

## Summary

We have covered how to use enums to create custom types that represent one of several variants. We also explored how the standard library's `Option<T>` type helps prevent errors using the type system. 

When enum values contain data inside them, you can extract and use that data with `match`, `if let`, or `let...else`, depending on how many cases you need to handle.

Your Rust programs can now express real-world concepts using structs and enums. Creating custom types for your APIs ensures type safety: the compiler ensures that your functions only receive values of the exact types they expect.

To help you organize your APIs cleanly and expose only what users need, let us now look at Rust’s modules.
