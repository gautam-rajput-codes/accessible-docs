# Defining Shared Behavior with Traits

> **In this page:**
> - How to define traits to share behavior across different types.
> - How to implement traits and use default implementations.
> - How to use trait bounds and `where` clauses to write flexible generic functions.

A _trait_ defines functionality that a specific type has and can share with other types. Traits let us define shared behavior in an abstract way. We can use _trait bounds_ to specify that a generic type can be any type that has certain behaviors.

> Note: Traits are similar to interfaces in other programming languages, with a few differences.

## Defining a Trait

A type’s behavior consists of the methods we can call on that type. Different types share the same behavior if we can call the same methods on all of them. Trait definitions group method signatures together to define a set of behaviors for a specific purpose.

Imagine we have multiple structs that hold text:
- `NewsArticle`: holds a news story filed in a location.
- `SocialPost`: holds up to 280 characters plus metadata (whether it is a new post, a repost, or a reply).

We want to build a media aggregator library crate named `aggregator`. It displays summaries of data from `NewsArticle` or `SocialPost`. To do this, we request a summary by calling a `summarize` method on an instance. 

**Listing 10-12 (src/lib.rs):** *A `Summary` trait that consists of the behavior provided by a `summarize` method*
```rust
pub trait Summary {
    fn summarize(&self) -> String;
}
```

We declare a trait using the `trait` keyword followed by the trait name, `Summary`. We make it `pub` so other crates can use it. Inside the curly brackets, we declare method signatures that describe the behaviors. Here, that is `fn summarize(&self) -> String`.

Instead of a method body, we use a semicolon. Each type implementing this trait must provide its own custom method body. The Rust compiler enforces that any type implementing `Summary` must define the `summarize` method with this exact signature.

A trait can have multiple methods. Each method signature ends with a semicolon on its own line.

## Implementing a Trait on a Type

Now we can implement the `Summary` trait on our types.

**Listing 10-13 (src/lib.rs):** *Implementing the `Summary` trait on the `NewsArticle` and `SocialPost` types*
```rust
pub struct NewsArticle {
    pub headline: String,
    pub location: String,
    pub author: String,
    pub content: String,
}

impl Summary for NewsArticle {
    fn summarize(&self) -> String {
        format!("{}, by {} ({})", self.headline, self.author, self.location)
    }
}

pub struct SocialPost {
    pub username: String,
    pub content: String,
    pub reply: bool,
    pub repost: bool,
}

impl Summary for SocialPost {
    fn summarize(&self) -> String {
        format!("{}: {}", self.username, self.content)
    }
}
```

To implement a trait on a type:
1. Write `impl`, followed by the trait name (`Summary`).
2. Write the `for` keyword, followed by the type name (`NewsArticle` or `SocialPost`).
3. Inside curly brackets, provide the method implementation.

Users of our crate can call trait methods on instances just like regular methods. However, users must bring both the type and the trait into scope. For example:

```rust
use aggregator::{SocialPost, Summary};

fn main() {
    let post = SocialPost {
        username: String::from("horse_ebooks"),
        content: String::from(
            "of course, as you probably already know, people",
        ),
        reply: false,
        repost: false,
    };

    println!("1 new post: {}", post.summarize());
}
```

This code prints `1 new post: horse_ebooks: of course, as you probably already know, people`.

### The Orphan Rule

Other crates can also bring the `Summary` trait into scope to implement it on their own types. 

However, there is an important rule: **We can implement a trait on a type only if either the trait or the type (or both) are local to our crate.**
- For example, we can implement the standard library trait `Display` on our custom type `SocialPost` because `SocialPost` is local to our crate.
- We can implement our `Summary` trait on `Vec<T>` because `Summary` is local to our crate.
- But we cannot implement an external trait on an external type. For example, we cannot implement `Display` on `Vec<T>` in our crate because both are defined in the standard library.

This restriction is called _coherence_, specifically the _orphan rule_. This rule ensures that other people's code cannot break your code, and vice versa. Without it, two crates could implement the same trait for the same type, and Rust would not know which one to use.

## Using Default Implementations

Sometimes you want default behavior for some or all methods in a trait. When you implement the trait on a type, you can keep or override each default method.

**Listing 10-14 (src/lib.rs):** *Defining a `Summary` trait with a default implementation of the `summarize` method*
```rust
pub trait Summary {
    fn summarize(&self) -> String {
        String::from("(Read more...)")
    }
}
```

To use this default implementation for `NewsArticle`, we write an empty `impl` block:

```rust
impl Summary for NewsArticle {}
```

Even though we did not write `summarize` inside `NewsArticle`, we can still call it because of the default implementation:

```rust
    let article = NewsArticle {
        headline: String::from("Penguins win the Stanley Cup Championship!"),
        location: String::from("Pittsburgh, PA, USA"),
        author: String::from("Iceburgh"),
        content: String::from(
            "The Pittsburgh Penguins once again are the best \
             hockey team in the NHL.",
        ),
    };

    println!("New article available! {}", article.summarize());
```

This code prints `New article available! (Read more...)`.

Overriding a default implementation uses the exact same syntax as implementing a method without a default. For example, our earlier implementation on `SocialPost` overrides the default.

Default implementations can also call other methods in the same trait, even if those other methods do not have default implementations. This lets a trait provide a lot of functionality while requiring implementors to write only a small part of it.

For example, we can define `Summary` so that `summarize_author` is required, and `summarize` has a default implementation calling `summarize_author`:

```rust
pub trait Summary {
    fn summarize_author(&self) -> String;

    fn summarize(&self) -> String {
        format!("(Read more from {}...)", self.summarize_author())
    }
}
```

To use this version, we only implement `summarize_author` for `SocialPost`:

```rust
impl Summary for SocialPost {
    fn summarize_author(&self) -> String {
        format!("@{}", self.username)
    }
}
```

Now we can call `summarize` on `SocialPost` instances, and Rust uses the default implementation which calls `summarize_author`:

```rust
    let post = SocialPost {
        username: String::from("horse_ebooks"),
        content: String::from(
            "of course, as you probably already know, people",
        ),
        reply: false,
        repost: false,
    };

    println!("1 new post: {}", post.summarize());
```

This code prints `1 new post: (Read more from @horse_ebooks...)`.

*Note: You cannot call a default implementation from an overriding implementation of that same method.*

## Using Traits as Parameters

We can use traits to define functions that accept many different types. We use the `impl Trait` syntax on a function parameter:

```rust
pub fn notify(item: &impl Summary) {
    println!("Breaking news! {}", item.summarize());
}
```

Instead of a concrete type, we specify `impl` and the trait name. This parameter accepts any type that implements `Summary`. Inside `notify`, we can call any method from the `Summary` trait, such as `summarize`. 

If you pass a type that does not implement `Summary` (like a `String` or an `i32`), the code will fail to compile.

### Trait Bound Syntax

The `impl Trait` syntax is convenient syntax sugar for a longer form known as a _trait bound_:

```rust
pub fn notify<T: Summary>(item: &T) {
    println!("Breaking news! {}", item.summarize());
}
```

This longer form uses generic type parameters with a trait bound after a colon inside angle brackets. 

When should you use which?
- `impl Trait` is concise and great for simple cases.
- Trait bound syntax is necessary for more complex situations.

For example, suppose we have two parameters that implement `Summary`:
- With `impl Trait`:
  ```rust
  pub fn notify(item1: &impl Summary, item2: &impl Summary) {
  ```
  This allows `item1` and `item2` to have **different** types (as long as both implement `Summary`).
- With trait bounds:
  ```rust
  pub fn notify<T: Summary>(item1: &T, item2: &T) {
  ```
  This forces `item1` and `item2` to have the **exact same** concrete type.

### Multiple Trait Bounds with the `+` Syntax

You can specify more than one trait bound using the `+` syntax. For example, if `item` must implement both `Summary` and `Display`:

Using `impl Trait`:
```rust
pub fn notify(item: &(impl Summary + Display)) {
```

Using generic trait bounds:
```rust
pub fn notify<T: Summary + Display>(item: &T) {
```

With both traits specified, `notify` can call `summarize` and use `{}` formatting.

### Clearer Trait Bounds with `where` Clauses

Using too many trait bounds can make function signatures hard to read because the bounds sit between the function name and its parameter list. 

Instead of writing this:
```rust
fn some_function<T: Display + Clone, U: Clone + Debug>(t: &T, u: &U) -> i32 {
```

You can use a `where` clause after the function signature:
```rust
fn some_function<T, U>(t: &T, u: &U) -> i32
where
    T: Display + Clone,
    U: Clone + Debug,
{
```

This keeps the function name, parameter list, and return type close together and easy to read.

## Returning Types That Implement Traits

You can also use the `impl Trait` syntax in the return position to return a value that implements a trait:

```rust
fn returns_summarizable() -> impl Summary {
    SocialPost {
        username: String::from("horse_ebooks"),
        content: String::from(
            "of course, as you probably already know, people",
        ),
        reply: false,
        repost: false,
    }
}
```

This specifies that `returns_summarizable` returns some type implementing `Summary` without naming the concrete type. Callers do not need to know that it is a `SocialPost`.

This is especially useful with closures and iterators (covered in Chapter 13), where types are very long or only known to the compiler.

### Limitation of `impl Trait` in Return Positions

You can only use `impl Trait` in return positions if you return a **single** type. For example, returning either a `NewsArticle` or a `SocialPost` based on a condition will not work:

*Note: This example does not compile yet.*
```rust
fn returns_summarizable(switch: bool) -> impl Summary {
    if switch {
        NewsArticle {
            headline: String::from(
                "Penguins win the Stanley Cup Championship!",
            ),
            location: String::from("Pittsburgh, PA, USA"),
            author: String::from("Iceburgh"),
            content: String::from(
                "The Pittsburgh Penguins once again are the best \
                 hockey team in the NHL.",
            ),
        }
    } else {
        SocialPost {
            username: String::from("horse_ebooks"),
            content: String::from(
                "of course, as you probably already know, people",
            ),
            reply: false,
            repost: false,
        }
    }
}
```

Returning different types from an `if` and `else` branch is restricted due to how `impl Trait` works in the compiler. We will cover how to handle this in Chapter 18 ("Using Trait Objects to Abstract over Shared Behavior").

## Using Trait Bounds to Conditionally Implement Methods

By using trait bounds on generic `impl` blocks, we can implement methods conditionally for types that meet certain trait requirements.

**Listing 10-15 (src/lib.rs):** *Conditionally implementing methods on a generic type depending on trait bounds*
```rust
use std::fmt::Display;

struct Pair<T> {
    x: T,
    y: T,
}

impl<T> Pair<T> {
    fn new(x: T, y: T) -> Self {
        Self { x, y }
    }
}

impl<T: Display + PartialOrd> Pair<T> {
    fn cmp_display(&self) {
        if self.x >= self.y {
            println!("The largest member is x = {}", self.x);
        } else {
            println!("The largest member is y = {}", self.y);
        }
    }
}
```
- `Pair<T>` always implements `new`. (`Self` is a type alias for `Pair<T>`.)
- `Pair<T>` only implements `cmp_display` if its inner type `T` implements both `PartialOrd` (for comparisons) and `Display` (for printing).

### Blanket Implementations

We can also conditionally implement a trait for any type that implements another trait. These are called **blanket implementations**, and the standard library uses them extensively.

For example, the standard library implements the `ToString` trait on any type that implements the `Display` trait:

```rust
impl<T: Display> ToString for T {
    // --snip--
}
```

Because of this blanket implementation, you can call the `to_string` method on any type that implements `Display`. For example, integers implement `Display`, so you can convert them to strings:

```rust
let s = 3.to_string();
```

Blanket implementations appear in the trait documentation under the "Implementors" section.

### Summary

Traits and trait bounds let us write code with generic type parameters to reduce duplication while guaranteeing that types have required behaviors. 
- In dynamically typed languages, calling a missing method causes a runtime error. 
- Rust catches these errors at compile time so you can fix them before running your code. 
- Compile-time checking also improves performance without losing the flexibility of generics.
