# Advanced Types

> **In this page:**
> - Learn how newtypes provide type safety, enforce units, and hide internal implementation details.
> - Use type aliases to give existing types shorter names and reduce code repetition.
> - Understand the never type (`!`) for functions that never return and match arms that diverge.
> - Explore dynamically sized types (DSTs) and the `Sized` trait.

The Rust type system has advanced features that we have mentioned previously. In this section, we will cover:
1. **Newtypes**: Using wrapper types for safety and abstraction.
2. **Type aliases**: Giving existing types new names to reduce repetition.
3. **The never type (`!`)**: Representing computations that never return.
4. **Dynamically sized types**: Working with types whose sizes are only known at runtime.

<!-- Old headings. Do not remove or links may break. -->

<a id="using-the-newtype-pattern-for-type-safety-and-abstraction"></a>

## Type Safety and Abstraction with the Newtype Pattern

This section builds on the newtype pattern. The newtype pattern wraps a type inside a tuple struct. It is useful for tasks such as:
- Statically enforcing that values of different units (like millimeters and meters) are never mixed up.
- Abstracting away internal implementation details by exposing a different public API.

### Hiding Implementation Details

You can use a newtype to hide how data is stored internally. For example, suppose you provide a `People` type that wraps a `HashMap<i32, String>` (storing person IDs and names). 

Users of your `People` type will only interact with the public methods you provide (such as adding a name). They do not need to know that your code uses an `i32` ID internally. This is a lightweight way to achieve encapsulation.

<!-- Old headings. Do not remove or links may break. -->

<a id="creating-type-synonyms-with-type-aliases"></a>

## Type Synonyms and Type Aliases

Rust lets you declare a **type alias** to give an existing type another name using the `type` keyword. 

For example, we can create an alias `Kilometers` for `i32`:

```rust
type Kilometers = i32;
```

Unlike newtypes (which create brand-new, distinct types), a type alias is just a synonym. Values of type `Kilometers` are treated as exact equivalents to `i32`.

```rust
type Kilometers = i32;

let x: i32 = 5;
let y: Kilometers = 5;

println!("x + y = {}", x + y);
```

Because `Kilometers` and `i32` are the same type, you can add them together and pass `Kilometers` into functions that expect an `i32`. However, you do not get extra type safety; the compiler will not catch accidental mixing of `Kilometers` and `i32`.

### Reducing Repetition with Type Aliases

The main benefit of type aliases is reducing repetition for long, verbose types. For example, imagine writing this complex type repeatedly:

```rust
Box<dyn Fn() + Send + 'static>
```

**Listing 20-25:** *Using a long type in many places*
*(Note: This example contains snippet comments and illustrates repetition.)*

```rust
let f: Box<dyn Fn() + Send + 'static> = Box::new(|| println!("hi"));

fn takes_long_type(f: Box<dyn Fn() + Send + 'static>) {
    // --snip--
}

fn returns_long_type() -> Box<dyn Fn() + Send + 'static> {
    // --snip--
}
```

We can define a type alias named `Thunk` to make this code much cleaner:

**Listing 20-26:** *Introducing a type alias, `Thunk`, to reduce repetition*

```rust
type Thunk = Box<dyn Fn() + Send + 'static>;

let f: Thunk = Box::new(|| println!("hi"));

fn takes_long_type(f: Thunk) {
    // --snip--
}

fn returns_long_type() -> Thunk {
    // --snip--
}
```

This code is much easier to read and write. 

### Type Aliases in the Standard Library

Type aliases are also commonly used with `Result<T, E>`. For example, the `std::io` module has many functions that return a `Result<T, E>` where the error type is always `std::io::Error`. 

The standard library defines this type alias in `std::io`:

```rust
type Result<T> = std::result::Result<T, std::io::Error>;
```

Because of this alias, functions in the `Write` trait can be written concisely as:

```rust
pub trait Write {
    fn write(&mut self, buf: &[u8]) -> Result<usize>;
    fn flush(&mut self) -> Result<()>;

    fn write_all(&mut self, buf: &[u8]) -> Result<()>;
    fn write_fmt(&mut self, fmt: fmt::Arguments) -> Result<()>;
}
```

This alias saves typing and provides a consistent interface across the entire `std::io` module. Because it is an alias, you can use all standard `Result` methods and operators (like `?`) with it.

## The Never Type That Never Returns

Rust has a special type written as `!`. In type theory, it is called the **empty type** because it has no values. We call it the **never type** because it stands in for the return type of functions that never return.

```rust
fn bar() -> ! {
    // --snip--
}
```

We read this as: "The function `bar` returns never." Functions that return never are called **diverging functions**. Since you cannot create a value of type `!`, the function `bar` can never return normally.

### Why is the Never Type Useful?

Consider this code from the guessing game:

**Listing 20-27:** *A `match` with an arm that ends in `continue`*

```rust
let guess: u32 = match guess.trim().parse() {
    Ok(num) => num,
    Err(_) => continue,
};
```

In Rust, all arms of a `match` expression must return the same type. For example, returning an integer in one arm and a string in another causes a compilation error because `guess` can only have one type.

So how can one arm return a `u32` while the `Err` arm ends with `continue`?

The answer is that `continue` has the type `!`. When Rust calculates the type of `guess`, it looks at `u32` and `!`. Because `!` can never produce a value, Rust allows the overall type of `guess` to be `u32`.

Expressions of type `!`:
- Can be coerced into any other type.
- Do not return a value; instead, they alter control flow (such as restarting a loop with `continue`, ending the program with `panic!`, or running an infinite loop).

For example, `panic!` also has type `!`:

```rust
impl<T> Option<T> {
    pub fn unwrap(self) -> T {
        match self {
            Some(val) => val,
            None => panic!("called `Option::unwrap()` on a `None` value"),
        }
    }
}
```

Here, `val` is type `T` and `panic!` is type `!`, so the overall match expression evaluates to `T`.

An infinite loop also has type `!`:

```rust
print!("forever ");

loop {
    print!("and ever ");
}
```

## Dynamically Sized Types and the `Sized` Trait

Rust needs to know how much memory to allocate for every value of a given type at compile time. However, Rust also supports **dynamically sized types** (often called **DSTs** or unsized types), whose sizes are only known at runtime.

### The `str` Type

Consider the `str` type (not string slices like `&str`, but `str` itself). Text entered by a user can have any length at runtime, so we cannot know its size ahead of time.

If you try to write:

*Note: This example does not compile.*

```rust
let s1: str = "Hello there!";
let s2: str = "How's it going?";
```

Rust will reject it. Every value of a given type must take up the exact same amount of memory. `s1` requires 12 bytes and `s2` requires 15 bytes, but Rust needs a fixed size at compile time.

### Using Pointers with DSTs

To solve this, we place dynamically sized types behind a pointer, such as a string slice reference (`&str`). 

A string slice `&str` consists of two pieces of data (metadata):
1. The memory address where the `str` starts.
2. The length of the string.

Because the size of this pointer and metadata is always known at compile time (twice the size of a `usize`), we can safely pass and store string slices.

**The Golden Rule of DSTs:** You must always put values of dynamically sized types behind some kind of pointer (such as `&str`, `Box<str>`, `Rc<str>`, or trait objects like `&dyn Trait` and `Box<dyn Trait>`).

### The `Sized` Trait

To work with DSTs, Rust uses the `Sized` trait to check whether a type's size is known at compile time. 

The `Sized` trait is automatically implemented for any type whose size is known at compile time. Furthermore, Rust automatically adds a `Sized` bound to every generic function type parameter. 

That is, writing:

```rust
fn generic<T>(t: T) {
    // --snip--
}
```

is treated by Rust as if you had written:

```rust
fn generic<T: Sized>(t: T) {
    // --snip--
}
```

### Relaxing the `Sized` Bound with `?Sized`

You can relax this restriction using special syntax (`?Sized`):

```rust
fn generic<T: ?Sized>(t: &T) {
    // --snip--
}
```

A trait bound of `?Sized` means "`T` may or may not be `Sized`." 

Notice that because `T` might not have a known size, we must place `T` behind a pointer (in this case, a reference `&T`). The `?` syntax is currently only available for the `Sized` trait.
