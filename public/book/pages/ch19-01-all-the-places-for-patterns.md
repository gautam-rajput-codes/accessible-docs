# All the Places Patterns Can Be Used

> **In this page:**
> - You will learn all valid places where Rust patterns can be used, including `match` arms, `let` statements, `if let`, `while let`, `for` loops, and function parameters.
> - You will see how patterns help destructure data and extract values clearly across different constructs.

Patterns appear in many places in Rust. You have likely used them often without realizing it! This section discusses all the places where patterns are valid.

## `match` Arms

As discussed in Chapter 6, we use patterns in the arms of `match` expressions. Formally, `match` expressions consist of the keyword `match`, a value to match on, and one or more match arms. Each arm has a pattern and an expression to run if the value matches that pattern:

<pre><code>match <em>VALUE</em> {
    <em>PATTERN</em> => <em>EXPRESSION</em>,
    <em>PATTERN</em> => <em>EXPRESSION</em>,
    <em>PATTERN</em> => <em>EXPRESSION</em>,
}</code></pre>

For example, here is the `match` expression from Listing 6-5 that matches on an `Option<i32>` value in the variable `x`:

```rust
match x {
    None => None,
    Some(i) => Some(i + 1),
}
```

The patterns in this `match` expression are `None` and `Some(i)` to the left of each arrow.

`match` expressions must be exhaustive. This means every possible value must be accounted for. One way to ensure this is to include a catch-all pattern for the last arm. A variable name can match any value, never fails, and covers every remaining case.

The particular pattern `_` matches anything without binding to a variable, so it is often used in the last match arm. The `_` pattern is useful when you want to ignore any unspecified value. We will cover `_` in more detail in [“Ignoring Values in a Pattern”][ignoring-values-in-a-pattern]<!-- ignore --> later in this chapter.

## `let` Statements

Before this chapter, we discussed patterns mainly with `match` and `if let`. However, we also use patterns in `let` statements. For example, consider this straightforward variable assignment:

```rust
let x = 5;
```

Every time you use a `let` statement like this, you are using a pattern! Formally, a `let` statement looks like this:

<pre>
<code>let <em>PATTERN</em> = <em>EXPRESSION</em>;</code>
</pre>

In statements like `let x = 5;`, the variable name in the pattern slot is a simple pattern. Rust compares the expression against the pattern and assigns any names it finds. Here, `x` is a pattern meaning "bind whatever value matches here to the variable `x`."

To see pattern matching in `let` more clearly, consider Listing 19-1, which uses a pattern to destructure a tuple.

**Listing 19-1:** *Using a pattern to destructure a tuple and create three variables at once*
```rust
let (x, y, z) = (1, 2, 3);
```

Here, we match a tuple against a pattern. Rust compares the value `(1, 2, 3)` to the pattern `(x, y, z)`. Since both have the same number of elements, Rust binds `1` to `x`, `2` to `y`, and `3` to `z`. You can think of this tuple pattern as nesting three individual variable patterns inside it.

If the number of elements in the pattern does not match the tuple, the types will not match, causing a compiler error. For example, Listing 19-2 attempts to destructure a three-element tuple into two variables.

**Listing 19-2:** *Incorrectly constructing a pattern whose variables don’t match the number of elements in the tuple*
*Note: This example does not compile yet.*
```rust
let (x, y) = (1, 2, 3);
```

Attempting to compile this code results in this type error:

```console
$ cargo run
   Compiling patterns v0.1.0 (file:///projects/patterns)
error[E0308]: mismatched types
 --> src/main.rs:2:9
  |
2 |     let (x, y) = (1, 2, 3);
  |         ^^^^^^   --------- this expression has type `({integer}, {integer}, {integer})`
  |         |
  |         expected a tuple with 3 elements, found one with 2 elements
  |
  = note: expected tuple `({integer}, {integer}, {integer})`
             found tuple `(_, _)`

For more information about this error, try `rustc --explain E0308`.
error: could not compile `patterns` (bin "patterns") due to 1 previous error
```

To fix the error, you can ignore one or more values using `_` or `..` (as shown in [“Ignoring Values in a Pattern”][ignoring-values-in-a-pattern]<!-- ignore -->). Alternatively, make the types match by adjusting the number of variables in the pattern to equal the number of elements in the tuple.

## Conditional `if let` Expressions

In Chapter 6, we learned that `if let` is a shorter way to write a `match` that checks only one case. Optionally, `if let` can have an `else` block to run when the pattern does not match.

Listing 19-3 shows that you can mix and match `if let`, `else if`, and `else if let` expressions. This gives you more flexibility than a `match` expression, which compares only a single value. Furthermore, Rust does not require the conditions in a series of `if let`, `else if`, and `else if let` arms to relate to each other.

The code in Listing 19-3 determines a background color based on several checks. The example uses hardcoded values that a real program might receive from user input.

**Listing 19-3 (src/main.rs):** *Mixing `if let`, `else if`, `else if let`, and `else`*
```rust
fn main() {
    let favorite_color: Option<&str> = None;
    let is_tuesday = false;
    let age: Result<u8, _> = "34".parse();

    if let Some(color) = favorite_color {
        println!("Using your favorite color, {color}, as the background");
    } else if is_tuesday {
        println!("Tuesday is green day!");
    } else if let Ok(age) = age {
        if age > 30 {
            println!("Using purple as the background color");
        } else {
            println!("Using orange as the background color");
        }
    } else {
        println!("Using blue as the background color");
    }
}
```

If the user specifies a favorite color, that color is used. If no favorite color is given and today is Tuesday, the background color is green. Otherwise, if the age string parses successfully into a number, the color is purple or orange depending on the number. If none of these apply, the background color is blue.

This conditional structure supports complex requirements. With the hardcoded values here, this example prints `Using purple as the background color`.

Notice that `if let` can introduce new variables that shadow existing variables, just like `match` arms. The line `if let Ok(age) = age` introduces a new `age` variable containing the value inside the `Ok` variant, shadowing the outer `age` variable. 

Because of this, we must place the `if age > 30` check inside that block. We cannot combine them into `if let Ok(age) = age && age > 30`, because the new `age` variable is not valid until the new scope starts with the opening curly bracket.

The downside of `if let` expressions is that the compiler does not check for exhaustiveness, unlike `match` expressions. If you omit the final `else` block and miss handling some cases, the compiler will not warn you about the logic bug.

## `while let` Conditional Loops

Similar to `if let`, the `while let` conditional loop lets a `while` loop run for as long as a pattern continues to match. Listing 19-4 shows a `while let` loop that waits on messages sent between threads, checking a `Result` instead of an `Option`.

**Listing 19-4:** *Using a `while let` loop to print values for as long as `rx.recv()` returns `Ok`*
```rust
let (tx, rx) = std::sync::mpsc::channel();
std::thread::spawn(move || {
    for val in [1, 2, 3] {
        tx.send(val).unwrap();
    }
});

while let Ok(value) = rx.recv() {
    println!("{value}");
}
```

This example prints `1`, `2`, and `3`. The `recv` method takes the first message from the channel receiver and returns an `Ok(value)`. While `recv` returns `Ok` (as long as the sender exists), the loop continues. Once the sender disconnects, `recv` produces an `Err` and the loop stops.

## `for` Loops

In a `for` loop, the value immediately following the `for` keyword is a pattern. For example, in `for x in y`, `x` is the pattern. Listing 19-5 demonstrates using a pattern in a `for` loop to destructure a tuple.

**Listing 19-5:** *Using a pattern in a `for` loop to destructure a tuple*
```rust
let v = vec!['a', 'b', 'c'];

for (index, value) in v.iter().enumerate() {
    println!("{value} is at index {index}");
}
```

The code in Listing 19-5 prints:

```console
$ cargo run
   Compiling patterns v0.1.0 (file:///projects/patterns)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.52s
     Running `target/debug/patterns`
a is at index 0
b is at index 1
c is at index 2
```

We adapt an iterator using the `enumerate` method so that it produces tuples of `(index, value)`. For example, the first tuple produced is `(0, 'a')`. When matched against the pattern `(index, value)`, `index` becomes `0` and `value` becomes `'a'`.

## Function Parameters

Function parameters can also be patterns. Listing 19-6 declares a function named `foo` that takes one parameter named `x` of type `i32`:

**Listing 19-6:** *A function signature using patterns in the parameters*
```rust
fn foo(x: i32) {
    // code goes here
}
```

The `x` parameter is a pattern! Just like in `let` statements, we can match tuples in function arguments. Listing 19-7 destructures a tuple as it is passed into a function.

**Listing 19-7 (src/main.rs):** *A function with parameters that destructure a tuple*
```rust
fn print_coordinates(&(x, y): &(i32, i32)) {
    println!("Current location: ({x}, {y})");
}

fn main() {
    let point = (3, 5);
    print_coordinates(&point);
}
```

This code prints `Current location: (3, 5)`. The value `&(3, 5)` matches the pattern `&(x, y)`, so `x` becomes `3` and `y` becomes `5`.

You can also use patterns in closure parameter lists in the same way, because closures are similar to functions.

At this point, you have seen several ways to use patterns. However, patterns do not work the same in every context: some places require irrefutable patterns, while others allow refutable ones. We will discuss these two concepts next.

[ignoring-values-in-a-pattern]: ch19-03-pattern-syntax.html#ignoring-values-in-a-pattern
