# Defining and Instantiating Structs

> **In this page:**
> - Learn how to define custom data structures called structs to group related values together.
> - Create instances of structs, access fields, and update values using field shorthand and update syntax.
> - Explore tuple structs, unit-like structs, and how data ownership works in structs.

---

## What is a Struct?

Structs are similar to tuples. Both hold multiple related values of different types. 

Unlike tuples, a struct gives a name to each piece of data. This makes it clear what each value means. Because of these names, structs are more flexible than tuples. You do not have to rely on the order of the data to specify or access values.

---

## Defining a Struct

To define a struct, use the `struct` keyword followed by the struct's name. Choose a name that describes the group of data. 

Inside curly brackets `{}`, define the names and types of each piece of data. We call these pieces **fields**. 

**Listing 5-1 (src/main.rs):** *A `User` struct definition*
```rust
struct User {
    active: bool,
    username: String,
    email: String,
    sign_in_count: u64,
}
```

---

## Creating an Instance of a Struct

After defining a struct, you use it by creating an **instance**. An instance is a concrete value that fills in the struct template with real data.

To create an instance:
1. Write the name of the struct.
2. Add curly brackets containing `key: value` pairs.
3. The keys are field names, and the values are the data you want to store.

You do not need to list the fields in the same order they were declared in the struct definition.

**Listing 5-2 (src/main.rs):** *Creating an instance of the `User` struct*
```rust
fn main() {
    let user1 = User {
        active: true,
        username: String::from("someusername123"),
        email: String::from("someone@example.com"),
        sign_in_count: 1,
    };
}
```

---

## Accessing and Changing Struct Values

To get a specific value from a struct instance, use dot notation. For example, use `user1.email` to access the email address.

If an instance is mutable, you can change a field value by using dot notation and assigning a new value to it. Note that the **entire** instance must be mutable; Rust does not let you mark only specific fields as mutable.

**Listing 5-3 (src/main.rs):** *Changing the value in the `email` field of a `User` instance*
```rust
fn main() {
    let mut user1 = User {
        active: true,
        username: String::from("someusername123"),
        email: String::from("someone@example.com"),
        sign_in_count: 1,
    };

    user1.email = String::from("anotheremail@example.com");
}
```

---

## Returning Structs from Functions

Just like any expression, you can construct a new struct instance as the last expression in a function body. This implicitly returns the new instance.

**Listing 5-4 (src/main.rs):** *A `build_user` function that takes an email and username and returns a `User` instance*
```rust
fn build_user(email: String, username: String) -> User {
    User {
        active: true,
        username: username,
        email: email,
        sign_in_count: 1,
    }
}
```

Naming function parameters the same as struct fields is clear, but repeating `email: email` and `username: username` can feel repetitive. Rust provides a convenient shorthand for this.

---

## Using the Field Init Shorthand

When function parameters and struct fields have the exact same name, you can use the **field init shorthand** syntax. This removes the repetition of writing `field_name: field_name`.

**Listing 5-5 (src/main.rs):** *A `build_user` function that uses field init shorthand because the `username` and `email` parameters have the same name as struct fields*
```rust
fn build_user(email: String, username: String) -> User {
    User {
        active: true,
        username,
        email,
        sign_in_count: 1,
    }
}
```

Here, because the `email` field and parameter share the same name, you only need to write `email` instead of `email: email`.

---

## Creating Instances with Struct Update Syntax

Often, you want to create a new struct instance that reuses most of the values from an existing instance, while changing only a few. You can do this using **struct update syntax**.

First, here is how you would do it manually by copying each field:

**Listing 5-6 (src/main.rs):** *Creating a new `User` instance using all but one of the values from `user1`*
```rust
fn main() {
    // --snip--

    let user2 = User {
        active: user1.active,
        username: user1.username,
        email: String::from("another@example.com"),
        sign_in_count: user1.sign_in_count,
    };
}
```

Using struct update syntax with `..`, you can achieve the same result with much less code:

**Listing 5-7 (src/main.rs):** *Using struct update syntax to set a new `email` value for a `User` instance but to use the rest of the values from `user1`*
```rust
fn main() {
    // --snip--

    let user2 = User {
        email: String::from("another@example.com"),
        ..user1
    };
}
```

### Important Rule About Struct Update Syntax
- The `..user1` syntax must come **last** to specify that remaining fields copy their values from `user1`.
- Struct update syntax uses `=` assignment, which **moves** data. 
- In Listing 5-7, after creating `user2`, you can no longer use `user1` because the `String` in `user1.username` was moved into `user2`.
- However, types that implement the `Copy` trait (like `bool` and `u64` for `active` and `sign_in_count`) are copied rather than moved. You can also still use `user1.email` because its value was not moved out of `user1`.

---

## Creating Different Types with Tuple Structs

Rust also supports **tuple structs**. Tuple structs have a struct name and provide meaning, but their fields do not have names—only types.

Tuple structs are useful when you want to give a whole tuple a distinct type name, and when naming every field would be repetitive.

**Listing (src/main.rs):** *Defining and using `Color` and `Point` tuple structs*
```rust
struct Color(i32, i32, i32);
struct Point(i32, i32, i32);

fn main() {
    let black = Color(0, 0, 0);
    let origin = Point(0, 0, 0);
}
```

### Key Rules for Tuple Structs:
- `Color` and `Point` are separate, distinct types, even though both contain three `i32` values. A function expecting a `Color` cannot accept a `Point`.
- You can access individual values using dot notation with an index (e.g., `origin.0`).
- You can destructure tuple structs into individual variables, but you must include the struct name (for example: `let Point(x, y, z) = origin;`).

---

## Defining Unit-Like Structs

You can define structs that have **no fields at all**. These are called **unit-like structs** because they behave similarly to `()`, the unit type.

Unit-like structs are useful when you need to implement a trait on some type, but you do not need to store any data inside the type itself.

**Listing (src/main.rs):** *Defining and instantiating a unit-like struct `AlwaysEqual`*
```rust
struct AlwaysEqual;

fn main() {
    let subject = AlwaysEqual;
}
```

To define `AlwaysEqual`, use the `struct` keyword, the name, and a semicolon. No curly brackets or parentheses are needed. To create an instance, simply use the name without brackets or parentheses.

---

## Ownership of Struct Data

In the `User` struct definition (Listing 5-1), we used the owned `String` type instead of the `&str` string slice type. 

This is a deliberate choice: we want each `User` instance to own all of its data, and for that data to remain valid as long as the struct is valid.

### Storing References in Structs (Lifetimes)
Structs can store references to data owned by something else, but doing so requires **lifetimes**. Lifetimes ensure that the data referenced by a struct remains valid for as long as the struct itself.

If you try to store a reference in a struct without specifying lifetimes, the code will fail to compile:

*Note: This example does not compile yet.*

**Listing (src/main.rs):** *Trying to store a string slice reference in a struct without lifetime specifiers*
```rust
struct User {
    active: bool,
    username: &str,
    email: &str,
    sign_in_count: u64,
}

fn main() {
    let user1 = User {
        active: true,
        username: "someusername123",
        email: "someone@example.com",
        sign_in_count: 1,
    };
}
```

### Compiler Error Output
When you run `cargo run`, the Rust compiler reports missing lifetime specifiers:

```console
$ cargo run
   Compiling structs v0.1.0 (file:///projects/structs)
error[E0106]: missing lifetime specifier
 --> src/main.rs:3:15
  |
3 |     username: &str,
  |               ^ expected named lifetime parameter
  |
help: consider introducing a named lifetime parameter
  |
1 ~ struct User<'a> {
2 |     active: bool,
3 ~     username: &'a str,
  |

error[E0106]: missing lifetime specifier
 --> src/main.rs:4:12
  |
4 |     email: &str,
  |            ^ expected named lifetime parameter
  |
help: consider introducing a named lifetime parameter
  |
1 ~ struct User<'a> {
2 |     active: bool,
3 |     username: &str,
4 ~     email: &'a str,
  |

For more information about this error, try `rustc --explain E0106`.
error: could not compile `structs` (bin "structs") due to 2 previous errors
```

Chapter 10 explains how to use lifetimes to store references in structs. For now, use owned types like `String` instead of references like `&str`.

---

[tuples]: ch03-02-data-types.html#the-tuple-type
[move]: ch04-01-what-is-ownership.html#variables-and-data-interacting-with-move
[copy]: ch04-01-what-is-ownership.html#stack-only-data-copy
