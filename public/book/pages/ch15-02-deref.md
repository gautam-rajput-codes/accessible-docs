# Treating Smart Pointers Like Regular References

> **In this page:**
> - Learn how the dereference operator (`*`) works with regular references and smart pointers.
> - Implement the `Deref` trait on custom types to make them behave like references.
> - Understand **deref coercion** and how Rust automatically converts types in function and method calls.

By default, smart pointers are structs. They do not automatically act like regular references. 

To treat a smart pointer like a regular reference, you can implement the `Deref` trait. This lets you customize the behavior of the *dereference operator* `*` (not to be confused with multiplication or glob operators). When you implement `Deref`, any code written to work with regular references will also work with your smart pointers.

In this section, we will explore:
1. How the dereference operator works with regular references.
2. What happens when we try to use a custom box type without `Deref`.
3. How implementing `Deref` solves this problem.
4. How Rust's **deref coercion** feature makes working with references and smart pointers seamless.

## Following the Reference to the Value

A regular reference is a type of pointer. You can think of a pointer as an arrow pointing to a value stored somewhere else in memory. 

In **Listing 15-6**, we create a reference to an `i32` value and use the dereference operator to follow that reference to the value.

**Listing 15-6 (src/main.rs):** *Using the dereference operator to follow a reference to an `i32` value*

```rust
fn main() {
    let x = 5;
    let y = &x;

    assert_eq!(5, x);
    assert_eq!(5, *y);
}
```

### Explaining Listing 15-6

- The variable `x` holds an `i32` value of `5`.
- We set `y` to equal a reference to `x` (`&x`).
- We can assert that `x` equals `5` directly.
- However, if we want to check the value inside `y`, we must use `*y`. The `*` symbol is the dereference operator. It follows the reference to the actual value it points to (hence, *dereference*).
- Once we dereference `y`, we can compare the underlying integer value with `5`.

### What Happens Without Dereferencing?

If we tried to write `assert_eq!(5, y);` without the `*` operator, the code would fail to compile with this error:

```console
$ cargo run
   Compiling deref-example v0.1.0 (file:///projects/deref-example)
error[E0277]: can't compare `{integer}` with `&{integer}`
 --> src/main.rs:6:5
  |
6 |     assert_eq!(5, y);
  |     ^^^^^^^^^^^^^^^^ no implementation for `{integer} == &{integer}`
  |
  = help: the trait `PartialEq<&{integer}>` is not implemented for `{integer}`
  = help: the following other types implement trait `PartialEq<Rhs>`:
            f128
            f16
            f32
            f64
            i128
            i16
            i32
            i64
          and 8 others

For more information about this error, try `rustc --explain E0277`.
error: could not compile `deref-example` (bin "deref-example") due to 1 previous error
```

Comparing an integer number and a reference to a number is not allowed because they are different types. We must use the dereference operator to follow the reference to its value.

## Using `Box<T>` Like a Reference

We can rewrite the code from Listing 15-6 to use a `Box<T>` instead of a regular reference. The dereference operator works the exact same way on a `Box<T>`.

**Listing 15-7 (src/main.rs):** *Using the dereference operator on a `Box<i32>`*

```rust
fn main() {
    let x = 5;
    let y = Box::new(x);

    assert_eq!(5, x);
    assert_eq!(5, *y);
}
```

The main difference here is that `y` is an instance of a box pointing to a copied value of `x`, rather than a reference pointing directly to `x`. In the final assertion, we still use the dereference operator `*y` to follow the box's pointer. 

Next, let's explore what makes `Box<T>` special by defining our own custom box type.

## Defining Our Own Smart Pointer

Let's build a wrapper type similar to the standard library's `Box<T>` type. This will show us how smart pointer types behave differently from references by default. Then we will add the ability to use the dereference operator.

> **Note:** Our `MyBox<T>` type will not store its data on the heap. We are focusing on `Deref` and pointer-like behavior here, so where the data lives in memory is less important for this example.

The `Box<T>` type is defined as a tuple struct with one element. In **Listing 15-8**, we define our `MyBox<T>` type in the same way, along with a `new` function.

**Listing 15-8 (src/main.rs):** *Defining a `MyBox<T>` type*

```rust
struct MyBox<T>(T);

impl<T> MyBox<T> {
    fn new(x: T) -> MyBox<T> {
        MyBox(x)
    }
}
```

### Explaining Listing 15-8

- We define a struct named `MyBox` with a generic parameter `T` so it can hold values of any type.
- `MyBox` is a tuple struct with a single element of type `T`.
- The `MyBox::new` function takes a parameter of type `T` and returns a `MyBox` instance holding that value.

### Trying to Use `MyBox<T>` Like a Reference

Let's try using our `MyBox<T>` type in the `main` function from Listing 15-7. 

**Listing 15-9 (src/main.rs):** *Attempting to use `MyBox<T>` in the same way we used references and `Box<T>`*
*Note: This example does not compile yet.*

```rust
fn main() {
    let x = 5;
    let y = MyBox::new(x);

    assert_eq!(5, x);
    assert_eq!(5, *y);
}
```

This code fails to compile because Rust does not know how to dereference `MyBox`:

```console
$ cargo run
   Compiling deref-example v0.1.0 (file:///projects/deref-example)
error[E0614]: type `MyBox<{integer}>` cannot be dereferenced
  --> src/main.rs:14:19
   |
14 |     assert_eq!(5, *y);
   |                   ^^ can't be dereferenced

For more information about this error, try `rustc --explain E0614`.
error: could not compile `deref-example` (bin "deref-example") due to 1 previous error
```

Our `MyBox<T>` type cannot be dereferenced because we haven't implemented that feature. To enable the `*` operator, we must implement the `Deref` trait.

## Implementing the `Deref` Trait

To implement a trait, we must provide implementations for its required methods. The `Deref` trait (provided by the standard library) requires one method named `deref`. 

The `deref` method borrows `self` and returns a reference to the inner data. **Listing 15-10** adds this implementation to `MyBox<T>`.

**Listing 15-10 (src/main.rs):** *Implementing `Deref` on `MyBox<T>`*

```rust
use std::ops::Deref;

impl<T> Deref for MyBox<T> {
    type Target = T;

    fn deref(&self) -> &Self::Target {
        &self.0
    }
}
```

### Explaining Listing 15-10

- `type Target = T;` defines an associated type for the `Deref` trait to use. (Associated types are a way of declaring generic parameters, which we will cover in Chapter 20).
- We write `&self.0` in the body of `deref`. Recall from Chapter 5 that `.0` accesses the first value in a tuple struct.
- Now, the `main` function in Listing 15-9 that calls `*` on `MyBox<T>` compiles successfully, and the assertions pass!

### How Rust Handles `*y` Behind the Scenes

Without the `Deref` trait, the compiler can only dereference `&` references. The `deref` method gives the compiler a way to take any type that implements `Deref`, call `deref` on it, and get a regular reference that it knows how to dereference.

When you write `*y` in your code, Rust actually runs this behind the scenes:

```rust
*(y.deref())
```

Rust automatically replaces the `*` operator with a call to the `deref` method followed by a plain dereference. This means you do not have to manually call `deref()` every time.

### Why Does `deref` Return a Reference?

If the `deref` method returned the value directly instead of a reference, the value would be moved out of `self`. 

We do not want to take ownership of the inner value inside `MyBox<T>` when using the dereference operator. Returning a reference preserves ownership.

Additionally, Rust replaces `*` with `deref()` and a plain `*` just once each time you use `*` in your code. Because this substitution does not repeat infinitely, we end up with the expected `i32` value.

## Using Deref Coercion in Functions and Methods

**Deref coercion** converts a reference to a type that implements the `Deref` trait into a reference to another type. 

For example, deref coercion can convert `&String` to `&str` because `String` implements `Deref` to return `&str`. 

Deref coercion is an automatic convenience provided by Rust for function and method arguments. It only works on types that implement the `Deref` trait. When you pass a reference of a specific type into a function expecting a different parameter type, Rust automatically calls `deref` as many times as needed to convert your type into the type the function needs.

Deref coercion saves programmers from adding manual `&` and `*` symbols everywhere, and lets us write code that works seamlessly for both references and smart pointers.

### Example of Deref Coercion

Let's use our `MyBox<T>` type and its `Deref` implementation with a function that takes a string slice parameter.

**Listing 15-11 (src/main.rs):** *A `hello` function that has the parameter `name` of type `&str`*

```rust
fn hello(name: &str) {
    println!("Hello, {name}!");
}
```

We can call `hello` with a string slice like `hello("Rust");`. Thanks to deref coercion, we can also call `hello` with a reference to a `MyBox<String>` value, as shown in **Listing 15-12**.

**Listing 15-12 (src/main.rs):** *Calling `hello` with a reference to a `MyBox<String>` value, which works because of deref coercion*

```rust
fn main() {
    let m = MyBox::new(String::from("Rust"));
    hello(&m);
}
```

### How Listing 15-12 Works

1. We pass `&m`, which is a reference to a `MyBox<String>` (`&MyBox<String>`).
2. Because `MyBox<T>` implements `Deref`, Rust turns `&MyBox<String>` into `&String` by calling `deref`.
3. The standard library provides a `Deref` implementation for `String` that returns a string slice (`&str`). Rust calls `deref` again to turn `&String` into `&str`.
4. The resulting `&str` matches the parameter type expected by `hello`.

### Without Deref Coercion

If Rust did not support deref coercion, we would have to write **Listing 15-13** instead of Listing 15-12 to pass `&MyBox<String>` to `hello`.

**Listing 15-13 (src/main.rs):** *The code we would have to write if Rust didn’t have deref coercion*

```rust
fn main() {
    let m = MyBox::new(String::from("Rust"));
    hello(&(*m)[..]);
}
```

- `(*m)` dereferences `MyBox<String>` into a `String`.
- `&` and `[..]` create a string slice of the `String` covering the entire string to match `hello`'s signature.
- Without deref coercion, code becomes cluttered with extra symbols. Deref coercion handles these conversions automatically.

Because deref coercion is resolved at compile time by analyzing types and trait implementations, there is **zero runtime performance penalty** for using it!

## Handling Deref Coercion with Mutable References

Just as you use the `Deref` trait to override the `*` operator on immutable references, you can use the `DerefMut` trait to override the `*` operator on mutable references.

Rust performs deref coercion in three specific cases when it finds types and trait implementations:

1. From `&T` to `&U` when `T: Deref<Target=U>`
2. From `&mut T` to `&mut U` when `T: DerefMut<Target=U>`
3. From `&mut T` to `&U` when `T: Deref<Target=U>`

### Explaining the Three Cases

- **Cases 1 and 2** are identical except that case 2 handles mutability. If you have a `&T` where `T` implements `Deref` to `U`, you get a `&U` transparently. Case 2 does the same for mutable references using `DerefMut`.
- **Case 3** is trickier: Rust will coerce a mutable reference into an immutable reference.

### Why Can't Immutable References Become Mutable?

The reverse conversion (turning an immutable reference into a mutable reference) is **not** possible. 

Due to Rust's borrowing rules:
- If you have a mutable reference, it must be the exclusive, only reference to that data.
- Converting a mutable reference to an immutable reference never breaks borrowing rules because sharing data that was previously exclusive is safe.
- However, converting an immutable reference to a mutable reference would require assuming that the initial reference was the only reference to that data. Rust's borrowing rules do not guarantee this for immutable references, so Rust cannot allow it.
