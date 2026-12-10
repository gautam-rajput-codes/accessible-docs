# Closures

> **In this page:**
> - Learn what closures are and how they capture values from their environment.
> - Understand closure type inference and syntax variations.
> - Explore how closures borrow or move data and implement `Fn`, `FnMut`, and `FnOnce` traits.

Rust has **closures**. Closures are anonymous functions that you can save in variables or pass as arguments to other functions. 

You can create a closure in one place and run it in a different context. Unlike regular functions, closures can capture values from the scope where they are defined. 

---

## Capturing the Environment

Let's see how closures capture values from their environment. 

Imagine a T-shirt company that gives away free limited-edition shirts to people on its mailing list. Customers can save their favorite color in their profile. 
- If the winner has a favorite color listed, they get a shirt of that color.
- If the winner has no favorite color specified, they get whatever color the company currently has the most of.

To model this, we use an enum `ShirtColor` with variants `Red` and `Blue`. We represent inventory using an `Inventory` struct with a `shirts` vector. The `giveaway` method checks the user's preference and returns the shirt color.

**Listing 13-1 (src/main.rs):** *Shirt company giveaway situation*
```rust
#[derive(Debug, PartialEq, Copy, Clone)]
enum ShirtColor {
    Red,
    Blue,
}

struct Inventory {
    shirts: Vec<ShirtColor>,
}

impl Inventory {
    fn giveaway(&self, user_preference: Option<ShirtColor>) -> ShirtColor {
        user_preference.unwrap_or_else(|| self.most_stocked())
    }

    fn most_stocked(&self) -> ShirtColor {
        let mut num_red = 0;
        let mut num_blue = 0;

        for color in &self.shirts {
            match color {
                ShirtColor::Red => num_red += 1,
                ShirtColor::Blue => num_blue += 1,
            }
        }
        if num_red > num_blue {
            ShirtColor::Red
        } else {
            ShirtColor::Blue
        }
    }
}

fn main() {
    let store = Inventory {
        shirts: vec![ShirtColor::Blue, ShirtColor::Red, ShirtColor::Blue],
    };

    let user_pref1 = Some(ShirtColor::Red);
    let giveaway1 = store.giveaway(user_pref1);
    println!(
        "The user with preference {:?} gets {:?}",
        user_pref1, giveaway1
    );

    let user_pref2 = None;
    let giveaway2 = store.giveaway(user_pref2);
    println!(
        "The user with preference {:?} gets {:?}",
        user_pref2, giveaway2
    );
}
```

In `main`, `store` has two blue shirts and one red shirt left. We call `giveaway` for a user who wants red and a user with no preference.

### How `unwrap_or_else` Uses Closures

In the `giveaway` method, we call `unwrap_or_else` on `user_preference`. 
- `unwrap_or_else` takes one argument: a closure that takes no arguments and returns a value `T`.
- If the `Option` is `Some`, `unwrap_or_else` returns the value inside.
- If the `Option` is `None`, `unwrap_or_else` calls the closure and returns its result.

We pass the closure `|| self.most_stocked()` as the argument. The vertical pipes `||` contain the closure's parameters (none in this case). The body calls `self.most_stocked()`. 

When you run the code, it prints:

```console
$ cargo run
   Compiling shirt-company v0.1.0 (file:///projects/shirt-company)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.27s
     Running `target/debug/shirt-company`
The user with preference Some(Red) gets Red
The user with preference None gets Blue
```

The closure captures an immutable reference to the `self` `Inventory` instance and passes it to `unwrap_or_else`. Regular functions cannot capture their environment this way.

---

## Inferring and Annotating Closure Types

Closures are different from functions (`fn`) in how they handle types:
- Regular functions require explicit type annotations for parameters and return values because they form a public interface.
- Closures do not usually require type annotations. They are stored in variables and used locally without explicit interface declarations.

The compiler infers the parameter and return types of closures based on how they are used. However, you can add type annotations if you want to be explicit.

**Listing 13-2 (src/main.rs):** *Adding optional type annotations of the parameter and return value types in the closure*
```rust
    let expensive_closure = |num: u32| -> u32 {
        println!("calculating slowly...");
        thread::sleep(Duration::from_secs(2));
        num
    };
```

### Comparing Function and Closure Syntax

Here is how function syntax compares to different ways of writing a closure:

```rust
fn  add_one_v1   (x: u32) -> u32 { x + 1 }
let add_one_v2 = |x: u32| -> u32 { x + 1 };
let add_one_v3 = |x|             { x + 1 };
let add_one_v4 = |x|               x + 1  ;
```

- Line 1 shows a standard function.
- Line 2 shows a fully annotated closure.
- Line 3 removes the type annotations.
- Line 4 removes the curly brackets because the body has only one expression.

### Type Inference Locking

The compiler infers one concrete type for each closure parameter and return value. Once the compiler infers a type, it locks it in. 

*Note: This example does not compile yet.*

**Listing 13-3 (src/main.rs):** *Attempting to call a closure whose types are inferred with two different types*
```rust
    let example_closure = |x| x;

    let s = example_closure(String::from("hello"));
    let n = example_closure(5);
```

When we call `example_closure` with a `String`, the compiler infers that `x` is a `String`. When we try to call it with an integer `5` afterward, we get a type error because the type was already locked to `String`.

---

## Capturing References or Moving Ownership

Closures can capture values from their environment in three ways:
1. Borrowing immutably
2. Borrowing mutably
3. Taking ownership

The closure decides which method to use based on what its body does with the captured values.

### Capturing an Immutable Reference

**Listing 13-4 (src/main.rs):** *Defining and calling a closure that captures an immutable reference*
```rust
fn main() {
    let list = vec![1, 2, 3];
    println!("Before defining closure: {list:?}");

    let only_borrows = || println!("From closure: {list:?}");

    println!("Before calling closure: {list:?}");
    only_borrows();
    println!("After calling closure: {list:?}");
}
```

Because the closure only needs to read `list`, it captures an immutable reference. We can still access `list` before and after calling the closure.

### Capturing a Mutable Reference

**Listing 13-5 (src/main.rs):** *Defining and calling a closure that captures a mutable reference*
```rust
fn main() {
    let mut list = vec![1, 2, 3];
    println!("Before defining closure: {list:?}");

    let mut borrows_mutably = || list.push(7);

    borrows_mutably();
    println!("After calling closure: {list:?}");
}
```

Here, the closure modifies `list` by calling `list.push(7)`, so it captures a mutable reference.

### Forcing Ownership with `move`

If you want a closure to take ownership of its captured values even when it doesn't strictly need to, use the `move` keyword before the parameter list. This is often used when passing closures to new threads so the thread owns the data.

**Listing 13-6 (src/main.rs):** *Using `move` to force the closure for the thread to take ownership of `list`*
```rust
use std::thread;

fn main() {
    let list = vec![1, 2, 3];
    println!("Before defining closure: {list:?}");

    thread::spawn(move || println!("From thread: {list:?}"))
        .join()
        .unwrap();
}
```

The compiler requires `move` here because the new thread might outlive the main function. If the main function dropped `list` while the thread was still running, the reference would become invalid.

---

## Moving Captured Values Out of Closures and the `Fn` Traits

A closure body can do four things with captured values:
1. Move a captured value out of the closure.
2. Mutate the captured value.
3. Neither move nor mutate the value.
4. Capture nothing from the environment.

Depending on how a closure handles values, it automatically implements one or more of these `Fn` traits:
- **`FnOnce`**: Applies to closures that can be called at least once. All closures implement this. If a closure moves values out of its body, it implements **only** `FnOnce`.
- **`FnMut`**: Applies to closures that do not move captured values out of their body, but might mutate them. These can be called multiple times.
- **`Fn`**: Applies to closures that neither move nor mutate captured values, or capture nothing at all. These can be called multiple times concurrently.

### Example: `unwrap_or_else` and `FnOnce`

Let's look at `unwrap_or_else` on `Option<T>`:

```rust
impl<T> Option<T> {
    pub fn unwrap_or_else<F>(self, f: F) -> T
    where
        F: FnOnce() -> T
    {
        match self {
            Some(x) => x,
            None => f(),
        }
    }
}
```

The trait bound `F: FnOnce() -> T` specifies that `f` must be callable once, take no arguments, and return `T`. Because `unwrap_or_else` calls `f` at most once, it accepts all three kinds of closures.

### Example: `sort_by_key` and `FnMut`

The standard library method `sort_by_key` takes an `FnMut` closure because it calls the closure multiple times (once for each item in the slice).

**Listing 13-7 (src/main.rs):** *Using `sort_by_key` to order rectangles by width*
```rust
#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let mut list = [
        Rectangle { width: 10, height: 1 },
        Rectangle { width: 3, height: 5 },
        Rectangle { width: 7, height: 12 },
    ];

    list.sort_by_key(|r| r.width);
    println!("{list:#?}");
}
```

### Why `FnOnce` Fails with `sort_by_key`

*Note: This example does not compile yet.*

**Listing 13-8 (src/main.rs):** *Attempting to use an `FnOnce` closure with `sort_by_key`*
```rust
#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let mut list = [
        Rectangle { width: 10, height: 1 },
        Rectangle { width: 3, height: 5 },
        Rectangle { width: 7, height: 12 },
    ];

    let mut sort_operations = vec![];
    let value = String::from("closure called");

    list.sort_by_key(|r| {
        sort_operations.push(value);
        r.width
    });
    println!("{list:#?}");
}
```

This code fails because the closure moves `value` out of the environment into `sort_operations`. Because `value` can only be moved once, the closure only implements `FnOnce`. But `sort_by_key` requires an `FnMut` closure that can be called multiple times.

To fix this, we can capture a mutable reference to a counter instead of moving a value:

**Listing 13-9 (src/main.rs):** *Using an `FnMut` closure with `sort_by_key` is allowed.*
```rust
#[derive(Debug)]
struct Rectangle {
    width: u32,
    height: u32,
}

fn main() {
    let mut list = [
        Rectangle { width: 10, height: 1 },
        Rectangle { width: 3, height: 5 },
        Rectangle { width: 7, height: 12 },
    ];

    let mut num_sort_operations = 0;
    list.sort_by_key(|r| {
        num_sort_operations += 1;
        r.width
    });
    println!("{list:#?}, sorted in {num_sort_operations} operations");
}
```

Understanding `Fn` traits helps you design functions and types that work seamlessly with closures.
