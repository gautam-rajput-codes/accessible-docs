# Advanced Traits

> **In this page:**
> - Learn how to define associated types in traits and how they differ from generics.
> - Explore operator overloading and default generic type parameters.
> - Discover how to disambiguate identically named methods, use supertraits, and apply the newtype pattern.

In Chapter 10, we introduced traits to define shared behavior. Now, we will cover advanced trait details.

---

## Defining Traits with Associated Types

_Associated types_ connect a type placeholder with a trait. Trait methods can use these placeholder types in their signatures. 

When a type implements the trait, it specifies the concrete type to use instead of the placeholder. This allows us to define a trait that uses types without knowing their exact types until implementation time.

### The `Iterator` Trait Example

The standard library provides the `Iterator` trait, which uses an associated type named `Item`. `Item` stands in for the type of values that the iterator produces.

**Listing 20-13:** *The definition of the `Iterator` trait that has an associated type `Item`*
```rust
pub trait Iterator {
    type Item;

    fn next(&mut self) -> Option<Self::Item>;
}
```

The `Item` type is a placeholder. The `next` method returns `Option<Self::Item>`. 

When a type implements `Iterator`, it specifies the concrete type for `Item`. For example, a `Counter` struct might set `Item` to `u32`:

**src/lib.rs:**
*Note: This example does not compile yet.*
```rust
impl Iterator for Counter {
    type Item = u32;

    fn next(&mut self) -> Option<Self::Item> {
        // --snip--
```

### Associated Types vs. Generics

You might wonder why we use associated types instead of generics. For example, we could define `Iterator` using generics like this:

**Listing 20-14:** *A hypothetical definition of the `Iterator` trait using generics*
```rust
pub trait Iterator<T> {
    fn next(&mut self) -> Option<T>;
}
```

The key difference is how implementations and method calls work:
- **With generics:** We can implement `Iterator<String> for Counter` and `Iterator<u32> for Counter` multiple times. When calling `next`, we must annotate types to tell Rust which implementation to use.
- **With associated types:** A type can only implement a trait once because there is only one `Item` placeholder per implementation. We do not need to annotate types every time we call `next`.

Associated types form part of the trait contract. Implementors must provide a concrete type for every associated type.

---

## Using Default Generic Parameters and Operator Overloading

When using generic type parameters, we can specify a default concrete type. This allows implementors to omit the type parameter if the default works for them. 

We specify a default type using the `<PlaceholderType = ConcreteType>` syntax.

### Operator Overloading

Operator overloading lets you customize how operators (like `+`) behave for custom types. 

Rust does not let you create arbitrary new operators, but you can overload existing operators in `std::ops` by implementing their traits.

For example, we can overload the `+` operator for a `Point` struct by implementing the `Add` trait:

**Listing 20-15 (src/main.rs):** *Implementing the `Add` trait to overload the `+` operator for `Point` instances*
```rust
use std::ops::Add;

#[derive(Debug, Copy, Clone, PartialEq)]
struct Point {
    x: i32,
    y: i32,
}

impl Add for Point {
    type Output = Point;

    fn add(self, other: Point) -> Point {
        Point {
            x: self.x + other.x,
            y: self.y + other.y,
        }
    }
}

fn main() {
    assert_eq!(
        Point { x: 1, y: 0 } + Point { x: 2, y: 3 },
        Point { x: 3, y: 3 }
    );
}
```

The `Add` trait has an associated type named `Output` that sets the return type of the `add` method.

### Default Generic Parameters in `Add`

The definition of the `Add` trait in the standard library uses a default generic parameter:

```rust
trait Add<Rhs=Self> {
    type Output;

    fn add(self, rhs: Rhs) -> Self::Output;
}
```

The `Rhs` parameter stands for "right-hand side". It defines the type of the `rhs` parameter in the `add` method. 

If we do not specify `Rhs` when implementing `Add`, it defaults to `Self` (the type implementing the trait).

### Customizing `Rhs`

Sometimes we want to add two different types together. For example, we can add `Millimeters` and `Meters` by implementing `Add` with a custom `Rhs` type:

**Listing 20-16 (src/lib.rs):** *Implementing the `Add` trait on `Millimeters` to add `Millimeters` and `Meters`*
```rust
use std::ops::Add;

struct Millimeters(u32);
struct Meters(u32);

impl Add<Meters> for Millimeters {
    type Output = Millimeters;

    fn add(self, other: Meters) -> Millimeters {
        Millimeters(self.0 + (other.0 * 1000))
    }
}
```

### Why Use Default Generic Parameters?

Default type parameters serve two main purposes:
1. **Extension:** Adding a type parameter to an existing trait without breaking old code.
2. **Customization:** Allowing specialized behavior in rare cases while keeping common use cases simple.

---

## Disambiguating Between Identically Named Methods

Rust allows:
- Two different traits to have methods with the same name.
- Implementing both traits on the same type.
- Implementing a method directly on the type with the same name as trait methods.

When methods share names, you must tell Rust which one to call.

### Example with Identically Named Methods

Consider two traits, `Pilot` and `Wizard`, both having a `fly` method. We implement both on a `Human` struct that also has its own `fly` method:

**Listing 20-17 (src/main.rs):** *Two traits are defined to have a `fly` method and are implemented on the `Human` type, and a `fly` method is implemented on `Human` directly.*
```rust
trait Pilot {
    fn fly(&self);
}

trait Wizard {
    fn fly(&self);
}

struct Human;

impl Pilot for Human {
    fn fly(&self) {
        println!("This is your captain speaking.");
    }
}

impl Wizard for Human {
    fn fly(&self) {
        println!("Up!");
    }
}

impl Human {
    fn fly(&self) {
        println!("*waving arms furiously*");
    }
}
```

When we call `fly` on a `Human` instance, Rust defaults to the method implemented directly on `Human`:

**Listing 20-18 (src/main.rs):** *Calling `fly` on an instance of `Human`*
```rust
fn main() {
    let person = Human;
    person.fly();
}
```

Running this prints `*waving arms furiously*`.

### Calling Specific Trait Methods

To call the `fly` method from `Pilot` or `Wizard`, use explicit syntax:

**Listing 20-19 (src/main.rs):** *Specifying which trait’s `fly` method we want to call*
```rust
fn main() {
    let person = Human;
    Pilot::fly(&person);
    Wizard::fly(&person);
    person.fly();
}
```

Output:
```console
$ cargo run
   Compiling traits-example v0.1.0 (file:///projects/traits-example)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.46s
     Running `target/debug/traits-example`
This is your captain speaking.
Up!
*waving arms furiously*
```

### Fully Qualified Syntax for Associated Functions

Methods that take `self` allow Rust to figure out which trait to use based on the receiver type. 

However, associated functions (which do not take `self`) do not have a receiver. If multiple traits or types define an associated function with the same name, Rust needs fully qualified syntax.

Consider an `Animal` trait and a `Dog` struct that both define an associated function `baby_name`:

**Listing 20-20 (src/main.rs):** *A trait with an associated function and a type with an associated function of the same name that also implements the trait*
```rust
trait Animal {
    fn baby_name() -> String;
}

struct Dog;

impl Dog {
    fn baby_name() -> String {
        String::from("Spot")
    }
}

impl Animal for Dog {
    fn baby_name() -> String {
        String::from("puppy")
    }
}

fn main() {
    println!("A baby dog is called a {}", Dog::baby_name());
}
```

Calling `Dog::baby_name()` calls the function on `Dog`, printing `Spot`. 

If we try to call the `Animal` trait version directly like this:

**Listing 20-21 (src/main.rs):** *Attempting to call the `baby_name` function from the `Animal` trait, but Rust doesn’t know which implementation to use*
*Note: This example does not compile yet.*
```rust
fn main() {
    println!("A baby dog is called a {}", Animal::baby_name());
}
```

Rust gives a compilation error because there is no `self` parameter to determine the type. 

To fix this, use **fully qualified syntax**:

**Listing 20-22 (src/main.rs):** *Using fully qualified syntax to specify that we want to call the `baby_name` function from the `Animal` trait as implemented on `Dog`*
```rust
fn main() {
    println!("A baby dog is called a {}", <Dog as Animal>::baby_name());
}
```

The general form of fully qualified syntax is:
```rust
<Type as Trait>::function(receiver_if_method, next_arg, ...);
```

You only need fully qualified syntax when multiple implementations share a name and Rust needs help identifying which one to call.

---

## Using Supertraits

Sometimes a trait definition depends on another trait. This is called a **supertrait**. 

To implement your trait, a type must also implement the supertrait. This allows your trait to use the associated items of the supertrait.

### Example of a Supertrait

Suppose we want an `OutlinePrint` trait with an `outline_print` method that frames text in asterisks. We want to use the `to_string` method, which requires the standard library's `Display` trait.

We specify `OutlinePrint: Display`:

**Listing 20-23 (src/main.rs):** *Implementing the `OutlinePrint` trait that requires the functionality from `Display`*
```rust
use std::fmt;

trait OutlinePrint: fmt::Display {
    fn outline_print(&self) {
        let output = self.to_string();
        let len = output.len();
        println!("{}", "*".repeat(len + 4));
        println!("*{}*", " ".repeat(len + 2));
        println!("* {output} *");
        println!("*{}*", " ".repeat(len + 2));
        println!("{}", "*".repeat(len + 4));
    }
}
```

If we try to implement `OutlinePrint` on a struct `Point` that does not implement `Display`:

**src/main.rs:**
*Note: This example does not compile yet.*
```rust
struct Point {
    x: i32,
    y: i32,
}

impl OutlinePrint for Point {}
```

Rust returns an error stating that `Display` is required. To fix this, we implement `Display` for `Point`:

**src/main.rs:**
```rust
use std::fmt;

impl fmt::Display for Point {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "({}, {})", self.x, self.y)
    }
}
```

Once `Display` is implemented, `OutlinePrint` compiles successfully.

---

## Implementing External Traits with the Newtype Pattern

The **orphan rule** states that we can only implement a trait on a type if either the trait, the type, or both are local to our crate. 

We cannot directly implement an external trait (like `Display`) on an external type (like `Vec<T>`).

### The Newtype Pattern Solution

We can bypass this restriction using the **newtype pattern**. This involves creating a new tuple struct with a single field that wraps the external type. 

Because our wrapper struct is local to our crate, we can implement the external trait on it. 

- There is no runtime performance penalty.
- The wrapper type is removed at compile time.

### Example: Implementing `Display` for `Vec<T>`

To implement `Display` on `Vec<String>`, we wrap it in a `Wrapper` struct:

**Listing 20-24 (src/main.rs):** *Creating a `Wrapper` type around `Vec<String>` to implement `Display`*
```rust
use std::fmt;

struct Wrapper(Vec<String>);

impl fmt::Display for Wrapper {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "[{}]", self.0.join(", "))
    }
}

fn main() {
    let w = Wrapper(vec![String::from("hello"), String::from("world")]);
    println!("w = {w}");
}
```

`self.0` accesses the inner `Vec<String>` inside the tuple struct.

### Trade-offs of the Newtype Pattern

The downside is that `Wrapper` is a new type and does not automatically inherit the methods of `Vec<T>`. To delegate methods or give the wrapper full access, you can implement the `Deref` trait or write manual forwarding methods.
