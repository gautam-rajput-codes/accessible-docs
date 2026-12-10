# An Example Program Using Structs

> **In this page:**
> - Writing a program with basic variables and functions, then refactoring it.
> - Moving from separate variables to tuples, and finally to structs for better clarity.
> - Adding debugging capabilities to your custom structs using `#[derive(Debug)]` and the `dbg!` macro.

To understand why we want to use structs, let’s write a program that calculates the area of a rectangle. We will start with single variables and then refactor the program step by step to use structs.

First, let's create a new binary project with Cargo called *rectangles*. This program takes the width and height of a rectangle in pixels and calculates its area. 

**Listing 5-8 (src/main.rs):** *Calculating the area of a rectangle specified by separate width and height variables*
```rust
fn main() {
    let width1 = 30;
    let height1 = 50;

    println!(
        "The area of the rectangle is {} square pixels.",
        area(width1, height1)
    );
}

fn area(width: u32, height: u32) -> u32 {
    width * height
}
```

Now, run this program using `cargo run`:

```console
$ cargo run
   Compiling rectangles v0.1.0 (file:///projects/rectangles)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running `target/debug/rectangles`
The area of the rectangle is 1500 square pixels.
```

This code successfully calculates the area by passing each dimension into the `area` function. However, we can make the code much clearer and more readable.

The issue is visible in the signature of `area`:

```rust
fn area(width: u32, height: u32) -> u32 {
```

*Note: This example does not compile yet.*

The `area` function is supposed to calculate the area of one rectangle. But it has two separate parameters, and nothing in the program shows that these parameters belong together. 

It is safer and easier to manage if we group `width` and `height` together. We learned one way to do this in Chapter 3: by using tuples.

## Refactoring with Tuples

Let's look at another version of our program that uses tuples.

**Listing 5-9 (src/main.rs):** *Specifying the width and height of the rectangle with a tuple*
```rust
fn main() {
    let rect1 = (30, 50);

    println!(
        "The area of the rectangle is {} square pixels.",
        area(rect1)
    );
}

fn area(dimensions: (u32, u32)) -> u32 {
    dimensions.0 * dimensions.1
}
```

Using tuples is an improvement in some ways because we now pass only one argument. But it is also less clear: tuples do not name their elements. 

Because tuples lack names, we must access their parts by index (`dimensions.0` and `dimensions.1`), making our calculation less obvious.

If we mix up width and height for the area calculation, the math is the same. But if we want to draw the rectangle on the screen, order matters! 

We have to remember that `width` is index `0` and `height` is index `1`. If someone else reads or uses our code, this lack of clear labels makes it very easy to introduce bugs.

## Refactoring with Structs

We use structs to add meaning by labeling our data. We can transform our tuple into a struct that has a name for the whole concept, plus named fields for its parts.

**Listing 5-10 (src/main.rs):** *Defining a `Rectangle` struct*
```rust
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };

    println!(
        "The area of the rectangle is {} square pixels.",
        area(&rect1)
    );
}

fn area(rectangle: &Rectangle) -> u32 {
    rectangle.width * rectangle.height
}
```

Here, we defined a struct and named it `Rectangle`. Inside the curly brackets, we defined two fields: `width` and `height`, both with the type `u32`. 

In `main`, we created a specific instance of `Rectangle` with a width of `30` and a height of `50`.

Our `area` function now takes one parameter named `rectangle`, whose type is an immutable borrow of a `Rectangle` instance (`&Rectangle`). 

As we learned in Chapter 4, borrowing the struct instead of taking ownership allows `main` to keep ownership of `rect1` so we can keep using it after the function call.

The `area` function accesses the `width` and `height` fields of the `Rectangle` instance. Accessing fields of a borrowed struct does not move the values out of it. 

Our function signature now clearly states our intent: calculate the area of a `Rectangle` using its `width` and `height` fields. This is much clearer than using tuple indexes like `0` and `1`.

## Adding Functionality with Derived Traits

It is very useful to print an instance of `Rectangle` while debugging our code so we can check the values of its fields. 

Let's try using the `println!` macro as we did in previous chapters.

**Listing 5-11 (src/main.rs):** *Attempting to print a `Rectangle` instance*
```rust
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };

    println!("rect1 is {rect1}");
}
```

*Note: This example does not compile yet.*

When we compile this code, Rust gives us an error:

```text
error[E0277]: `Rectangle` doesn't implement `std::fmt::Display`
  --> src/main.rs:12:24
   |
12 |     println!("rect1 is {rect1}");
   |                        ^^^^^^^ `Rectangle` cannot be formatted with the default formatter
   |
help: the trait `std::fmt::Display` is not implemented for `Rectangle`
  --> src/main.rs:1:1
   |
 1 | struct Rectangle {
   | ^^^^^^^^^^^^^^^^
   = note: in format strings you may be able to use `{:?}` (or `{:#?}` for pretty-print) instead

For more information about this error, try `rustc --explain E0277`.
error: could not compile `rectangles` (bin "rectangles") due to 1 previous error
```

The `println!` macro uses formatting known as `Display` by default. Primitive types like numbers implement `Display` automatically because there is only one standard way to show a number to a user. 

For custom structs, however, the formatting choices are up to you: Do you want commas? Should curly brackets appear? Which fields should show? 

Because of this ambiguity, Rust does not guess. Structs do not implement `Display` by default.

If we read the compiler error hint, it suggests using `{:?}` or `{:#?}` for debugging instead. Let's update our `println!` macro to use `{:?}`:

`println!("rect1 is {rect1:?}");`

If we compile this, we get another error because `Rectangle` also does not implement the `Debug` trait yet:

```text
error[E0277]: `Rectangle` doesn't implement `Debug`
  --> src/main.rs:12:31
   |
12 |     println!("rect1 is {:?}", rect1);
   |                        ----   ^^^^^ `Rectangle` cannot be formatted using `{:?}` because it doesn't implement `Debug`
   |                        |
   |                        required by this formatting parameter
   |
   = help: the trait `Debug` is not implemented for `Rectangle`
help: consider annotating `Rectangle` with `#[derive(Debug)]`
   |
 1 + #[derive(Debug)]
 2 | struct Rectangle {
   |

For more information about this error, try `rustc --explain E0277`.
error: could not compile `rectangles` (bin "rectangles") due to 1 previous error
```

Rust includes built-in support for debugging output, but we must explicitly opt in. To do this, we add the `#[derive(Debug)]` attribute just before our struct definition.

**Listing 5-12 (src/main.rs):** *Adding the attribute to derive the `Debug` trait and printing the `Rectangle` instance*
```rust
#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let rect1 = Rectangle {
        width: 30,
        height: 50,
    };

    println!("rect1 is {rect1:?}");
}
```

Now when we run the program, it compiles successfully and prints:

```console
$ cargo run
   Compiling rectangles v0.1.0 (file:///projects/rectangles)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.48s
     Running `target/debug/rectangles`
rect1 is Rectangle { width: 30, height: 50 }
```

This output displays all the fields clearly, which helps a lot during debugging. 

For larger structs, you can make the output even easier to read by using `{:#?}` instead of `{:?}` in your `println!` format string. Using `{:#?}` produces pretty-printed output:

```console
$ cargo run
   Compiling rectangles v0.1.0 (file:///projects/rectangles)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.48s
     Running `target/debug/rectangles`
rect1 is Rectangle {
    width: 30,
    height: 50,
}
```

### Using the `dbg!` Macro

Another great way to print debug information is the `dbg!` macro. 

Unlike `println!`, which takes a reference, `dbg!` takes ownership of an expression, prints the file name and line number where it was called along with its value, and then *returns* ownership of the value.

> *Note: The `dbg!` macro prints to the standard error stream (`stderr`), while `println!` prints to standard output (`stdout`).*

Here is an example where we inspect the `width` calculation and the entire `rect1` struct:

```rust
#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let scale = 2;
    let rect1 = Rectangle {
        width: dbg!(30 * scale),
        height: 50,
    };

    dbg!(&rect1);
}
```

We wrap `30 * scale` with `dbg!`. Because `dbg!` returns the expression's value, `width` receives the correct calculated number. 

We do not want `dbg!` to take ownership of `rect1`, so we pass a reference (`&rect1`) to the second `dbg!` call. 

Here is what the output looks like:

```console
$ cargo run
   Compiling rectangles v0.1.0 (file:///projects/rectangles)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.61s
     Running `target/debug/rectangles`
[src/main.rs:10:16] 30 * scale = 60
[src/main.rs:14:5] &rect1 = Rectangle {
    width: 60,
    height: 50,
}
```

The first message shows us line 10 where `30 * scale` evaluated to `60`. The second message on line 14 shows the pretty-printed value of `&rect1`. 

Rust provides many other helpful traits via `#[derive]` attributes, which are listed in Appendix C. In Chapter 10, we will learn how to create your own traits and add custom behaviors.

Our `area` function is currently standalone and works only for rectangles. In the next section, we will look at how to bind this function directly to our `Rectangle` struct as a method.
