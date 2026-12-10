# Generic Data Types

> **In this page:**
> - How to use generic types in functions, structs, enums, and methods to write flexible code without duplication.
> - How Rust uses monomorphization at compile time so generics have zero runtime cost.

We use generics to create definitions for items like function signatures or structs. We can then use these items with many different concrete data types. 

Let’s look at how to define functions, structs, enums, and methods using generics. Then, we will discuss how generics affect code performance.

## In Function Definitions

When we define a function that uses generics, we place the generics in the function signature. We put them where we usually specify the data types of the parameters and return value. 

Doing this makes our code flexible. It gives callers more functionality while preventing code duplication.

Let’s look at two functions that find the largest value in a slice. Then, we will combine them into a single function using generics.

**Listing 10-4 (src/main.rs):** *Two functions that differ only in their names and in the types in their signatures*
```rust
fn largest_i32(list: &[i32]) -> &i32 {
    let mut largest = &list[0];

    for item in list {
        if item > largest {
            largest = item;
        }
    }

    largest
}

fn largest_char(list: &[char]) -> &char {
    let mut largest = &list[0];

    for item in list {
        if item > largest {
            largest = item;
        }
    }

    largest
}

fn main() {
    let number_list = vec![34, 50, 25, 100, 65];

    let result = largest_i32(&number_list);
    println!("The largest number is {result}");

    let char_list = vec!['y', 'm', 'a', 'q'];

    let result = largest_char(&char_list);
    println!("The largest char is {result}");
}
```

The `largest_i32` function finds the largest `i32` in a slice. The `largest_char` function finds the largest `char` in a slice. 

Both function bodies contain the exact same code. We can eliminate this duplication by introducing a generic type parameter in a single function.

To name a type parameter, we follow the same rule we use for value parameters. You can use any identifier, but by convention, Rust programmers use `T`. 

`T` stands for _type_. It is short, just one letter, and uses UpperCamelCase by convention.

When we use a parameter in a function body, we must declare its name in the signature so the compiler understands it. Similarly, when we use a type parameter in a function signature, we must declare it before using it. 

To define the generic `largest` function, we place type name declarations inside angle brackets (`<>`) between the function name and the parameter list:

```rust
fn largest<T>(list: &[T]) -> &T {
```

We read this definition as: *"The function `largest` is generic over some type `T`."* 

This function has one parameter named `list`. `list` is a slice of values of type `T`. The function returns a reference to a value of type `T`.

Listing 10-5 shows the combined `largest` function. It uses a generic data type in its signature and shows how to call it with either `i32` or `char` slices. 

*Note: This example does not compile yet.*

**Listing 10-5 (src/main.rs):** *The `largest` function using generic type parameters; this doesn’t compile yet*
```rust
fn largest<T>(list: &[T]) -> &T {
    let mut largest = &list[0];

    for item in list {
        if item > largest {
            largest = item;
        }
    }

    largest
}

fn main() {
    let number_list = vec![34, 50, 25, 100, 65];

    let result = largest(&number_list);
    println!("The largest number is {result}");

    let char_list = vec!['y', 'm', 'a', 'q'];

    let result = largest(&char_list);
    println!("The largest char is {result}");
}
```

If we compile this code right now, we get this error:

```console
$ cargo run
   Compiling chapter10 v0.1.0 (file:///projects/chapter10)
error[E0369]: binary operation `>` cannot be applied to type `&T`
 --> src/main.rs:5:17
  |
5 |         if item > largest {
  |            ---- ^ ------- &T
  |            |
  |            &T
  |
help: consider restricting type parameter `T` with trait `PartialOrd`
  |
1 | fn largest<T: std::cmp::PartialOrd>(list: &[T]) -> &T {
  |             ++++++++++++++++++++++

For more information about this error, try `rustc --explain E0369`.
error: could not compile `chapter10` (bin "chapter10") due to 1 previous error
```

The help text mentions `std::cmp::PartialOrd`, which is a trait. We will discuss traits in the next section. 

For now, this error means the body of `largest` will not work for all possible types that `T` could be. Because we want to compare values using `>`, we can only use types whose values can be ordered. 

To enable comparisons, the standard library provides the `std::cmp::PartialOrd` trait. To fix Listing 10-5, we follow the compiler's suggestion. We restrict the valid types for `T` to only those that implement `PartialOrd`. 

The standard library implements `PartialOrd` on both `i32` and `char`, so the code will then compile successfully.

---

## In Struct Definitions

We can also define structs to use a generic type parameter in one or more fields using the `<>` syntax. 

Listing 10-6 defines a `Point<T>` struct to hold `x` and `y` coordinate values of any type.

**Listing 10-6 (src/main.rs):** *A `Point<T>` struct that holds `x` and `y` values of type `T`*
```rust
struct Point<T> {
    x: T,
    y: T,
}

fn main() {
    let integer = Point { x: 5, y: 10 };
    let float = Point { x: 1.0, y: 4.0 };
}
```

The syntax for structs is similar to functions:
1. Declare the type parameter name inside angle brackets just after the struct name.
2. Use the generic type in the struct fields where concrete types would normally go.

Because we used only one generic type `T` for `Point<T>`, both fields `x` and `y` must be of that exact same type. 

If we create a `Point<T>` instance with mixed types, the code will not compile.

*Note: This example does not compile yet.*

**Listing 10-7 (src/main.rs):** *The fields `x` and `y` must be the same type because both have the same generic data type `T`.*
```rust
struct Point<T> {
    x: T,
    y: T,
}

fn main() {
    let wont_work = Point { x: 5, y: 4.0 };
}
```

When we assign the integer `5` to `x`, the compiler infers that `T` is an integer. Then, when we assign the floating-point number `4.0` to `y` (which must also be type `T`), we get a type mismatch error:

```console
$ cargo run
   Compiling chapter10 v0.1.0 (file:///projects/chapter10)
error[E0308]: mismatched types
 --> src/main.rs:7:38
  |
7 |     let wont_work = Point { x: 5, y: 4.0 };
  |                                      ^^^ expected integer, found floating-point number

For more information about this error, try `rustc --explain E0308`.
error: could not compile `chapter10` (bin "chapter10") due to 1 previous error
```

To define a `Point` where `x` and `y` can have different types, we can use multiple generic type parameters. 

In Listing 10-8, we change the definition to use `T` and `U`. Now `x` has type `T` and `y` has type `U`.

**Listing 10-8 (src/main.rs):** *A `Point<T, U>` generic over two types so that `x` and `y` can be values of different types*
```rust
struct Point<T, U> {
    x: T,
    y: U,
}

fn main() {
    let both_integer = Point { x: 5, y: 10 };
    let both_float = Point { x: 1.0, y: 4.0 };
    let integer_and_float = Point { x: 5, y: 4.0 };
}
```

Now all these `Point` instances are allowed! You can use as many generic type parameters as you want. 

However, using more than a few makes your code hard to read. If you need many generic types, it usually means your code should be refactored into smaller pieces.

---

## In Enum Definitions

Just like structs, enums can hold generic data types in their variants. 

Let’s review the `Option<T>` enum from Chapter 6:

```rust
enum Option<T> {
    Some(T),
    None,
}
```

`Option<T>` is generic over type `T`. It has two variants:
- `Some`, which holds one value of type `T`.
- `None`, which holds no value.

By using `Option<T>`, we express the abstract concept of an optional value for any data type.

Enums can also use multiple generic types. The `Result` enum from Chapter 9 is a great example:

```rust
enum Result<T, E> {
    Ok(T),
    Err(E),
}
```

`Result` is generic over two types: `T` and `E`. 
- `Ok` holds a success value of type `T`.
- `Err` holds an error value of type `E`.

This makes `Result` convenient for operations that might either succeed or fail. For example, when opening a file, `T` is `std::fs::File` and `E` is `std::io::Error`.

Whenever you have multiple struct or enum definitions that differ only in their data types, use generics to avoid duplication.

---

## In Method Definitions

We can implement methods on structs and enums, and we can use generic types in those method definitions too. 

Listing 10-9 shows our `Point<T>` struct with a method named `x` implemented on it.

**Listing 10-9 (src/main.rs):** *Implementing a method named `x` on the `Point<T>` struct that will return a reference to the `x` field of type `T`*
```rust
struct Point<T> {
    x: T,
    y: T,
}

impl<T> Point<T> {
    fn x(&self) -> &T {
        &self.x
    }
}

fn main() {
    let p = Point { x: 5, y: 10 };

    println!("p.x = {}", p.x());
}
```

Here, we defined a method `x` on `Point<T>` that returns a reference to the `x` field.

Notice that we declare `T` right after `impl`:
```rust
impl<T> Point<T> {
```
This tells Rust that the `T` in `Point<T>` is a generic type, not a concrete type. 

Any method written inside this `impl` block is available on any instance of `Point<T>`, no matter what concrete type replaces `T`.

### Implementing Methods for Specific Types

We can also restrict methods to specific concrete types instead of all generic types. 

In Listing 10-10, we implement a method only for `Point<f32>` instances. Notice that we do not declare any generic types after `impl`.

**Listing 10-10 (src/main.rs):** *An `impl` block that only applies to a struct with a particular concrete type for the generic type parameter `T`*
```rust
impl Point<f32> {
    fn distance_from_origin(&self) -> f32 {
        (self.x.powi(2) + self.y.powi(2)).sqrt()
    }
}
```

This means `Point<f32>` has the `distance_from_origin` method, but `Point<T>` instances with other types do not. 

This method uses mathematical operations available only for floating-point numbers.

### Generics in Methods that Differ from Struct Generics

Method generic parameters do not have to match the struct's generic parameters. 

Listing 10-11 uses `X1` and `Y1` for the `Point` struct, and `X2` and `Y2` for the `mixup` method. 

The `mixup` method creates a new `Point` using the `x` value from `self` (`X1`) and the `y` value from the passed-in point (`Y2`).

**Listing 10-11 (src/main.rs):** *A method that uses generic types that are different from its struct’s definition*
```rust
struct Point<X1, Y1> {
    x: X1,
    y: Y1,
}

impl<X1, Y1> Point<X1, Y1> {
    fn mixup<X2, Y2>(self, other: Point<X2, Y2>) -> Point<X1, Y2> {
        Point {
            x: self.x,
            y: other.y,
        }
    }
}

fn main() {
    let p1 = Point { x: 5, y: 10.4 };
    let p2 = Point { x: "Hello", y: 'c' };

    let p3 = p1.mixup(p2);

    println!("p3.x = {}, p3.y = {}", p3.x, p3.y);
}
```

In `main`:
- `p1` has an `i32` for `x` (`5`) and an `f64` for `y` (`10.4`).
- `p2` has a string slice for `x` (`"Hello"`) and a `char` for `y` (`'c'`).
- Calling `p1.mixup(p2)` produces `p3`, where `x` comes from `p1` (`5`) and `y` comes from `p2` (`'c'`).
- The program prints `p3.x = 5, p3.y = c`.

Here, `X1` and `Y1` belong to the struct definition (declared after `impl`). `X2` and `Y2` belong only to the `mixup` method (declared after `fn mixup`).

---

## Performance of Code Using Generics

You might wonder if using generics incurs a runtime performance cost. The good news is **no**: generic types do not make your program run slower than concrete types.

Rust achieves this through a process called **monomorphization** at compile time. 

*Monomorphization* is the process of turning generic code into specific code by filling in the concrete types used during compilation. 

The compiler looks at every place where generic code is called and generates specialized code for each concrete type used.

Let's see how this works with `Option<T>`:

```rust
let integer = Some(5);
let float = Some(5.0);
```

When Rust compiles this code, it sees two types used with `Option<T>`: `i32` and `f64`. 

It expands the single generic definition into two specialized definitions:

**Listing (src/main.rs):** *Monomorphization in action (illustrative)*
```rust
enum Option_i32 {
    Some(i32),
    None,
}

enum Option_f64 {
    Some(f64),
    None,
}

fn main() {
    let integer = Option_i32::Some(5);
    let float = Option_f64::Some(5.0);
}
```

Because Rust compiles generic code into specific concrete types, you pay **zero runtime cost** for using generics. 

At runtime, your code performs exactly as if you had written out each specialized definition by hand. This makes Rust generics extremely efficient.
