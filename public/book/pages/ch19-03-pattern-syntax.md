# Pattern Syntax

> **In this page:**
> * How to match literals, named variables, multiple patterns, and value ranges (`..=`).
> * How to destructure structs, enums, nested items, and tuples.
> * How to ignore values, use match guards (`if`), and use `@` bindings.

In this section, we gather all the syntax that is valid in patterns. We will discuss why and when you might want to use each one.

### Matching Literals

As you saw in Chapter 6, you can match patterns against literal values directly. Here is an example:

```rust
    let x = 1;

    match x {
        1 => println!("one"),
        2 => println!("two"),
        3 => println!("three"),
        _ => println!("anything"),
    }
```

This code prints `one` because the value in `x` is `1`. This syntax is useful when you want your code to take action on a specific concrete value.

### Matching Named Variables

Named variables are irrefutable patterns. They match any value. We have used them many times in this book.

However, named variables in `match`, `if let`, or `while let` expressions have a special rule. Each of these expressions starts a new scope. A variable declared inside a pattern shadows any variable with the same name outside the construct.

Look at Listing 19-11. We declare an `x` variable with value `Some(5)` and a `y` variable with value `10`. Then we create a `match` expression on `x`. Try to figure out what it prints before reading further.

**Listing 19-11 (src/main.rs):** *A `match` expression with an arm that introduces a new variable which shadows an existing variable `y`*
```rust
    let x = Some(5);
    let y = 10;

    match x {
        Some(50) => println!("Got 50"),
        Some(y) => println!("Matched, y = {y}"),
        _ => println!("Default case, x = {x:?}"),
    }

    println!("at the end: x = {x:?}, y = {y}");
```

Let’s walk through what happens when the `match` expression runs:
1. The pattern in the first arm (`Some(50)`) does not match `x` (`Some(5)`). The code continues.
2. The pattern in the second arm (`Some(y)`) introduces a new variable named `y`. Because we are inside a new scope, this is a brand new `y`. It is *not* the outer `y` that equals `10`. This new `y` binds to the inner value inside the `Some` variant of `x`. That value is `5`. Therefore, it executes and prints `Matched, y = 5`.
3. If `x` had been `None`, it would have fallen through to the underscore `_` arm. The underscore arm does not declare a new `x`, so the `x` in the print statement would refer to the outer `x`. It would print `Default case, x = None`.

When the `match` expression ends, its scope ends too. The inner `y` disappears. The final `println!` prints `at the end: x = Some(5), y = 10`.

If you want to compare against the outer `y` instead of shadowing it, you must use a match guard condition. We will discuss match guards later in this page.

<!-- Old headings. Do not remove or links may break. -->
<a id="multiple-patterns"></a>

### Matching Multiple Patterns

In `match` expressions, you can match multiple patterns using the `|` symbol. This is the pattern _or_ operator. 

In the following code, the first arm has an _or_ option. If `x` matches either value in that arm, that arm's code runs:

```rust
    let x = 1;

    match x {
        1 | 2 => println!("one or two"),
        3 => println!("three"),
        _ => println!("anything"),
    }
```

This code prints `one or two`.

### Matching Ranges of Values with `..=`

The `..=` syntax allows you to match an inclusive range of values. When a pattern matches any value within the range, that arm executes:

```rust
    let x = 5;

    match x {
        1..=5 => println!("one through five"),
        _ => println!("something else"),
    }
```

If `x` is `1`, `2`, `3`, `4`, or `5`, the first arm matches. This is much shorter than using `|` for every single number (like `1 | 2 | 3 | 4 | 5`), especially if you want to match numbers between 1 and 1,000!

The compiler checks at compile time that the range is not empty. Because Rust can only check empty ranges for `char` and numeric values, ranges are only allowed with numeric or `char` values.

Here is an example using `char` ranges:

```rust
    let x = 'c';

    match x {
        'a'..='j' => println!("early ASCII letter"),
        'k'..='z' => println!("late ASCII letter"),
        _ => println!("something else"),
    }
```

Rust knows `'c'` is in the first range and prints `early ASCII letter`.

### Destructuring to Break Apart Values

You can use patterns to destructure structs, enums, and tuples. This lets you break them apart and use their individual pieces.

<!-- Old headings. Do not remove or links may break. -->

<a id="destructuring-structs"></a>

#### Structs

Listing 19-12 shows a `Point` struct with two fields (`x` and `y`). We break them apart using a pattern in a `let` statement.

**Listing 19-12 (src/main.rs):** *Destructuring a struct’s fields into separate variables*
```rust
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 0, y: 7 };

    let Point { x: a, y: b } = p;
    assert_eq!(0, a);
    assert_eq!(7, b);
}
```

This code creates variables `a` and `b` that match the `x` and `y` fields of `p`. Notice that variable names do not have to match struct field names.

However, matching variable names to field names is very common. Because writing `let Point { x: x, y: y } = p;` has duplication, Rust provides a shorthand. You only need to list the field name once. 

Listing 19-13 does the exact same thing as Listing 19-12, but uses `x` and `y` as variable names:

**Listing 19-13 (src/main.rs):** *Destructuring struct fields using struct field shorthand*
```rust
struct Point {
    x: i32,
    y: i32,
}

fn main() {
    let p = Point { x: 0, y: 7 };

    let Point { x, y } = p;
    assert_eq!(0, x);
    assert_eq!(7, y);
}
```

You can also combine literal values and destructuring in a struct pattern. This lets you test some fields for specific values while creating variables for other fields.

Listing 19-14 separates `Point` values into three cases: points on the `x` axis (`y = 0`), points on the `y` axis (`x = 0`), and points on neither axis:

**Listing 19-14 (src/main.rs):** *Destructuring and matching literal values in one pattern*
```rust
fn main() {
    let p = Point { x: 0, y: 7 };

    match p {
        Point { x, y: 0 } => println!("On the x axis at {x}"),
        Point { x: 0, y } => println!("On the y axis at {y}"),
        Point { x, y } => {
            println!("On neither axis: ({x}, {y})");
        }
    }
}
```

The first arm matches any point on the `x` axis because `y: 0` matches the literal `0`. It also creates an `x` variable.
The second arm matches any point on the `y` axis because `x: 0` matches `0`, and creates a `y` variable.
The third arm matches any other `Point` and creates both `x` and `y` variables.

Here, `p` has `x: 0` and `y: 7`, so it matches the second arm and prints `On the y axis at 7`.

Remember that a `match` expression stops at the first matching arm. Even though `Point { x: 0, y: 0 }` sits on both axes, it would match the first arm and print `On the x axis at 0`.

<!-- Old headings. Do not remove or links may break. -->

<a id="destructuring-enums"></a>

#### Enums

You can also destructure enums. The pattern matches the way the data inside the enum variant is defined.

Listing 19-15 defines a `Message` enum and uses a `match` expression to destructure each variant:

**Listing 19-15 (src/main.rs):** *Destructuring enum variants that hold different kinds of values*
```rust
enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
    ChangeColor(i32, i32, i32),
}

fn main() {
    let msg = Message::ChangeColor(0, 160, 255);

    match msg {
        Message::Quit => {
            println!("The Quit variant has no data to destructure.");
        }
        Message::Move { x, y } => {
            println!("Move in the x direction {x} and in the y direction {y}");
        }
        Message::Write(text) => {
            println!("Text message: {text}");
        }
        Message::ChangeColor(r, g, b) => {
            println!("Change color to red {r}, green {g}, and blue {b}");
        }
    }
}
```

This code prints `Change color to red 0, green 160, and blue 255`. 

* For variants without data (like `Message::Quit`), you match the literal variant directly with no variables.
* For struct-like variants (like `Message::Move`), you use curly brackets and list the fields.
* For tuple-like variants (like `Message::Write` or `Message::ChangeColor`), you match like a tuple, matching the exact number of elements.

<!-- Old headings. Do not remove or links may break. -->

<a id="destructuring-nested-structs-and-enums"></a>

#### Nested Structs and Enums

Matching can also work on nested items. Listing 19-16 nests a `Color` enum inside a `Message` enum:

**Listing 19-16:** *Matching on nested enums*
```rust
enum Color {
    Rgb(i32, i32, i32),
    Hsv(i32, i32, i32),
}

enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
    ChangeColor(Color),
}

fn main() {
    let msg = Message::ChangeColor(Color::Hsv(0, 160, 255));

    match msg {
        Message::ChangeColor(Color::Rgb(r, g, b)) => {
            println!("Change color to red {r}, green {g}, and blue {b}");
        }
        Message::ChangeColor(Color::Hsv(h, s, v)) => {
            println!("Change color to hue {h}, saturation {s}, value {v}");
        }
        _ => (),
    }
}
```

The first arm matches `Message::ChangeColor` containing `Color::Rgb` and binds to the three inner `i32` values. The second arm matches `Color::Hsv`. You can handle complex conditions cleanly in a single `match`.

<!-- Old headings. Do not remove or links may break. -->

<a id="destructuring-structs-and-tuples"></a>

#### Structs and Tuples

You can mix, match, and nest destructuring patterns in complex ways. For example, you can nest structs and tuples inside a tuple:

```rust
    let ((feet, inches), Point { x, y }) = ((3, 10), Point { x: 3, y: -10 });
```

This breaks complex types into primitive parts so you can use them separately.

### Ignoring Values in a Pattern

Sometimes you want to ignore values in a pattern. For example, the catch-all `_` arm handles remaining values without doing anything. 

Rust provides several ways to ignore values:
* Using the `_` pattern by itself.
* Using `_` within another pattern.
* Starting a variable name with an underscore (`_x`).
* Using `..` to ignore remaining parts of a value.

Let's explore each one.

<!-- Old headings. Do not remove or links may break. -->

<a id="ignoring-an-entire-value-with-_"></a>

#### An Entire Value with `_`

The underscore `_` acts as a wildcard that matches any value without binding to it. You can use it in function parameters as well, as shown in Listing 19-17:

**Listing 19-17 (src/main.rs):** *Using `_` in a function signature*
```rust
fn foo(_: i32, y: i32) {
    println!("This code only uses the y parameter: {y}");
}

fn main() {
    foo(3, 4);
}
```

This completely ignores the first argument `3` and prints `This code only uses the y parameter: 4`. 

Ignoring parameters is very helpful when implementing traits where a specific signature is required, but your function body does not need a particular parameter. This avoids compiler warnings about unused parameters.

<!-- Old headings. Do not remove or links may break. -->

<a id="ignoring-parts-of-a-value-with-a-nested-_"></a>

#### Parts of A Value with a Nested `_`

You can use `_` inside another pattern to ignore only part of a value. 

Listing 19-18 manages settings. Users cannot overwrite an existing setting value, but can set a value if the setting is currently unset (`None`):

**Listing 19-18:** *Using an underscore within patterns that match `Some` variants when we don’t need to use the value inside the `Some`*
```rust
    let mut setting_value = Some(5);
    let new_setting_value = Some(10);

    match (setting_value, new_setting_value) {
        (Some(_), Some(_)) => {
            println!("Can't overwrite an existing customized value");
        }
        _ => {
            setting_value = new_setting_value;
        }
    }

    println!("setting is {setting_value:?}");
```

This prints `Can't overwrite an existing customized value` and `setting is Some(5)`. In the first arm, we test that both are `Some`, but we don't care about the inner values, so we use `Some(_)`.

You can also use multiple underscores in one pattern. Listing 19-19 ignores the second and fourth items in a tuple of five:

**Listing 19-19:** *Ignoring multiple parts of a tuple*
```rust
    let numbers = (2, 4, 8, 16, 32);

    match numbers {
        (first, _, third, _, fifth) => {
            println!("Some numbers: {first}, {third}, {fifth}");
        }
    }
```

This prints `Some numbers: 2, 8, 32`, ignoring `4` and `16`.

<!-- Old headings. Do not remove or links may break. -->

<a id="ignoring-an-unused-variable-by-starting-its-name-with-_"></a>

#### An Unused Variable by Starting Its Name with `_`

If you create a variable and never use it, Rust normally gives a warning. However, during prototyping, you might want to declare variables you aren't using yet. You can suppress this warning by starting the variable name with an underscore.

Listing 19-20 creates two variables:

**Listing 19-20 (src/main.rs):** *Starting a variable name with an underscore to avoid getting unused variable warnings*
```rust
fn main() {
    let _x = 5;
    let y = 10;
}
```

You get a warning for `y`, but *not* for `_x`.

There is a subtle difference between `_` and `_x`:
* `_x` still binds the value to the variable.
* `_` does not bind the value at all.

Listing 19-21 will fail to compile because `_s` binds the value and takes ownership of `s`:

**Listing 19-21:** *An unused variable starting with an underscore still binds the value, which might take ownership of the value.*
*Note: This example does not compile yet.*
```rust
    let s = Some(String::from("Hello!"));

    if let Some(_s) = s {
        println!("found a string");
    }

    println!("{s:?}");
```

Because `s` was moved into `_s`, you cannot use `s` again. 

However, using `_` by itself does not bind ownership. Listing 19-22 compiles successfully:

**Listing 19-22:** *Using an underscore does not bind the value.*
```rust
    let s = Some(String::from("Hello!"));

    if let Some(_) = s {
        println!("found a string");
    }

    println!("{s:?}");
```

This works because `s` is never bound or moved.

<a id="ignoring-remaining-parts-of-a-value-with-"></a>

#### Remaining Parts of a Value with `..`

For values with many parts, you can use the `..` syntax to ignore everything you haven't explicitly mentioned.

Listing 19-23 uses `..` on a 3D `Point` struct to keep `x` and ignore `y` and `z`:

**Listing 19-23:** *Ignoring all fields of a `Point` except for `x` by using `..`*
```rust
    struct Point {
        x: i32,
        y: i32,
        z: i32,
    }

    let origin = Point { x: 0, y: 0, z: 0 };

    match origin {
        Point { x, .. } => println!("x is {x}"),
    }
```

This is much faster than writing out `y: _` and `z: _`. 

The `..` syntax expands to match as many values as needed. Listing 19-24 shows `..` with a tuple:

**Listing 19-24 (src/main.rs):** *Matching only the first and last values in a tuple and ignoring all other values*
```rust
fn main() {
    let numbers = (2, 4, 8, 16, 32);

    match numbers {
        (first, .., last) => {
            println!("Some numbers: {first}, {last}");
        }
    }
}
```

Here, `first` and `last` match the ends, and `..` ignores everything in the middle.

However, using `..` must be unambiguous. If Rust cannot figure out how many items to ignore, it produces an error. Listing 19-25 is ambiguous and will not compile:

**Listing 19-25 (src/main.rs):** *An attempt to use `..` in an ambiguous way*
*Note: This example does not compile yet.*
```rust
fn main() {
    let numbers = (2, 4, 8, 16, 32);

    match numbers {
        (.., second, ..) => {
            println!("Some numbers: {second}")
        },
    }
}
```

Rust gives this compilation error:
```console
$ cargo run
   Compiling patterns v0.1.0 (file:///projects/patterns)
error: `..` can only be used once per tuple pattern
 --> src/main.rs:5:22
  |
5 |         (.., second, ..) => {
  | `--          ^^ can only be used once per tuple pattern
  | |
  | previously used here

error: could not compile `patterns` (bin "patterns") due to 1 previous error
```

Rust cannot determine whether `..` should skip one item before `second` and two items after, or vice versa. Therefore, using `..` twice in one pattern is forbidden.

<!-- Old headings. Do not remove or links may break. -->

<a id="extra-conditionals-with-match-guards"></a>

### Adding Conditionals with Match Guards

A _match guard_ is an additional `if` condition placed after a pattern in a `match` arm. The condition must be true for that arm to be chosen. Match guards only work in `match` expressions (not `if let` or `while let`).

Listing 19-26 uses a match guard to check if an integer is even:

**Listing 19-26:** *Adding a match guard to a pattern*
```rust
    let num = Some(4);

    match num {
        Some(x) if x % 2 == 0 => println!("The number {x} is even"),
        Some(x) => println!("The number {x} is odd"),
        None => (),
    }
```

This prints `The number 4 is even`. When `num` matches `Some(x)`, the match guard checks `x % 2 == 0`. Since `4 % 2 == 0` is true, the first arm runs. If `num` had been `Some(5)`, the guard would be false, and Rust would fall through to the second arm.

Earlier, we discussed pattern shadowing with `y`. You can use a match guard to solve this problem without shadowing the outer variable. Listing 19-27 introduces a new variable `n` instead of `y`:

**Listing 19-27 (src/main.rs):** *Using a match guard to test for equality with an outer variable*
```rust
fn main() {
    let x = Some(5);
    let y = 10;

    match x {
        Some(50) => println!("Got 50"),
        Some(n) if n == y => println!("Matched, n = {n}"),
        _ => println!("Default case, x = {x:?}"),
    }

    println!("at the end: x = {x:?}, y = {y}");
}
```

This prints `Default case, x = Some(5)`. By naming the inner variable `n`, we do not shadow the outer `y`. Then, the match guard `if n == y` safely compares `n` with the outer `y`.

You can also use the `|` operator in a match guard. The guard condition applies to *all* patterns separated by `|`. 

Listing 19-28 demonstrates precedence:

**Listing 19-28:** *Combining multiple patterns with a match guard*
```rust
    let x = 4;
    let y = false;

    match x {
        4 | 5 | 6 if y => println!("yes"),
        _ => println!("no"),
    }
```

This program prints `no`. The `if y` guard applies to the whole pattern `(4 | 5 | 6)`, not just `6`. Its precedence behaves like this:

```text
(4 | 5 | 6) if y => ...
```

not like this:

```text
4 | 5 | (6 if y) => ...
```

<!-- Old headings. Do not remove or links may break. -->

<a id="-bindings"></a>

### Using `@` Bindings

The _at_ operator (`@`) lets you create a variable that holds a value at the exact same time you test that value against a pattern.

Listing 19-29 tests whether a `Message::Hello` `id` field is in the range `3..=7` while also binding it to a variable named `id`:

**Listing 19-29:** *Using `@` to bind to a value in a pattern while also testing it*
```rust
    enum Message {
        Hello { id: i32 },
    }

    let msg = Message::Hello { id: 5 };

    match msg {
        Message::Hello { id: id @ 3..=7 } => {
            println!("Found an id in range: {id}")
        }
        Message::Hello { id: 10..=12 } => {
            println!("Found an id in another range")
        }
        Message::Hello { id } => println!("Found some other id: {id}"),
    }
```

This prints `Found an id in range: 5`. By writing `id @ 3..=7`, we test that the value falls within the range *and* save it into the `id` variable.

* In the second arm, we check a range (`10..=12`) without `@`, so we cannot access the exact ID number inside the arm's code.
* In the third arm, we use the struct shorthand (`id`), which binds the variable without testing any range.

Using `@` gives you both capabilities at once: testing and binding in a single pattern.

## Summary

Rust’s patterns are powerful tools for inspecting and dividing data. In `match` expressions, Rust ensures your patterns cover every possible value so your code is safe and robust. Patterns in `let` statements and function parameters let you destructure values easily. You can build simple or complex patterns to suit any programming need.

Next, we will look at some advanced features across Rust in the final chapters of the book.
