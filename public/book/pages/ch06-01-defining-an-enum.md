# Defining an Enum

> **In this page:**
> - Learn how to define and use enums in Rust to represent a value that is one of several possible variants.
> - See how enums can store different types of data directly inside their variants.
> - Understand the `Option<T>` enum and how Rust replaces unsafe null values with type safety.

## What is an Enum?

Structs let you group related fields together, like a `Rectangle` with a `width` and a `height`. Enums let you say that a value is **one of a fixed set of possible values**. 

For example, a `Rectangle` is one of several possible shapes. Other shapes include `Circle` and `Triangle`. Rust lets you encode these possibilities using an enum (short for *enumeration*).

Let us look at IP addresses. Programs often work with two major IP address standards: Version 4 and Version 6. Because these are the only two possibilities, we can enumerate all possible variants.

An IP address can be either a Version 4 or a Version 6 address, but never both at the same time. This makes an enum the right data structure because an enum value can only be one of its variants. Both versions are still fundamentally IP addresses, so your code can treat them as the same type.

We can express this in code by defining an `IpAddrKind` enum with two variants: `V4` and `V6`:

```rust
enum IpAddrKind {
    V4,
    V6,
}
```

`IpAddrKind` is now a custom data type that you can use anywhere in your code.

## Enum Values

You can create instances of each variant like this:

```rust
    let four = IpAddrKind::V4;
    let six = IpAddrKind::V6;
```

The enum variants are grouped under the enum name. You use a double colon (`::`) to separate them. 

Both `IpAddrKind::V4` and `IpAddrKind::V6` share the same type: `IpAddrKind`. This allows you to define a function that accepts any `IpAddrKind`:

```rust
fn route(ip_kind: IpAddrKind) {}
```

You can call this function with either variant:

```rust
    route(IpAddrKind::V4);
    route(IpAddrKind::V6);
```

## Storing Data in Enums

So far, our enum only knows the *kind* of IP address, but not the actual address data (like `"127.0.0.1"`). 

You might be tempted to use a struct to hold both the kind and the address data, as shown in Listing 6-1.

**Listing 6-1:** *Storing the data and `IpAddrKind` variant of an IP address using a `struct`*

```rust
    enum IpAddrKind {
        V4,
        V6,
    }

    struct IpAddr {
        kind: IpAddrKind,
        address: String,
    }

    let home = IpAddr {
        kind: IpAddrKind::V4,
        address: String::from("127.0.0.1"),
    };

    let loopback = IpAddr {
        kind: IpAddrKind::V6,
        address: String::from("::1"),
    };
```

Here, the `IpAddr` struct has a `kind` field and an `address` field. 

However, Rust lets you write this more concisely by putting data **directly into each enum variant**. Look at this new definition:

```rust
    enum IpAddr {
        V4(String),
        V6(String),
    }

    let home = IpAddr::V4(String::from("127.0.0.1"));

    let loopback = IpAddr::V6(String::from("::1"));
```

By attaching data directly to each variant, you no longer need an extra struct. 

When you define an enum variant with data, the variant name also acts as a function that creates an instance of the enum. For example, `IpAddr::V4()` takes a `String` and returns an `IpAddr` instance.

## Different Types and Amounts of Data in Variants

Another great advantage of enums is that each variant can hold **different types and amounts of data**. 

For example, a Version 4 IP address is always four numeric values between 0 and 255. If we want to store `V4` addresses as four `u8` numbers, and `V6` addresses as a `String`, structs cannot do this easily. Enums handle this effortlessly:

```rust
    enum IpAddr {
        V4(u8, u8, u8, u8),
        V6(String),
    }

    let home = IpAddr::V4(127, 0, 0, 1);

    let loopback = IpAddr::V6(String::from("::1"));
```

The standard library actually includes an `IpAddr` definition that uses this exact approach with two different internal structs:

```rust
struct Ipv4Addr {
    // --snip--
}

struct Ipv6Addr {
    // --snip--
}

enum IpAddr {
    V4(Ipv4Addr),
    V6(Ipv6Addr),
}
```

This shows you can put strings, numbers, structs, or even other enums inside an enum variant. You can also define your own `IpAddr` without conflicts, because standard library types live in their own scope.

## A More Complex Enum Example: `Message`

Let us look at another example in Listing 6-2, which stores many different data types in its variants.

**Listing 6-2:** *A `Message` enum whose variants each store different amounts and types of values*

```rust
enum Message {
    Quit,
    Move { x: i32, y: i32 },
    Write(String),
    ChangeColor(i32, i32, i32),
}
```

This enum has four variants:
- `Quit`: Holds no data.
- `Move`: Holds named fields (like a struct).
- `Write`: Holds a single `String`.
- `ChangeColor`: Holds three `i32` values.

Using an enum is much cleaner than defining separate structs for each message type, because all variants belong to a single `Message` type. This makes it easy to write functions that accept any kind of message.

## Defining Methods on Enums

Just like structs, you can define methods on enums using `impl`. Here is how you define a `call` method on the `Message` enum:

```rust
    impl Message {
        fn call(&self) {
            // method body would be defined here
        }
    }

    let m = Message::Write(String::from("hello"));
    m.call();
```

Inside the method, `self` refers to the specific enum value that called the method.

---

## The `Option` Enum and Its Advantages Over Null

Let us look at another very common and useful enum in the standard library: `Option`.

### What is `Option<T>`?

The `Option` type handles a very common programming situation: **a value can either exist (be something) or not exist (be nothing)**.

For example, if you ask for the first item in a list, you get an item. If the list is empty, you get nothing. 

In many other programming languages, missing values are represented by **null**. However, null has a famous flaw. Tony Hoare, who invented null in 1965, called it his "billion-dollar mistake." 

When languages have null, variables can always be null or not-null. If you forget to check if a variable is null, your program crashes with a null pointer error.

### How Rust Replaces Null

Rust does **not** have null values. Instead, Rust uses the `Option<T>` enum to express whether a value is present or absent. Here is how the standard library defines `Option<T>`:

```rust
enum Option<T> {
    None,
    Some(T),
}
```

- `Some(T)` means a value of type `T` is present.
- `None` means the value is absent (acting like null).

`Option<T>` and its variants (`Some` and `None`) are included in the prelude, meaning you can use them directly without importing them.

The `<T>` syntax is a **generic type parameter**. It means the `Some` variant can hold data of any type. Here are some examples:

```rust
    let some_number = Some(5);
    let some_char = Some('e');

    let absent_number: Option<i32> = None;
```

- `some_number` is an `Option<i32>`.
- `some_char` is an `Option<char>`.
- For `absent_number`, because there is no value in `None` for Rust to guess the type from, we must explicitly write `Option<i32>`.

### Why `Option<T>` is Safer Than Null

Because `Option<T>` and a regular type `T` are **different types**, the Rust compiler will not let you treat an `Option<T>` as if it were definitely a normal value.

For example, this code tries to add an `i8` number to an `Option<i8>`:

```rust
    let x: i8 = 5;
    let y: Option<i8> = Some(5);

    let sum = x + y;
```

*Note: This example does not compile yet.*

If you try to compile this, Rust gives an error because it does not know how to add an `i8` and an `Option<i8>` directly:

```console
$ cargo run
   Compiling enums v0.1.0 (file:///projects/enums)
error[E0277]: cannot add `Option<i8>` to `i8`
 --> src/main.rs:5:17
  |
5 |     let sum = x + y;
  |                 ^ no implementation for `i8 + Option<i8>`
```

To use an `Option<T>`, you must convert it into a normal `T` first. This forces you to handle the `None` (absent) case before using the value, completely eliminating surprise null pointer crashes!

### Working with `Option<T>`

To use an `Option<T>` value, you handle each variant using control flow constructs like a `match` expression (which we will cover next in Chapter 6). This runs specific code when you have a `Some` value and different code when you have `None`.
