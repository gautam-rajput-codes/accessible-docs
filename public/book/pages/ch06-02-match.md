<!-- Old headings. Do not remove or links may break. -->

<a id="the-match-control-flow-operator"></a>

# The `match` Control Flow Construct

> **In this page:**
> - Learn how to use the `match` control flow construct to compare values against patterns and run code.
> - See how match arms can extract inner data from enums and handle `Option<i32>`.
> - Understand exhaustive matching, catch-all patterns, and the `_` placeholder.

Rust has a powerful control flow construct called `match`. It lets you compare a value against a series of patterns and run code based on which pattern matches. 

Patterns can be literal values, variable names, wildcards, and more. Chapter 19 covers all pattern types. The real power of `match` comes from expressive patterns and the compiler ensuring you handle every single case.

## How `match` Works

Think of a `match` expression like a coin-sorting machine. Coins slide down a track with various-sized holes. Each coin falls through the first hole it fits into. 

Similarly, values go through each pattern in a `match`. At the first pattern where the value fits, it enters the associated code block.

Let's use US coins as an example. We can write a function that takes a coin and returns its value in cents.

**Listing 6-3:** *An enum and a `match` expression that has the variants of the enum as its patterns*

```rust
enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter,
}

fn value_in_cents(coin: Coin) -> u8 {
    match coin {
        Coin::Penny => 1,
        Coin::Nickel => 5,
        Coin::Dime => 10,
        Coin::Quarter => 25,
    }
}
```

### Breaking Down a `match` Expression

1. We write the `match` keyword followed by an expression (`coin`).
2. Unlike `if` expressions (which require a Boolean), `match` expressions can use any type. Here, the type is our `Coin` enum.
3. Inside are `match` arms. Each arm has a pattern (`Coin::Penny`), the `=>` operator, and code to run.
4. Arms are separated by commas.

When `match` runs, it compares the value against each arm's pattern in order. If it matches, that arm's code executes. If not, execution moves to the next arm.

The resulting value of the matching arm's expression is the value returned for the entire `match` expression.

### Multi-Line Match Arms

For short code, we don't need curly brackets (like in Listing 6-3). If you want to run multiple lines of code in a match arm, use curly brackets. When you use curly brackets, the comma at the end of the arm becomes optional.

For example, this code prints a message and still returns `1`:

```rust
fn value_in_cents(coin: Coin) -> u8 {
    match coin {
        Coin::Penny => {
            println!("Lucky penny!");
            1
        }
        Coin::Nickel => 5,
        Coin::Dime => 10,
        Coin::Quarter => 25,
    }
}
```

## Patterns That Bind to Values

Match arms can also bind to parts of values that match the pattern. This is how we extract values out of enum variants.

Between 1999 and 2008, the United States minted quarters with different state designs on one side. Only quarters have this extra value. We can store this information in our `enum` by changing the `Quarter` variant to hold a `UsState` value.

**Listing 6-4:** *A `Coin` enum in which the `Quarter` variant also holds a `UsState` value*

```rust
#[derive(Debug)] // so we can inspect the state in a minute
enum UsState {
    Alabama,
    Alaska,
    // --snip--
}

enum Coin {
    Penny,
    Nickel,
    Dime,
    Quarter(UsState),
}
```

Imagine we are sorting coins and want to call out the name of each state quarter. We can add a variable called `state` to the pattern for `Coin::Quarter`.

When a quarter matches `Coin::Quarter(state)`, the `state` variable binds to that quarter's state value. Then we can use `state` in our code:

```rust
fn value_in_cents(coin: Coin) -> u8 {
    match coin {
        Coin::Penny => 1,
        Coin::Nickel => 5,
        Coin::Dime => 10,
        Coin::Quarter(state) => {
            println!("State quarter from {state:?}!");
            25
        }
    }
}
```

If we call `value_in_cents(Coin::Quarter(UsState::Alaska))`, `coin` is `Coin::Quarter(UsState::Alaska)`. When checked against the arms, it matches `Coin::Quarter(state)`. The `state` variable binds to `UsState::Alaska`, which is then printed.

<!-- Old headings. Do not remove or links may break. -->

<a id="matching-with-optiont"></a>

## Matching with `Option<T>`

We can also use `match` with `Option<T>` to get inner values out of `Some` cases.

Let's write a function that takes an `Option<i32>`. If there is a value inside, it adds 1 to that value. If it is `None`, it returns `None` without doing any operations.

**Listing 6-5:** *A function that uses a `match` expression on an `Option<i32>`*

```rust
    fn plus_one(x: Option<i32>) -> Option<i32> {
        match x {
            None => None,
            Some(i) => Some(i + 1),
        }
    }

    let five = Some(5);
    let six = plus_one(five);
    let none = plus_one(None);
```

Let's trace `plus_one(five)`:
- `x` has the value `Some(5)`.
- It checks `None => None`. `Some(5)` does not match `None`.
- It moves to the next arm: `Some(i) => Some(i + 1)`. `Some(5)` matches `Some(i)`. The variable `i` binds to `5`.
- It adds 1 to `i` and wraps it in a new `Some`, returning `Some(6)`.

When `x` is `None`:
- It matches the first arm `None => None`.
- The program stops and returns `None` immediately, skipping other arms.

## Matches Are Exhaustive

Match patterns in Rust must cover every single possible case. They are **exhaustive**.

Consider this buggy version of `plus_one` that forgets the `None` case:

*Note: This example does not compile yet.*
```rust
    fn plus_one(x: Option<i32>) -> Option<i32> {
        match x {
            Some(i) => Some(i + 1),
        }
    }
```

If we try to compile this, Rust gives an error because we missed `None`:

```console
$ cargo run
   Compiling enums v0.1.0 (file:///projects/enums)
error[E0004]: non-exhaustive patterns: `None` not covered
 --> src/main.rs:3:15
  |
3 |         match x {
  |               ^ pattern `None` not covered
  |
note: `Option<i32>` defined here
 --> /rustc/58cf8f9c35b355199727627d07ae34a4e2846d67/library/core/src/option.rs:598:0
  ::: /rustc/58cf8f9c35b355199727627d07ae34a4e2846d67/library/core/src/option.rs:602:4
  |
  = note: not covered
  = note: the matched value is of type `Option<i32>`
help: ensure that all possible cases are being handled by adding a match arm with a wildcard pattern or an explicit pattern as shown
  |
4 ~             Some(i) => Some(i + 1),
5 ~             None => todo!(),
  |

For more information about this error, try `rustc --explain E0004`.
error: could not compile `enums` (bin "enums") due to 1 previous error
```

Rust caught our bug! By forcing us to handle `None`, Rust prevents bugs where we assume a value exists when it might be null.

## Catch-All Patterns and the `_` Placeholder

Sometimes you want to handle a few specific values and do one default action for everything else.

Imagine a dice game:
- Rolling a `3` gives you a fancy hat.
- Rolling a `7` removes a fancy hat.
- Any other number moves your player that many spaces.

```rust
    let dice_roll = 9;
    match dice_roll {
        3 => add_fancy_hat(),
        7 => remove_fancy_hat(),
        other => move_player(other),
    }

    fn add_fancy_hat() {}
    fn remove_fancy_hat() {}
    fn move_player(num_spaces: u8) {}
```

The `other` variable acts as a catch-all for any value not listed. Catch-all arms must always go last because patterns are checked in order.

### The `_` Placeholder

If you want a catch-all pattern but do not need to use the value itself, use `_`. It matches any value without binding to it, avoiding compiler warnings about unused variables.

If rolling anything other than 3 or 7 means you must reroll:

```rust
    let dice_roll = 9;
    match dice_roll {
        3 => add_fancy_hat(),
        7 => remove_fancy_hat(),
        _ => reroll(),
    }

    fn add_fancy_hat() {}
    fn remove_fancy_hat() {}
    fn reroll() {}
```

If you want nothing to happen for any other roll, you can use the unit value (empty tuple `()`) as the code:

```rust
    let dice_roll = 9;
    match dice_roll {
        3 => add_fancy_hat(),
        7 => remove_fancy_hat(),
        _ => (),
    }

    fn add_fancy_hat() {}
    fn remove_fancy_hat() {}
```

Chapter 19 covers more advanced patterns. Next, we will look at `if let` syntax, which simplifies matches when you only care about one case.

[tuples]: ch03-02-data-types.html#the-tuple-type
[ch19-00-patterns]: ch19-00-patterns.html
