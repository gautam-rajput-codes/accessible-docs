# Using Trait Objects to Abstract over Shared Behavior

> **In this page:**
> - What trait objects are and how they let you store values of different types in a single collection.
> - How to build a flexible GUI library using traits, structs, and trait objects (`Box<dyn Trait>`).
> - How dynamic dispatch works at runtime and how it compares to static dispatch with generics.

In Chapter 8, we learned that vectors can store elements of only one type. 

To work around this, we created a `SpreadsheetCell` enum in Listing 8-9. That enum had variants for integers, floats, and text. This let us store different types of data in each cell while keeping them in a single vector. 

That solution works well when all possible types are known when you compile your code.

However, sometimes you want library users to be able to add their own new types. 

Imagine building a graphical user interface (GUI) library. The library loops through a list of items and calls a `draw` method on each one. 

You might provide standard types like `Button` or `TextField`. But users of your library will want to create their own custom types, such as an `Image` or a `SelectBox`.

When writing the library, you cannot know all the types other programmers will create. 

Even so, your library needs to:
1. Track many values of different types.
2. Call a `draw` method on each value.
3. Trust that any given value provides that method.

In languages with object-oriented inheritance (like Java or C++), you might define a `Component` class with a `draw` method. Other classes like `Button` or `Image` would inherit from `Component` and override `draw`. 

Rust does not use inheritance. Instead, Rust uses traits and **trait objects** to achieve this behavior.

---

## Defining a Trait for Common Behavior

To give our GUI library the behavior it needs, we define a trait named `Draw` with a `draw` method. 

Then, we store **trait objects** in our vector. 

A **trait object** points to two things at runtime:
1. An instance of a type that implements the specified trait.
2. A vtable (virtual method table) used to look up trait methods on that type at runtime.

To create a trait object, you combine:
- A pointer (such as a reference `&` or a `Box<T>` smart pointer).
- The `dyn` keyword.
- The name of the trait (for example, `Box<dyn Draw>`).

*(We discuss why trait objects require pointers in Chapter 20 under [Dynamically Sized Types and the `Sized` Trait][dynamically-sized].)*

Unlike objects in other programming languages, Rust trait objects cannot store extra data fields directly inside the trait object itself. Their specific purpose is to provide abstraction over shared behavior.

### The `Draw` Trait and `Screen` Struct

**Listing 18-3 (src/lib.rs):** *Definition of the `Draw` trait*
```rust
pub trait Draw {
    fn draw(&self);
}
```

Next, we define a `Screen` struct that holds a vector of trait objects.

**Listing 18-4 (src/lib.rs):** *Definition of the `Screen` struct with a `components` field holding a vector of trait objects that implement the `Draw` trait*
```rust
pub struct Screen {
    pub components: Vec<Box<dyn Draw>>,
}
```

This vector holds `Box<dyn Draw>` items. Any type placed inside a `Box` can go into this vector as long as it implements the `Draw` trait.

Now, we add a `run` method to the `Screen` struct. This method calls `draw` on every component in the list.

**Listing 18-5 (src/lib.rs):** *A `run` method on `Screen` that calls the `draw` method on each component*
```rust
impl Screen {
    pub fn run(&self) {
        for component in self.components.iter() {
            component.draw();
        }
    }
}
```

---

## Trait Objects vs. Generics and Trait Bounds

You might wonder how this differs from using generics and trait bounds. 

A generic type parameter can only represent **one** concrete type at a time. 

For example, we could define `Screen` using generics and trait bounds like this:

**Listing 18-6 (src/lib.rs):** *An alternate implementation of the `Screen` struct and its `run` method using generics and trait bounds*
```rust
pub struct Screen<T: Draw> {
    pub components: Vec<T>,
}

impl<T> Screen<T>
where
    T: Draw,
{
    pub fn run(&self) {
        for component in self.components.iter() {
            component.draw();
        }
    }
}
```

Using generics restricts your `Screen` instance to a list of components that are **all the same type** (for example, all `Button` or all `TextField`). 

If your collection always uses the same type, use generics and trait bounds. The compiler will optimize (monomorphize) the code for that specific type at compile time.

On the other hand, trait objects let a single `Screen` instance mix different types in the same vector (such as a `Box<Button>` and a `Box<SelectBox>`).

---

## Implementing the Trait on Concrete Types

Let's look at how users implement the `Draw` trait on their own structs. 

First, our library provides a `Button` struct:

**Listing 18-7 (src/lib.rs):** *A `Button` struct that implements the `Draw` trait*
```rust
pub struct Button {
    pub width: u32,
    pub height: u32,
    pub label: String,
}

impl Draw for Button {
    fn draw(&self) {
        // code to actually draw a button
    }
}
```

Other components have different fields. For example, a `TextField` might have `width`, `height`, `label`, and a `placeholder` field. 

Each component implements `Draw` with its own custom drawing code inside the `draw` method. A `Button` might also have extra methods (like click handlers) that do not apply to text fields.

Now, imagine another programmer writing a separate crate who wants to add a `SelectBox` component:

**Listing 18-8 (src/main.rs):** *Another crate using `gui` and implementing the `Draw` trait on a `SelectBox` struct*
```rust
use gui::Draw;

struct SelectBox {
    width: u32,
    height: u32,
    options: Vec<String>,
}

impl Draw for SelectBox {
    fn draw(&self) {
        // code to actually draw a select box
    }
}
```

### Using Different Types Together in `main`

The library user can now create a `Screen` instance containing both a `SelectBox` and a `Button`. Each item is wrapped in a `Box` to form a trait object.

**Listing 18-9 (src/main.rs):** *Using trait objects to store values of different types that implement the same trait*
```rust
use gui::{Button, Screen};

fn main() {
    let screen = Screen {
        components: vec![
            Box::new(SelectBox {
                width: 75,
                height: 10,
                options: vec![
                    String::from("Yes"),
                    String::from("Maybe"),
                    String::from("No"),
                ],
            }),
            Box::new(Button {
                width: 50,
                height: 10,
                label: String::from("OK"),
            }),
        ],
    };

    screen.run();
}
```

When we wrote the library, we did not know about `SelectBox`. Yet the `Screen` struct successfully draws it because `SelectBox` implements the `Draw` trait.

---

## Compile-Time Safety and Duck Typing

This pattern is similar to **duck typing** in dynamically typed languages: *If it walks like a duck and quacks like a duck, it must be a duck!*

In our `run` method, `Screen` does not need to know the concrete type of each component. It does not check if an item is a `Button` or a `SelectBox`; it simply calls the `draw` method.

Unlike dynamic languages, Rust checks everything at **compile time**. If a type does not implement the required trait, Rust refuses to compile the code.

For example, if you try to put a `String` into the screen components vector:

**Listing 18-10 (src/main.rs):** *Attempting to use a type that doesn’t implement the trait object’s trait*
```rust,ignore,does_not_compile
use gui::Screen;

fn main() {
    let screen = Screen {
        components: vec![Box::new(String::from("Hi"))],
    };

    screen.run();
}
```
*Note: This example does not compile yet.*

Rust rejects this code and produces an error because `String` does not implement `Draw`:

```console
$ cargo run
   Compiling gui v0.1.0 (file:///projects/gui)
error[E0277]: the trait bound `String: Draw` is not satisfied
  --> src/main.rs:5:26
   |
 5 |         components: vec![Box::new(String::from("Hi"))],
   |                          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^ the trait `Draw` is not implemented for `String`
   |
help: the trait `Draw` is implemented for `Button`
   --> src/lib.rs:23:1
   |
23 | impl Draw for Button {
   | ^^^^^^^^^^^^^^^^^^^^
   = note: required for the cast from `Box<String>` to `Box<dyn Draw>`

For more information about this error, try `rustc --explain E0277`.
error: could not compile `gui` (bin "gui") due to 1 previous error
```

This error ensures you either pass the correct component types or implement the `Draw` trait for your type.

---

## Performing Dynamic Dispatch

In Chapter 10, we discussed **monomorphization**. When you use generics, the compiler generates specialized, non-generic code for every concrete type you use. 

This process results in **static dispatch**, where the compiler knows the exact method being called at compile time.

When you use trait objects, Rust uses **dynamic dispatch**:
1. The compiler cannot know all types that might be used with trait objects at compile time.
2. At runtime, Rust uses the pointers inside the trait object to look up and call the correct method.

### Trade-offs of Dynamic Dispatch

- **Runtime Cost:** Looking up methods at runtime incurs a small performance cost that static dispatch avoids.
- **Inlining Limitations:** Dynamic dispatch prevents the compiler from inlining method calls, which can block certain compiler optimizations.
- **Dyn Compatibility:** Rust enforces rules on which traits can be used as trait objects (known as *dyn compatibility*).

In exchange for these trade-offs, trait objects give your code incredible flexibility, allowing you to store and process heterogeneous collections of types written by different authors.

[performance-of-code-using-generics]: ch10-01-syntax.html#performance-of-code-using-generics
[dynamically-sized]: ch20-03-advanced-types.html#dynamically-sized-types-and-the-sized-trait
[dyn-compatibility]: https://doc.rust-lang.org/reference/items/traits.html#dyn-compatibility
